import { ResultSetHeader, RowDataPacket } from 'mysql2';
import { pool } from '../config/db.js';

export interface SyncCartInput {
  session_id: string;
  customer_id?: number | null;
  items: Array<{ product_id: number; quantity: number }>;
}

export async function syncCart(input: SyncCartInput): Promise<void> {
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    await connection.query<ResultSetHeader>('DELETE FROM cart_items WHERE session_id = ?', [
      input.session_id,
    ]);

    for (const item of input.items) {
      if (item.quantity > 0) {
        await connection.query<ResultSetHeader>(
          `INSERT INTO cart_items (session_id, customer_id, product_id, quantity)
           VALUES (?, ?, ?, ?)
           ON DUPLICATE KEY UPDATE quantity = VALUES(quantity), customer_id = VALUES(customer_id)`,
          [input.session_id, input.customer_id ?? null, item.product_id, item.quantity],
        );
      }
    }
    await connection.commit();
  } catch (err) {
    await connection.rollback();
    throw err;
  } finally {
    connection.release();
  }
}

export async function getDemandAnalytics() {
  const [summaryRows] = await pool.query<RowDataPacket[]>(
    `SELECT
       COUNT(DISTINCT ci.session_id) AS activeCartsCount,
       COALESCE(SUM(ci.quantity), 0) AS totalItemsInCarts,
       COALESCE(SUM(ci.quantity * p.price), 0) AS potentialCartValue
     FROM cart_items ci
     JOIN products p ON ci.product_id = p.id`,
  );

  const [liveRows] = await pool.query<RowDataPacket[]>(
    `SELECT
       ci.id,
       ci.session_id,
       ci.customer_id,
       c.first_name,
       c.last_name,
       c.email,
       ci.product_id,
       p.name AS product_name,
       p.image_url AS product_image,
       p.price AS product_price,
       ci.quantity,
       ci.updated_at
     FROM cart_items ci
     JOIN products p ON ci.product_id = p.id
     LEFT JOIN customers c ON ci.customer_id = c.id
     ORDER BY ci.updated_at DESC
     LIMIT 50`,
  );

  const [prodRows] = await pool.query<RowDataPacket[]>(
    `SELECT
       p.id AS product_id,
       p.name,
       p.price,
       p.stock,
       c.name AS category_name,
       COALESCE((
         SELECT SUM(oi.quantity)
         FROM order_items oi
         JOIN orders o ON oi.order_id = o.id
         WHERE oi.product_id = p.id AND o.status != 'cancelled'
       ), 0) AS sold_units,
       COALESCE((
         SELECT COUNT(DISTINCT ci.session_id)
         FROM cart_items ci
         WHERE ci.product_id = p.id
       ), 0) AS in_carts_users,
       COALESCE((
         SELECT SUM(ci.quantity)
         FROM cart_items ci
         WHERE ci.product_id = p.id
       ), 0) AS in_carts_qty
     FROM products p
     LEFT JOIN categories c ON p.category_id = c.id`,
  );

  const rawItems = prodRows.map((r) => {
    const sold = Number(r.sold_units ?? 0);
    const inCartsQty = Number(r.in_carts_qty ?? 0);
    const inCartsUsers = Number(r.in_carts_users ?? 0);
    const stock = Number(r.stock ?? 0);
    // Demand score combines realized sales (weight 2) + live cart intent (weight 3)
    const demandPoints = sold * 2 + inCartsQty * 3;
    const sellThrough =
      sold + stock > 0 ? Number(((sold / (sold + stock)) * 100).toFixed(1)) : 0;
    const conversionPct =
      sold + inCartsQty > 0 ? Number(((sold / (sold + inCartsQty)) * 100).toFixed(1)) : 0;

    return {
      product_id: Number(r.product_id),
      name: String(r.name),
      category_name: r.category_name ? String(r.category_name) : 'Uncategorized',
      price: Number(r.price),
      stock,
      sold_units: sold,
      in_carts_users: inCartsUsers,
      in_carts_qty: inCartsQty,
      demand_points: demandPoints,
      sell_through_percent: sellThrough,
      conversion_percent: conversionPct,
    };
  });

  const maxPoints = Math.max(1, ...rawItems.map((i) => i.demand_points));

  const productDemand = rawItems
    .map((item) => ({
      ...item,
      demand_percent: Math.min(100, Math.round((item.demand_points / maxPoints) * 100)),
    }))
    .filter((i) => i.demand_points > 0)
    .sort((a, b) => b.demand_points - a.demand_points);

  // Aggregate demand share by category
  const catMap = new Map<
    string,
    { category_name: string; sold_units: number; in_carts_qty: number; points: number }
  >();
  let totalAllPoints = 0;
  for (const item of rawItems) {
    totalAllPoints += item.demand_points;
    const prev = catMap.get(item.category_name) ?? {
      category_name: item.category_name,
      sold_units: 0,
      in_carts_qty: 0,
      points: 0,
    };
    prev.sold_units += item.sold_units;
    prev.in_carts_qty += item.in_carts_qty;
    prev.points += item.demand_points;
    catMap.set(item.category_name, prev);
  }

  const categoryDemand = [...catMap.values()]
    .map((c) => ({
      category_name: c.category_name,
      sold_units: c.sold_units,
      in_carts_qty: c.in_carts_qty,
      demand_share_percent:
        totalAllPoints > 0 ? Number(((c.points / totalAllPoints) * 100).toFixed(1)) : 0,
    }))
    .sort((a, b) => b.demand_share_percent - a.demand_share_percent);

  return {
    activeCartsCount: Number(summaryRows[0]?.activeCartsCount ?? 0),
    totalItemsInCarts: Number(summaryRows[0]?.totalItemsInCarts ?? 0),
    potentialCartValue: Number(Number(summaryRows[0]?.potentialCartValue ?? 0).toFixed(2)),
    liveCartEntries: liveRows.map((r) => ({
      id: Number(r.id),
      session_id: String(r.session_id),
      customer_id: r.customer_id ? Number(r.customer_id) : null,
      customer_name: r.first_name
        ? `${r.first_name} ${r.last_name}`
        : `Guest (${String(r.session_id).slice(-6)})`,
      customer_email: r.email ? String(r.email) : null,
      product_id: Number(r.product_id),
      product_name: String(r.product_name),
      product_image: r.product_image ? String(r.product_image) : null,
      product_price: Number(r.product_price),
      quantity: Number(r.quantity),
      updated_at: String(r.updated_at),
    })),
    productDemand,
    categoryDemand,
  };
}
