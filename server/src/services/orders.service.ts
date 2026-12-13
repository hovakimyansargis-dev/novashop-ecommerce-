import { ResultSetHeader, RowDataPacket } from 'mysql2';
import { pool } from '../config/db.js';
import { AppError } from '../middlewares/errorHandler.js';
import {
  OrderDetails,
  OrderItem,
  OrderStatus,
  OrderTrackingEvent,
  Payment,
} from '../types/models.js';

export interface CreateOrderInput {
  customer_id: number;
  coupon_code?: string | null;
  shipping_address?: string | null;
  carrier?: string | null;
  items: Array<{
    product_id: number;
    quantity: number;
  }>;
}

export async function listOrders(customerId?: number) {
  const whereClause = customerId !== undefined ? 'WHERE o.customer_id = ?' : '';
  const params = customerId !== undefined ? [customerId] : [];

  const [rows] = await pool.query<RowDataPacket[]>(
    `SELECT
       o.id,
       o.customer_id,
       o.order_date,
       o.status,
       o.coupon_code,
       COALESCE(o.discount_amount, 0) AS discount_amount,
       o.tracking_number,
       o.carrier,
       o.shipping_address,
       DATE_FORMAT(o.estimated_delivery, '%Y-%m-%d') AS estimated_delivery,
       (SELECT ote.title FROM order_tracking_events ote WHERE ote.order_id = o.id ORDER BY ote.id DESC LIMIT 1) AS latest_tracking_title,
       (SELECT ote.location FROM order_tracking_events ote WHERE ote.order_id = o.id ORDER BY ote.id DESC LIMIT 1) AS latest_tracking_location,
       c.first_name,
       c.last_name,
       c.email,
       COALESCE((SELECT SUM(oi.quantity) FROM order_items oi WHERE oi.order_id = o.id), 0) AS total_units,
       GREATEST(0, COALESCE((SELECT SUM(oi.quantity * oi.unit_price) FROM order_items oi WHERE oi.order_id = o.id), 0) - COALESCE(o.discount_amount, 0)) AS total_amount,
       COALESCE((SELECT SUM(oi.quantity * oi.unit_cost) FROM order_items oi WHERE oi.order_id = o.id), 0) AS total_cost,
       COALESCE((SELECT SUM(p.amount) FROM payments p WHERE p.order_id = o.id), 0) AS paid_amount
     FROM orders o
     JOIN customers c ON o.customer_id = c.id
     ${whereClause}
     ORDER BY o.id DESC`,
    params,
  );
  return rows.map((r) => ({
    ...r,
    total_units: Number(r.total_units ?? 0),
    total_amount: Number(r.total_amount ?? 0),
    total_cost: Number(r.total_cost ?? 0),
    net_profit:
      r.status === 'cancelled'
        ? 0
        : Number((Number(r.total_amount ?? 0) - Number(r.total_cost ?? 0)).toFixed(2)),
    paid_amount: Number(r.paid_amount ?? 0),
  }));
}

export async function getOrderById(id: number): Promise<OrderDetails> {
  const [orderRows] = await pool.query<RowDataPacket[]>(
    `SELECT o.id, o.customer_id, o.order_date, o.status, o.coupon_code,
            COALESCE(o.discount_amount, 0) AS discount_amount,
            o.tracking_number, o.carrier, o.shipping_address,
            DATE_FORMAT(o.estimated_delivery, '%Y-%m-%d') AS estimated_delivery,
            c.first_name, c.last_name, c.email
     FROM orders o
     JOIN customers c ON o.customer_id = c.id
     WHERE o.id = ?`,
    [id],
  );

  if (orderRows.length === 0) {
    throw new AppError('Order not found', 404);
  }

  const orderRow = orderRows[0];

  const [itemRows] = await pool.query<RowDataPacket[]>(
    `SELECT oi.id, oi.order_id, oi.product_id, oi.quantity, oi.unit_price, oi.unit_cost, p.name AS product_name
     FROM order_items oi
     JOIN products p ON oi.product_id = p.id
     WHERE oi.order_id = ?`,
    [id],
  );

  const [paymentRows] = await pool.query<RowDataPacket[]>(
    `SELECT id, order_id, amount, method, paid_at
     FROM payments
     WHERE order_id = ?
     ORDER BY paid_at DESC`,
    [id],
  );

  const eventQueryResult = await pool.query<RowDataPacket[]>(
    `SELECT id, order_id, stage, title, location, note, created_at
     FROM order_tracking_events
     WHERE order_id = ?
     ORDER BY created_at ASC, id ASC`,
    [id],
  );
  const trackingEvents = (eventQueryResult?.[0] ?? []) as OrderTrackingEvent[];

  const items = itemRows as OrderItem[];
  const payments = paymentRows as Payment[];
  const subtotal = items.reduce((sum, item) => sum + item.quantity * Number(item.unit_price), 0);
  const totalCost = items.reduce(
    (sum, item) => sum + item.quantity * Number(item.unit_cost ?? 0),
    0,
  );
  const totalUnits = items.reduce((sum, item) => sum + Number(item.quantity), 0);
  const discountAmount = Number(orderRow.discount_amount ?? 0);
  const totalAmount = Math.max(0, subtotal - discountAmount);
  const paidAmount = payments.reduce((sum, p) => sum + Number(p.amount), 0);

  return {
    id: orderRow.id,
    customer_id: orderRow.customer_id,
    order_date: orderRow.order_date,
    status: orderRow.status,
    coupon_code: orderRow.coupon_code ?? null,
    discount_amount: Number(discountAmount.toFixed(2)),
    tracking_number: orderRow.tracking_number ?? null,
    carrier: orderRow.carrier ?? null,
    shipping_address: orderRow.shipping_address ?? null,
    estimated_delivery: orderRow.estimated_delivery ?? null,
    tracking_events: trackingEvents,
    customer: {
      id: orderRow.customer_id,
      first_name: orderRow.first_name,
      last_name: orderRow.last_name,
      email: orderRow.email,
    },
    items,
    payments,
    total_units: totalUnits,
    total_amount: Number(totalAmount.toFixed(2)),
    total_cost: Number(totalCost.toFixed(2)),
    net_profit:
      orderRow.status === 'cancelled'
        ? 0
        : Number((totalAmount - totalCost).toFixed(2)),
    paid_amount: Number(paidAmount.toFixed(2)),
  };
}

export async function createOrder(input: CreateOrderInput): Promise<OrderDetails> {
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();

    const [customerRows] = await connection.query<RowDataPacket[]>(
      'SELECT id FROM customers WHERE id = ?',
      [input.customer_id],
    );
    if (customerRows.length === 0) {
      throw new AppError('Customer not found', 404);
    }

    const [orderResult] = await connection.query<ResultSetHeader>(
      'INSERT INTO orders (customer_id, status) VALUES (?, ?)',
      [input.customer_id, 'new'],
    );
    const orderId = orderResult.insertId;

    let subtotal = 0;
    for (const item of input.items) {
      const [productRows] = await connection.query<RowDataPacket[]>(
        'SELECT id, name, price, stock, cost_price, shipping_cost, customs_cost FROM products WHERE id = ? FOR UPDATE',
        [item.product_id],
      );
      if (productRows.length === 0) {
        throw new AppError(`Product #${item.product_id} not found`, 404);
      }

      const product = productRows[0] as {
        id: number;
        name: string;
        price: number;
        stock: number;
        cost_price?: number;
        shipping_cost?: number;
        customs_cost?: number;
      };
      if (product.stock < item.quantity) {
        throw new AppError(
          `Insufficient stock for "${product.name}" (available: ${product.stock}, requested: ${item.quantity})`,
          400,
        );
      }

      const unitCost = Number(
        (
          Number(product.cost_price ?? 0) +
          Number(product.shipping_cost ?? 0) +
          Number(product.customs_cost ?? 0)
        ).toFixed(2),
      );
      subtotal += Number(product.price) * item.quantity;

      await connection.query<ResultSetHeader>(
        'INSERT INTO order_items (order_id, product_id, quantity, unit_price, unit_cost) VALUES (?, ?, ?, ?, ?)',
        [orderId, product.id, item.quantity, product.price, unitCost],
      );

      await connection.query<ResultSetHeader>(
        'UPDATE products SET stock = stock - ? WHERE id = ?',
        [item.quantity, product.id],
      );
    }

    if (input.coupon_code && input.coupon_code.trim()) {
      const code = input.coupon_code.trim().toUpperCase();
      const [couponRows] = await connection.query<RowDataPacket[]>(
        'SELECT id, code, discount_percent, min_order_amount, max_uses, used_count, expires_at, is_active FROM coupons WHERE code = ? FOR UPDATE',
        [code],
      );
      if (couponRows.length === 0 || !couponRows[0].is_active) {
        throw new AppError('Invalid or inactive coupon code', 400);
      }
      const cp = couponRows[0];
      if (cp.expires_at && new Date(cp.expires_at).getTime() + 86400000 < Date.now()) {
        throw new AppError('Coupon has expired', 400);
      }
      if (cp.max_uses !== null && Number(cp.used_count) >= Number(cp.max_uses)) {
        throw new AppError('Coupon usage limit reached', 400);
      }
      if (subtotal < Number(cp.min_order_amount)) {
        throw new AppError(
          `Coupon requires minimum order of $${Number(cp.min_order_amount).toFixed(2)}`,
          400,
        );
      }
      const discountAmount = Number(((subtotal * Number(cp.discount_percent)) / 100).toFixed(2));
      await connection.query<ResultSetHeader>(
        'UPDATE orders SET coupon_code = ?, discount_amount = ? WHERE id = ?',
        [code, discountAmount, orderId],
      );
      await connection.query<ResultSetHeader>(
        'UPDATE coupons SET used_count = used_count + 1 WHERE id = ?',
        [cp.id],
      );
    }

    const trackingNumber = `NV-2026-${String(orderId).padStart(5, '0')}`;
    const carrier = input.carrier?.trim() || 'NovaExpress Courier';
    const shippingAddress = input.shipping_address?.trim() || 'Yerevan, Standard Courier Delivery';

    await connection.query<ResultSetHeader>(
      `UPDATE orders
       SET tracking_number = ?, carrier = ?, shipping_address = ?,
           estimated_delivery = DATE_ADD(CURDATE(), INTERVAL 3 DAY)
       WHERE id = ?`,
      [trackingNumber, carrier, shippingAddress, orderId],
    );

    await connection.query<ResultSetHeader>(
      `INSERT INTO order_tracking_events (order_id, stage, title, location, note)
       VALUES (?, 'new', 'Order Placed & Inventory Reserved', 'Online Checkout', ?)`,
      [orderId, `Destination: ${shippingAddress}`],
    );

    await connection.commit();
    return getOrderById(orderId);
  } catch (err) {
    await connection.rollback();
    throw err;
  } finally {
    connection.release();
  }
}

export async function addTrackingUpdate(
  id: number,
  input: {
    status?: OrderStatus;
    carrier?: string | null;
    shipping_address?: string | null;
    estimated_delivery?: string | null;
    title: string;
    location?: string | null;
    note?: string | null;
  },
): Promise<OrderDetails> {
  if (input.status) {
    await updateOrderStatus(id, input.status);
  } else {
    await getOrderById(id);
  }

  if (
    input.carrier !== undefined ||
    input.shipping_address !== undefined ||
    input.estimated_delivery !== undefined
  ) {
    const current = await getOrderById(id);
    await pool.query<ResultSetHeader>(
      `UPDATE orders
       SET carrier = ?, shipping_address = ?, estimated_delivery = ?
       WHERE id = ?`,
      [
        input.carrier !== undefined ? input.carrier || null : current.carrier ?? null,
        input.shipping_address !== undefined
          ? input.shipping_address || null
          : current.shipping_address ?? null,
        input.estimated_delivery !== undefined
          ? input.estimated_delivery || null
          : current.estimated_delivery ?? null,
        id,
      ],
    );
  }

  const after = await getOrderById(id);
  await pool.query<ResultSetHeader>(
    `INSERT INTO order_tracking_events (order_id, stage, title, location, note)
     VALUES (?, ?, ?, ?, ?)`,
    [
      id,
      input.status ?? after.status,
      input.title.trim(),
      input.location?.trim() || null,
      input.note?.trim() || null,
    ],
  );

  return getOrderById(id);
}

export async function updateOrderStatus(id: number, status: OrderStatus): Promise<OrderDetails> {
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();

    const [orderRows] = await connection.query<RowDataPacket[]>(
      'SELECT id, status FROM orders WHERE id = ? FOR UPDATE',
      [id],
    );
    if (orderRows.length === 0) {
      throw new AppError('Order not found', 404);
    }

    const previousStatus = orderRows[0].status as OrderStatus;
    if (previousStatus === 'cancelled' && status !== 'cancelled') {
      throw new AppError('Cancelled orders cannot be reopened', 400);
    }

    await connection.query<ResultSetHeader>(
      'UPDATE orders SET status = ? WHERE id = ?',
      [status, id],
    );

    if (status === 'cancelled' && previousStatus !== 'cancelled') {
      const [items] = await connection.query<RowDataPacket[]>(
        'SELECT product_id, quantity FROM order_items WHERE order_id = ?',
        [id],
      );
      for (const item of items) {
        await connection.query<ResultSetHeader>(
          'UPDATE products SET stock = stock + ? WHERE id = ?',
          [item.quantity, item.product_id],
        );
      }
    }

    await connection.commit();
    return getOrderById(id);
  } catch (err) {
    await connection.rollback();
    throw err;
  } finally {
    connection.release();
  }
}
