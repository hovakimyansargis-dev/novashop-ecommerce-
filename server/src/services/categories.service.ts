import { ResultSetHeader, RowDataPacket } from 'mysql2';
import { pool } from '../config/db.js';
import { AppError } from '../middlewares/errorHandler.js';
import { Category } from '../types/models.js';

export async function listCategories(): Promise<Category[]> {
  const [rows] = await pool.query<RowDataPacket[]>(
    `SELECT c.id, c.name,
            COALESCE((SELECT COUNT(*) FROM products p WHERE p.category_id = c.id), 0) AS product_count,
            (SELECT p.image_url FROM products p WHERE p.category_id = c.id AND p.image_url IS NOT NULL ORDER BY p.id ASC LIMIT 1) AS sample_image,
            (SELECT MIN(p.price) FROM products p WHERE p.category_id = c.id) AS min_price
     FROM categories c
     ORDER BY c.id ASC`,
  );
  return rows as Category[];
}

export async function getCategoryById(id: number): Promise<Category> {
  const [rows] = await pool.query<RowDataPacket[]>(
    'SELECT id, name FROM categories WHERE id = ?',
    [id],
  );
  if (rows.length === 0) {
    throw new AppError('Category not found', 404);
  }
  return rows[0] as Category;
}

export async function createCategory(name: string): Promise<Category> {
  const [result] = await pool.query<ResultSetHeader>(
    'INSERT INTO categories (name) VALUES (?)',
    [name.trim()],
  );
  return getCategoryById(result.insertId);
}

export async function updateCategory(id: number, name: string): Promise<Category> {
  const [result] = await pool.query<ResultSetHeader>(
    'UPDATE categories SET name = ? WHERE id = ?',
    [name.trim(), id],
  );
  if (result.affectedRows === 0) {
    throw new AppError('Category not found', 404);
  }
  return getCategoryById(id);
}

export async function deleteCategory(id: number): Promise<void> {
  const [result] = await pool.query<ResultSetHeader>(
    'DELETE FROM categories WHERE id = ?',
    [id],
  );
  if (result.affectedRows === 0) {
    throw new AppError('Category not found', 404);
  }
}
