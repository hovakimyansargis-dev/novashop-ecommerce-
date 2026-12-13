import { ResultSetHeader, RowDataPacket } from 'mysql2';
import { pool } from '../config/db.js';
import { AppError } from '../middlewares/errorHandler.js';
import { Coupon } from '../types/models.js';

export interface CouponInput {
  code: string;
  discount_percent: number;
  min_order_amount?: number;
  max_uses?: number | null;
  expires_at?: string | null;
  is_active?: boolean;
}

const SELECT_COUPON = `
  SELECT id, code, discount_percent, min_order_amount, max_uses, used_count,
         DATE_FORMAT(expires_at, '%Y-%m-%d') AS expires_at,
         is_active, created_at
  FROM coupons
`;

function mapRow(r: RowDataPacket): Coupon {
  return {
    ...(r as unknown as Coupon),
    min_order_amount: Number(r.min_order_amount ?? 0),
    is_active: Boolean(r.is_active),
  };
}

export async function listCoupons(): Promise<Coupon[]> {
  const [rows] = await pool.query<RowDataPacket[]>(`${SELECT_COUPON} ORDER BY id DESC`);
  return rows.map(mapRow);
}

export async function getCouponById(id: number): Promise<Coupon> {
  const [rows] = await pool.query<RowDataPacket[]>(`${SELECT_COUPON} WHERE id = ?`, [id]);
  if (rows.length === 0) throw new AppError('Coupon not found', 404);
  return mapRow(rows[0]);
}

export async function validateCouponCode(
  rawCode: string,
  subtotal: number,
): Promise<{ code: string; discount_percent: number; discount_amount: number }> {
  const code = rawCode.trim().toUpperCase();
  const [rows] = await pool.query<RowDataPacket[]>(
    `${SELECT_COUPON} WHERE code = ?`,
    [code],
  );
  if (rows.length === 0) {
    throw new AppError('Invalid coupon code', 404);
  }
  const coupon = mapRow(rows[0]);
  if (!coupon.is_active) {
    throw new AppError('This coupon is inactive', 400);
  }
  if (coupon.expires_at && new Date(coupon.expires_at).getTime() + 86400000 < Date.now()) {
    throw new AppError('This coupon has expired', 400);
  }
  if (coupon.max_uses !== null && coupon.used_count >= coupon.max_uses) {
    throw new AppError('This coupon has reached its usage limit', 400);
  }
  if (subtotal < coupon.min_order_amount) {
    throw new AppError(
      `Minimum order amount for ${coupon.code} is $${coupon.min_order_amount.toFixed(2)}`,
      400,
    );
  }
  const discount_amount = Number(((subtotal * coupon.discount_percent) / 100).toFixed(2));
  return { code: coupon.code, discount_percent: coupon.discount_percent, discount_amount };
}

export async function createCoupon(input: CouponInput): Promise<Coupon> {
  const [res] = await pool.query<ResultSetHeader>(
    `INSERT INTO coupons (code, discount_percent, min_order_amount, max_uses, expires_at, is_active)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [
      input.code.trim().toUpperCase(),
      input.discount_percent,
      input.min_order_amount ?? 0,
      input.max_uses ?? null,
      input.expires_at || null,
      input.is_active ?? true,
    ],
  );
  return getCouponById(res.insertId);
}

export async function updateCoupon(id: number, input: Partial<CouponInput>): Promise<Coupon> {
  const existing = await getCouponById(id);
  await pool.query<ResultSetHeader>(
    `UPDATE coupons
     SET code = ?, discount_percent = ?, min_order_amount = ?, max_uses = ?, expires_at = ?, is_active = ?
     WHERE id = ?`,
    [
      input.code !== undefined ? input.code.trim().toUpperCase() : existing.code,
      input.discount_percent ?? existing.discount_percent,
      input.min_order_amount ?? existing.min_order_amount,
      input.max_uses !== undefined ? input.max_uses : existing.max_uses,
      input.expires_at !== undefined ? input.expires_at || null : existing.expires_at,
      input.is_active !== undefined ? input.is_active : existing.is_active,
      id,
    ],
  );
  return getCouponById(id);
}

export async function deleteCoupon(id: number): Promise<void> {
  const [res] = await pool.query<ResultSetHeader>('DELETE FROM coupons WHERE id = ?', [id]);
  if (res.affectedRows === 0) throw new AppError('Coupon not found', 404);
}
