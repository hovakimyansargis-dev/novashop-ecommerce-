import { ResultSetHeader, RowDataPacket } from 'mysql2';
import { pool } from '../config/db.js';
import { AppError } from '../middlewares/errorHandler.js';
import { Customer, UserRole } from '../types/models.js';

export interface CustomerInput {
  first_name: string;
  last_name: string;
  email?: string | null;
  phone?: string | null;
}

export interface CustomerPurchaseRow {
  order_id: number;
  order_date: string;
  status: string;
  product_id: number;
  product_name: string;
  product_image: string | null;
  quantity: number;
  unit_price: number;
  unit_cost: number;
  line_total: number;
  line_profit: number;
}

export async function listCustomers(): Promise<Customer[]> {
  const [rows] = await pool.query<RowDataPacket[]>(
    `SELECT
       c.id,
       c.first_name,
       c.last_name,
       c.email,
       c.phone,
       c.role,
       c.created_at,
       COALESCE((SELECT COUNT(*) FROM orders o WHERE o.customer_id = c.id AND o.status != 'cancelled'), 0) AS orders_count,
       COALESCE((
         SELECT SUM(oi.quantity)
         FROM order_items oi
         JOIN orders o ON oi.order_id = o.id
         WHERE o.customer_id = c.id AND o.status != 'cancelled'
       ), 0) AS units_bought,
       COALESCE((
         SELECT SUM(GREATEST(0, (SELECT COALESCE(SUM(oi2.quantity * oi2.unit_price), 0) FROM order_items oi2 WHERE oi2.order_id = o2.id) - COALESCE(o2.discount_amount, 0)))
         FROM orders o2
         WHERE o2.customer_id = c.id AND o2.status != 'cancelled'
       ), 0) AS total_ordered,
       COALESCE((
         SELECT SUM(p.amount)
         FROM payments p
         JOIN orders o ON p.order_id = o.id
         WHERE o.customer_id = c.id
       ), 0) AS total_spent,
       (SELECT MAX(o.order_date) FROM orders o WHERE o.customer_id = c.id) AS last_order_date,
       COALESCE((SELECT SUM(ci.quantity) FROM cart_items ci WHERE ci.customer_id = c.id), 0) AS active_cart_units,
       COALESCE((SELECT COUNT(*) FROM orders o WHERE o.customer_id = c.id AND o.status IN ('new', 'processing', 'paid', 'shipped')), 0) AS in_transit_orders,
       CONCAT_WS(' | ',
         (SELECT GROUP_CONCAT(DISTINCT p.name SEPARATOR ' | ')
          FROM orders o
          JOIN order_items oi ON oi.order_id = o.id
          JOIN products p ON oi.product_id = p.id
          WHERE o.customer_id = c.id),
         (SELECT GROUP_CONCAT(DISTINCT p2.name SEPARATOR ' | ')
          FROM cart_items ci2
          JOIN products p2 ON ci2.product_id = p2.id
          WHERE ci2.customer_id = c.id)
       ) AS product_keywords
     FROM customers c
     ORDER BY total_ordered DESC, c.id DESC`,
  );
  return rows.map((r) => ({
    ...(r as unknown as Customer),
    orders_count: Number(r.orders_count ?? 0),
    units_bought: Number(r.units_bought ?? 0),
    total_ordered: Number(r.total_ordered ?? 0),
    total_spent: Number(r.total_spent ?? 0),
    active_cart_units: Number(r.active_cart_units ?? 0),
    in_transit_orders: Number(r.in_transit_orders ?? 0),
    product_keywords: r.product_keywords ? String(r.product_keywords) : '',
  }));
}

export async function getCustomerPurchases(customerId: number): Promise<{
  customer: Customer;
  purchases: CustomerPurchaseRow[];
  summary: {
    ordersCount: number;
    totalUnits: number;
    totalOrdered: number;
    totalPaid: number;
    totalProfit: number;
  };
}> {
  const customer = await getCustomerById(customerId);

  const [rows] = await pool.query<RowDataPacket[]>(
    `SELECT
       o.id AS order_id,
       o.order_date,
       o.status,
       oi.product_id,
       p.name AS product_name,
       p.image_url AS product_image,
       oi.quantity,
       oi.unit_price,
       oi.unit_cost
     FROM orders o
     JOIN order_items oi ON oi.order_id = o.id
     JOIN products p ON oi.product_id = p.id
     WHERE o.customer_id = ?
     ORDER BY o.order_date DESC, oi.id ASC`,
    [customerId],
  );

  const [payRows] = await pool.query<RowDataPacket[]>(
    `SELECT COALESCE(SUM(p.amount), 0) AS totalPaid
     FROM payments p
     JOIN orders o ON p.order_id = o.id
     WHERE o.customer_id = ?`,
    [customerId],
  );

  const purchases: CustomerPurchaseRow[] = rows.map((r) => {
    const qty = Number(r.quantity);
    const uPrice = Number(r.unit_price);
    const uCost = Number(r.unit_cost ?? 0);
    const lineTotal = Number((qty * uPrice).toFixed(2));
    const lineProfit = r.status === 'cancelled' ? 0 : Number((lineTotal - qty * uCost).toFixed(2));
    return {
      order_id: Number(r.order_id),
      order_date: String(r.order_date),
      status: String(r.status),
      product_id: Number(r.product_id),
      product_name: String(r.product_name),
      product_image: r.product_image ? String(r.product_image) : null,
      quantity: qty,
      unit_price: uPrice,
      unit_cost: uCost,
      line_total: lineTotal,
      line_profit: lineProfit,
    };
  });

  const activeRows = purchases.filter((p) => p.status !== 'cancelled');
  const orderIds = new Set(activeRows.map((p) => p.order_id));

  return {
    customer,
    purchases,
    summary: {
      ordersCount: orderIds.size,
      totalUnits: activeRows.reduce((s, p) => s + p.quantity, 0),
      totalOrdered: Number(activeRows.reduce((s, p) => s + p.line_total, 0).toFixed(2)),
      totalPaid: Number(payRows[0]?.totalPaid ?? 0),
      totalProfit: Number(activeRows.reduce((s, p) => s + p.line_profit, 0).toFixed(2)),
    },
  };
}

export async function getCustomerById(id: number): Promise<Customer> {
  const [rows] = await pool.query<RowDataPacket[]>(
    'SELECT id, first_name, last_name, email, phone, role, created_at FROM customers WHERE id = ?',
    [id],
  );
  if (rows.length === 0) {
    throw new AppError('Customer not found', 404);
  }
  return rows[0] as Customer;
}

export async function createCustomer(input: CustomerInput): Promise<Customer> {
  const [result] = await pool.query<ResultSetHeader>(
    'INSERT INTO customers (first_name, last_name, email, phone) VALUES (?, ?, ?, ?)',
    [
      input.first_name.trim(),
      input.last_name.trim(),
      input.email?.trim() || null,
      input.phone?.trim() || null,
    ],
  );
  return getCustomerById(result.insertId);
}

export async function updateCustomer(
  id: number,
  input: Partial<CustomerInput>,
): Promise<Customer> {
  const existing = await getCustomerById(id);
  const firstName = input.first_name !== undefined ? input.first_name.trim() : existing.first_name;
  const lastName = input.last_name !== undefined ? input.last_name.trim() : existing.last_name;
  const email = input.email !== undefined ? input.email?.trim() || null : existing.email;
  const phone = input.phone !== undefined ? input.phone?.trim() || null : existing.phone;

  await pool.query<ResultSetHeader>(
    'UPDATE customers SET first_name = ?, last_name = ?, email = ?, phone = ? WHERE id = ?',
    [firstName, lastName, email, phone, id],
  );
  return getCustomerById(id);
}

export async function deleteCustomer(id: number): Promise<void> {
  const [result] = await pool.query<ResultSetHeader>(
    'DELETE FROM customers WHERE id = ?',
    [id],
  );
  if (result.affectedRows === 0) {
    throw new AppError('Customer not found', 404);
  }
}

export async function updateCustomerRole(id: number, role: UserRole): Promise<Customer> {
  const [result] = await pool.query<ResultSetHeader>(
    'UPDATE customers SET role = ? WHERE id = ?',
    [role, id],
  );
  if (result.affectedRows === 0) {
    throw new AppError('Customer not found', 404);
  }
  return getCustomerById(id);
}

export async function getCustomerProfile360(customerId: number) {
  const base = await getCustomerPurchases(customerId);

  // 1. Favorite products ("what he bought more")
  const [favRows] = await pool.query<RowDataPacket[]>(
    `SELECT
       p.id AS product_id,
       p.name AS product_name,
       p.image_url AS product_image,
       c.name AS category_name,
       COUNT(DISTINCT o.id) AS times_ordered,
       SUM(oi.quantity) AS total_qty,
       SUM(oi.quantity * oi.unit_price) AS total_spent,
       SUM(oi.quantity * (oi.unit_price - oi.unit_cost)) AS total_profit
     FROM orders o
     JOIN order_items oi ON oi.order_id = o.id
     JOIN products p ON oi.product_id = p.id
     LEFT JOIN categories c ON p.category_id = c.id
     WHERE o.customer_id = ? AND o.status != 'cancelled'
     GROUP BY p.id, p.name, p.image_url, c.name
     ORDER BY total_qty DESC, total_spent DESC`,
    [customerId],
  );

  // 2. Category affinity
  const [catRows] = await pool.query<RowDataPacket[]>(
    `SELECT
       COALESCE(c.name, 'Uncategorized') AS category_name,
       SUM(oi.quantity) AS units,
       SUM(oi.quantity * oi.unit_price) AS spent
     FROM orders o
     JOIN order_items oi ON oi.order_id = o.id
     JOIN products p ON oi.product_id = p.id
     LEFT JOIN categories c ON p.category_id = c.id
     WHERE o.customer_id = ? AND o.status != 'cancelled'
     GROUP BY COALESCE(c.name, 'Uncategorized')
     ORDER BY spent DESC`,
    [customerId],
  );

  // 3. Active Cart ("what he is currently buying / holding in cart")
  const [cartRows] = await pool.query<RowDataPacket[]>(
    `SELECT
       ci.product_id,
       p.name AS product_name,
       p.image_url AS product_image,
       p.price,
       ci.quantity,
       ci.updated_at
     FROM cart_items ci
     JOIN products p ON ci.product_id = p.id
     WHERE ci.customer_id = ?
     ORDER BY ci.updated_at DESC`,
    [customerId],
  );

  // 4. Active / In-Transit Orders Being Tracked ("what he is tracking")
  const [trackOrderRows] = await pool.query<RowDataPacket[]>(
    `SELECT
       o.id,
       o.order_date,
       o.status,
       o.tracking_number,
       o.carrier,
       o.shipping_address,
       DATE_FORMAT(o.estimated_delivery, '%Y-%m-%d') AS estimated_delivery,
       COALESCE((SELECT SUM(oi.quantity) FROM order_items oi WHERE oi.order_id = o.id), 0) AS total_units,
       GREATEST(0, COALESCE((SELECT SUM(oi.quantity * oi.unit_price) FROM order_items oi WHERE oi.order_id = o.id), 0) - COALESCE(o.discount_amount, 0)) AS total_amount
     FROM orders o
     WHERE o.customer_id = ?
     ORDER BY o.id DESC`,
    [customerId],
  );

  const [eventRows] = await pool.query<RowDataPacket[]>(
    `SELECT ote.id, ote.order_id, ote.stage, ote.title, ote.location, ote.note, ote.created_at
     FROM order_tracking_events ote
     JOIN orders o ON ote.order_id = o.id
     WHERE o.customer_id = ?
     ORDER BY ote.created_at ASC, ote.id ASC`,
    [customerId],
  );

  // 5. Product Reviews written by this customer
  const [revRows] = await pool.query<RowDataPacket[]>(
    `SELECT r.id, r.product_id, p.name AS product_name, r.rating, r.comment, r.created_at
     FROM reviews r
     JOIN products p ON r.product_id = p.id
     WHERE r.customer_id = ?
     ORDER BY r.id DESC`,
    [customerId],
  );

  const eventsByOrder = new Map<number, Array<Record<string, unknown>>>();
  for (const ev of eventRows) {
    const oid = Number(ev.order_id);
    const list = eventsByOrder.get(oid) ?? [];
    list.push({
      id: Number(ev.id),
      order_id: oid,
      stage: String(ev.stage),
      title: String(ev.title),
      location: ev.location ? String(ev.location) : null,
      note: ev.note ? String(ev.note) : null,
      created_at: String(ev.created_at),
    });
    eventsByOrder.set(oid, list);
  }

  const totalCatSpent = catRows.reduce((s, r) => s + Number(r.spent ?? 0), 0);
  const activeCart = cartRows.map((r) => ({
    product_id: Number(r.product_id),
    product_name: String(r.product_name),
    product_image: r.product_image ? String(r.product_image) : null,
    price: Number(r.price),
    quantity: Number(r.quantity),
    updated_at: String(r.updated_at),
  }));

  const ordersWithTracking = trackOrderRows.map((o) => ({
    id: Number(o.id),
    order_date: String(o.order_date),
    status: String(o.status),
    tracking_number: o.tracking_number ? String(o.tracking_number) : null,
    carrier: o.carrier ? String(o.carrier) : null,
    shipping_address: o.shipping_address ? String(o.shipping_address) : null,
    estimated_delivery: o.estimated_delivery ? String(o.estimated_delivery) : null,
    total_units: Number(o.total_units ?? 0),
    total_amount: Number(o.total_amount ?? 0),
    events: eventsByOrder.get(Number(o.id)) ?? [],
  }));

  return {
    customer: base.customer,
    summary: {
      ...base.summary,
      avgOrderValue:
        base.summary.ordersCount > 0
          ? Number((base.summary.totalOrdered / base.summary.ordersCount).toFixed(2))
          : 0,
      activeTrackingCount: ordersWithTracking.filter(
        (o) => !['completed', 'cancelled'].includes(o.status),
      ).length,
      activeCartUnits: activeCart.reduce((s, i) => s + i.quantity, 0),
      activeCartValue: Number(
        activeCart.reduce((s, i) => s + i.quantity * i.price, 0).toFixed(2),
      ),
    },
    favoriteProducts: favRows.map((r) => ({
      product_id: Number(r.product_id),
      product_name: String(r.product_name),
      product_image: r.product_image ? String(r.product_image) : null,
      category_name: r.category_name ? String(r.category_name) : 'Uncategorized',
      times_ordered: Number(r.times_ordered),
      total_qty: Number(r.total_qty),
      total_spent: Number(Number(r.total_spent).toFixed(2)),
      total_profit: Number(Number(r.total_profit).toFixed(2)),
    })),
    categoryAffinity: catRows.map((r) => ({
      category_name: String(r.category_name),
      units: Number(r.units),
      spent: Number(Number(r.spent).toFixed(2)),
      share_percent:
        totalCatSpent > 0 ? Number(((Number(r.spent) / totalCatSpent) * 100).toFixed(1)) : 0,
    })),
    activeCart,
    ordersWithTracking,
    purchases: base.purchases,
    reviews: revRows.map((r) => ({
      id: Number(r.id),
      product_id: Number(r.product_id),
      product_name: String(r.product_name),
      rating: Number(r.rating),
      comment: r.comment ? String(r.comment) : null,
      created_at: String(r.created_at),
    })),
  };
}
