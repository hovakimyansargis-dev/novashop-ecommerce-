import { ResultSetHeader, RowDataPacket } from 'mysql2';
import { pool } from '../config/db.js';
import { AppError } from '../middlewares/errorHandler.js';
import { Payment, PaymentMethod } from '../types/models.js';

export interface CreatePaymentInput {
  order_id: number;
  amount: number;
  method: PaymentMethod;
}

export async function listPaymentsByOrder(orderId: number): Promise<Payment[]> {
  const [rows] = await pool.query<RowDataPacket[]>(
    'SELECT id, order_id, amount, method, paid_at FROM payments WHERE order_id = ? ORDER BY paid_at DESC',
    [orderId],
  );
  return rows as Payment[];
}

export async function createPayment(input: CreatePaymentInput): Promise<Payment> {
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();

    const [orderRows] = await connection.query<RowDataPacket[]>(
      'SELECT id, status FROM orders WHERE id = ? FOR UPDATE',
      [input.order_id],
    );
    if (orderRows.length === 0) {
      throw new AppError('Order not found', 404);
    }
    if (orderRows[0].status === 'cancelled') {
      throw new AppError('Cannot add payment to a cancelled order', 400);
    }

    const [insertResult] = await connection.query<ResultSetHeader>(
      'INSERT INTO payments (order_id, amount, method) VALUES (?, ?, ?)',
      [input.order_id, input.amount, input.method],
    );

    const [totalsRows] = await connection.query<RowDataPacket[]>(
      `SELECT
         COALESCE((SELECT SUM(quantity * unit_price) FROM order_items WHERE order_id = ?), 0) AS total_amount,
         COALESCE((SELECT SUM(amount) FROM payments WHERE order_id = ?), 0) AS paid_amount`,
      [input.order_id, input.order_id],
    );

    const { total_amount, paid_amount } = totalsRows[0] as {
      total_amount: number;
      paid_amount: number;
    };

    if (
      Number(paid_amount) >= Number(total_amount) &&
      Number(total_amount) > 0 &&
      (orderRows[0].status === 'new' || orderRows[0].status === 'processing')
    ) {
      await connection.query<ResultSetHeader>(
        'UPDATE orders SET status = ? WHERE id = ?',
        ['paid', input.order_id],
      );
    }

    const [paymentRows] = await connection.query<RowDataPacket[]>(
      'SELECT id, order_id, amount, method, paid_at FROM payments WHERE id = ?',
      [insertResult.insertId],
    );

    await connection.commit();
    return paymentRows[0] as Payment;
  } catch (err) {
    await connection.rollback();
    throw err;
  } finally {
    connection.release();
  }
}
