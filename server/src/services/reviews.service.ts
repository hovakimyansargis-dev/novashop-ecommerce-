import { ResultSetHeader, RowDataPacket } from 'mysql2';
import { pool } from '../config/db.js';
import { AppError } from '../middlewares/errorHandler.js';
import { Review } from '../types/models.js';

export async function listProductReviews(productId: number): Promise<{
  items: Review[];
  averageRating: number;
  totalReviews: number;
}> {
  const [rows] = await pool.query<RowDataPacket[]>(
    `SELECT r.id, r.product_id, r.customer_id, r.rating, r.comment, r.created_at,
            c.first_name, c.last_name
     FROM reviews r
     JOIN customers c ON r.customer_id = c.id
     WHERE r.product_id = ?
     ORDER BY r.id DESC`,
    [productId],
  );
  const items = rows as Review[];
  const totalReviews = items.length;
  const averageRating =
    totalReviews > 0
      ? Number((items.reduce((s, r) => s + Number(r.rating), 0) / totalReviews).toFixed(1))
      : 0;
  return { items, averageRating, totalReviews };
}

export async function createReview(input: {
  product_id: number;
  customer_id: number;
  rating: number;
  comment?: string | null;
}): Promise<Review> {
  const [prodRows] = await pool.query<RowDataPacket[]>('SELECT id FROM products WHERE id = ?', [
    input.product_id,
  ]);
  if (prodRows.length === 0) {
    throw new AppError('Product not found', 404);
  }

  const [res] = await pool.query<ResultSetHeader>(
    'INSERT INTO reviews (product_id, customer_id, rating, comment) VALUES (?, ?, ?, ?)',
    [input.product_id, input.customer_id, input.rating, input.comment?.trim() || null],
  );

  const [rows] = await pool.query<RowDataPacket[]>(
    `SELECT r.id, r.product_id, r.customer_id, r.rating, r.comment, r.created_at,
            c.first_name, c.last_name
     FROM reviews r
     JOIN customers c ON r.customer_id = c.id
     WHERE r.id = ?`,
    [res.insertId],
  );
  return rows[0] as Review;
}

export async function deleteReview(
  id: number,
  requester: { id: number; role: string },
): Promise<void> {
  const [rows] = await pool.query<RowDataPacket[]>(
    'SELECT id, customer_id FROM reviews WHERE id = ?',
    [id],
  );
  if (rows.length === 0) {
    throw new AppError('Review not found', 404);
  }
  if (requester.role !== 'admin' && rows[0].customer_id !== requester.id) {
    throw new AppError('Forbidden', 403);
  }
  await pool.query<ResultSetHeader>('DELETE FROM reviews WHERE id = ?', [id]);
}
