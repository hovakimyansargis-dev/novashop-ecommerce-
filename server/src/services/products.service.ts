import { ResultSetHeader, RowDataPacket } from 'mysql2';
import { pool } from '../config/db.js';
import { AppError } from '../middlewares/errorHandler.js';
import { PaginatedResult, Product } from '../types/models.js';

export interface ProductFilter {
  categoryId?: number;
  search?: string;
  minPrice?: number;
  maxPrice?: number;
  colors?: string[];
  sizes?: string[];
  inStock?: boolean;
  minRating?: number;
  onSale?: boolean;
  page?: number;
  limit?: number;
  sortBy?: 'id' | 'price' | 'name' | 'stock' | 'popular' | 'rating';
  sortOrder?: 'asc' | 'desc';
}

export interface ProductInput {
  name: string;
  description?: string | null;
  image_url?: string | null;
  color?: string | null;
  size?: string | null;
  cost_price?: number;
  shipping_cost?: number;
  customs_cost?: number;
  price: number;
  stock: number;
  category_id: number | null;
}

export interface ProductFacets {
  colors: string[];
  sizes: string[];
  minPrice: number;
  maxPrice: number;
}

const SORT_COLUMNS: Record<NonNullable<ProductFilter['sortBy']>, string> = {
  id: 'p.id',
  price: 'p.price',
  name: 'p.name',
  stock: 'p.stock',
  popular: 'sold_count',
  rating: 'avg_rating',
};

const SELECT_FIELDS = `p.id, p.name, p.description, p.image_url, p.color, p.size,
  p.cost_price, p.shipping_cost, p.customs_cost,
  p.price, p.stock, p.category_id, c.name AS category_name,
  COALESCE((SELECT ROUND(AVG(r.rating), 1) FROM reviews r WHERE r.product_id = p.id), 0) AS avg_rating,
  COALESCE((SELECT COUNT(*) FROM reviews r WHERE r.product_id = p.id), 0) AS review_count,
  COALESCE((SELECT SUM(oi.quantity) FROM order_items oi JOIN orders o ON oi.order_id = o.id WHERE oi.product_id = p.id AND o.status != 'cancelled'), 0) AS sold_count,
  COALESCE((SELECT SUM(ci.quantity) FROM cart_items ci WHERE ci.product_id = p.id), 0) AS in_carts_qty,
  COALESCE((SELECT COUNT(DISTINCT ci.session_id) FROM cart_items ci WHERE ci.product_id = p.id), 0) AS in_carts_users`;

export async function listProducts(filter: ProductFilter = {}): Promise<PaginatedResult<Product>> {
  const page = Math.max(1, filter.page ?? 1);
  const limit = Math.min(250, Math.max(1, filter.limit ?? 12));
  const offset = (page - 1) * limit;

  const sortCol = SORT_COLUMNS[filter.sortBy ?? 'id'] ?? 'p.id';
  const sortDir = filter.sortOrder === 'desc' ? 'DESC' : 'ASC';

  const conditions: string[] = [];
  const params: unknown[] = [];

  if (filter.categoryId !== undefined) {
    conditions.push('p.category_id = ?');
    params.push(filter.categoryId);
  }
  if (filter.search) {
    conditions.push('(p.name LIKE ? OR p.description LIKE ?)');
    const pattern = `%${filter.search.trim()}%`;
    params.push(pattern, pattern);
  }
  if (filter.minPrice !== undefined) {
    conditions.push('p.price >= ?');
    params.push(filter.minPrice);
  }
  if (filter.maxPrice !== undefined) {
    conditions.push('p.price <= ?');
    params.push(filter.maxPrice);
  }
  if (filter.colors && filter.colors.length > 0) {
    conditions.push('p.color IN (?)');
    params.push(filter.colors);
  }
  if (filter.sizes && filter.sizes.length > 0) {
    conditions.push('p.size IN (?)');
    params.push(filter.sizes);
  }
  if (filter.inStock) {
    conditions.push('p.stock > 0');
  }
  if (filter.minRating !== undefined && filter.minRating > 0) {
    conditions.push(
      'COALESCE((SELECT AVG(r.rating) FROM reviews r WHERE r.product_id = p.id), 0) >= ?',
    );
    params.push(filter.minRating);
  }
  if (filter.onSale) {
    conditions.push(
      'EXISTS (SELECT 1 FROM promotions pr WHERE pr.product_id = p.id AND pr.is_active = TRUE AND pr.discount_percent > 0 AND (pr.ends_at IS NULL OR pr.ends_at >= CURDATE()))',
    );
  }

  const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

  const [countRows] = await pool.query<RowDataPacket[]>(
    `SELECT COUNT(*) AS total FROM products p ${whereClause}`,
    params,
  );
  const total = Number(countRows[0]?.total ?? 0);

  const [rows] = await pool.query<RowDataPacket[]>(
    `SELECT ${SELECT_FIELDS}
     FROM products p
     LEFT JOIN categories c ON p.category_id = c.id
     ${whereClause}
     ORDER BY ${sortCol} ${sortDir}
     LIMIT ? OFFSET ?`,
    [...params, limit, offset],
  );

  return {
    items: rows as Product[],
    total,
    page,
    limit,
    totalPages: Math.max(1, Math.ceil(total / limit)),
  };
}

export async function getProductFacets(categoryId?: number): Promise<ProductFacets> {
  const where = categoryId !== undefined ? 'WHERE category_id = ?' : '';
  const params = categoryId !== undefined ? [categoryId] : [];

  const [rangeRows] = await pool.query<RowDataPacket[]>(
    `SELECT COALESCE(MIN(price), 0) AS minPrice, COALESCE(MAX(price), 0) AS maxPrice
     FROM products ${where}`,
    params,
  );
  const colorWhere = where ? `${where} AND color IS NOT NULL` : 'WHERE color IS NOT NULL';
  const sizeWhere = where ? `${where} AND size IS NOT NULL` : 'WHERE size IS NOT NULL';

  const [colorRows] = await pool.query<RowDataPacket[]>(
    `SELECT DISTINCT color FROM products ${colorWhere} ORDER BY color`,
    params,
  );
  const [sizeRows] = await pool.query<RowDataPacket[]>(
    `SELECT DISTINCT size FROM products ${sizeWhere} ORDER BY size`,
    params,
  );

  return {
    colors: colorRows.map((r) => String(r.color)),
    sizes: sizeRows.map((r) => String(r.size)),
    minPrice: Math.floor(Number(rangeRows[0]?.minPrice ?? 0)),
    maxPrice: Math.ceil(Number(rangeRows[0]?.maxPrice ?? 0)),
  };
}

export async function getProductById(id: number): Promise<Product> {
  const [rows] = await pool.query<RowDataPacket[]>(
    `SELECT ${SELECT_FIELDS}
     FROM products p
     LEFT JOIN categories c ON p.category_id = c.id
     WHERE p.id = ?`,
    [id],
  );
  if (rows.length === 0) {
    throw new AppError('Product not found', 404);
  }
  return rows[0] as Product;
}

export async function createProduct(input: ProductInput): Promise<Product> {
  const [result] = await pool.query<ResultSetHeader>(
    `INSERT INTO products
      (name, description, image_url, color, size, cost_price, shipping_cost, customs_cost, price, stock, category_id)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      input.name.trim(),
      input.description?.trim() || null,
      input.image_url?.trim() || null,
      input.color?.trim() || null,
      input.size?.trim() || null,
      input.cost_price ?? 0,
      input.shipping_cost ?? 0,
      input.customs_cost ?? 0,
      input.price,
      input.stock,
      input.category_id,
    ],
  );
  return getProductById(result.insertId);
}

export async function updateProduct(id: number, input: Partial<ProductInput>): Promise<Product> {
  const existing = await getProductById(id);
  const name = input.name !== undefined ? input.name.trim() : existing.name;
  const description =
    input.description !== undefined ? input.description?.trim() || null : existing.description;
  const imageUrl =
    input.image_url !== undefined ? input.image_url?.trim() || null : existing.image_url;
  const color = input.color !== undefined ? input.color?.trim() || null : existing.color;
  const size = input.size !== undefined ? input.size?.trim() || null : existing.size;
  const costPrice = input.cost_price ?? existing.cost_price ?? 0;
  const shippingCost = input.shipping_cost ?? existing.shipping_cost ?? 0;
  const customsCost = input.customs_cost ?? existing.customs_cost ?? 0;
  const price = input.price ?? existing.price;
  const stock = input.stock ?? existing.stock;
  const categoryId = input.category_id !== undefined ? input.category_id : existing.category_id;

  await pool.query<ResultSetHeader>(
    `UPDATE products
     SET name = ?, description = ?, image_url = ?, color = ?, size = ?,
         cost_price = ?, shipping_cost = ?, customs_cost = ?, price = ?, stock = ?, category_id = ?
     WHERE id = ?`,
    [name, description, imageUrl, color, size, costPrice, shippingCost, customsCost, price, stock, categoryId, id],
  );
  return getProductById(id);
}

export async function deleteProduct(id: number): Promise<void> {
  const [result] = await pool.query<ResultSetHeader>('DELETE FROM products WHERE id = ?', [id]);
  if (result.affectedRows === 0) {
    throw new AppError('Product not found', 404);
  }
}
