import { ResultSetHeader, RowDataPacket } from 'mysql2';
import { pool } from '../config/db.js';
import { AppError } from '../middlewares/errorHandler.js';
import { Promotion } from '../types/models.js';

export interface PromotionInput {
  title: string;
  description?: string | null;
  banner_url?: string | null;
  discount_percent: number;
  product_id?: number | null;
  starts_at?: string | null;
  ends_at?: string | null;
  is_active?: boolean;
}

const BASE_SELECT = `
  SELECT
    pr.id,
    pr.title,
    pr.description,
    pr.banner_url,
    pr.discount_percent,
    pr.product_id,
    DATE_FORMAT(pr.starts_at, '%Y-%m-%d') AS starts_at,
    DATE_FORMAT(pr.ends_at, '%Y-%m-%d') AS ends_at,
    pr.is_active AS is_active,
    pr.created_at,
    p.name AS product_name,
    p.price AS product_price,
    p.image_url AS product_image,
    p.stock AS product_stock
  FROM promotions pr
  LEFT JOIN products p ON pr.product_id = p.id
`;

export async function listPromotions(includeInactive = false): Promise<Promotion[]> {
  const whereClause = includeInactive
    ? ''
    : 'WHERE pr.is_active = TRUE AND (pr.ends_at IS NULL OR pr.ends_at >= CURDATE())';

  const [rows] = await pool.query<RowDataPacket[]>(
    `${BASE_SELECT} ${whereClause} ORDER BY pr.id DESC`,
  );
  return rows.map((r) => ({
    ...r,
    is_active: Boolean(r.is_active),
  })) as Promotion[];
}

export async function getPromotionById(id: number): Promise<Promotion> {
  const [rows] = await pool.query<RowDataPacket[]>(`${BASE_SELECT} WHERE pr.id = ?`, [id]);
  if (rows.length === 0) {
    throw new AppError('Promotion not found', 404);
  }
  return {
    ...rows[0],
    is_active: Boolean(rows[0].is_active),
  } as Promotion;
}

export async function createPromotion(input: PromotionInput): Promise<Promotion> {
  const [result] = await pool.query<ResultSetHeader>(
    `INSERT INTO promotions
      (title, description, banner_url, discount_percent, product_id, starts_at, ends_at, is_active)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      input.title.trim(),
      input.description?.trim() || null,
      input.banner_url?.trim() || null,
      input.discount_percent,
      input.product_id ?? null,
      input.starts_at || null,
      input.ends_at || null,
      input.is_active ?? true,
    ],
  );
  return getPromotionById(result.insertId);
}

export async function updatePromotion(
  id: number,
  input: Partial<PromotionInput>,
): Promise<Promotion> {
  const existing = await getPromotionById(id);
  await pool.query<ResultSetHeader>(
    `UPDATE promotions
     SET title = ?, description = ?, banner_url = ?, discount_percent = ?,
         product_id = ?, starts_at = ?, ends_at = ?, is_active = ?
     WHERE id = ?`,
    [
      input.title !== undefined ? input.title.trim() : existing.title,
      input.description !== undefined ? input.description?.trim() || null : existing.description,
      input.banner_url !== undefined ? input.banner_url?.trim() || null : existing.banner_url,
      input.discount_percent ?? existing.discount_percent,
      input.product_id !== undefined ? input.product_id : existing.product_id,
      input.starts_at !== undefined ? input.starts_at || null : existing.starts_at,
      input.ends_at !== undefined ? input.ends_at || null : existing.ends_at,
      input.is_active !== undefined ? input.is_active : existing.is_active,
      id,
    ],
  );
  return getPromotionById(id);
}

export async function deletePromotion(id: number): Promise<void> {
  const [result] = await pool.query<ResultSetHeader>('DELETE FROM promotions WHERE id = ?', [id]);
  if (result.affectedRows === 0) {
    throw new AppError('Promotion not found', 404);
  }
}
