import { Router } from 'express';
import { z } from 'zod';
import { requireAdmin, requireAuth } from '../middlewares/auth.js';
import { parseIdParam, validateBody } from '../middlewares/validate.js';
import * as productsService from '../services/products.service.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const router = Router();

const optionalText = (max: number) => z.string().trim().max(max).nullable().optional();

const createProductSchema = z.object({
  name: z.string().trim().min(1, 'Product name is required').max(150),
  description: optionalText(2000),
  image_url: z.string().trim().url('Invalid image URL').max(500).nullable().optional().or(z.literal('')),
  color: optionalText(30),
  size: optionalText(30),
  cost_price: z.coerce.number().min(0).default(0),
  shipping_cost: z.coerce.number().min(0).default(0),
  customs_cost: z.coerce.number().min(0).default(0),
  price: z.coerce.number().min(0, 'Price must be >= 0'),
  stock: z.coerce.number().int().min(0, 'Stock must be >= 0').default(0),
  category_id: z.coerce.number().int().positive().nullable().default(null),
});

const updateProductSchema = createProductSchema.partial();

function csv(value: unknown): string[] | undefined {
  if (typeof value !== 'string' || !value.trim()) return undefined;
  const items = value.split(',').map((s) => s.trim()).filter(Boolean);
  return items.length > 0 ? items : undefined;
}

function num(value: unknown): number | undefined {
  if (value === undefined || value === '') return undefined;
  const n = Number(value);
  return Number.isFinite(n) ? n : undefined;
}

router.get(
  '/facets',
  asyncHandler(async (req, res) => {
    const categoryId = req.query.categoryId ? parseIdParam(String(req.query.categoryId)) : undefined;
    res.json(await productsService.getProductFacets(categoryId));
  }),
);

router.get(
  '/',
  asyncHandler(async (req, res) => {
    const categoryId = req.query.categoryId ? parseIdParam(String(req.query.categoryId)) : undefined;
    const search = typeof req.query.search === 'string' ? req.query.search : undefined;
    const sortChoices = ['id', 'price', 'name', 'stock', 'popular', 'rating'] as const;
    type SortChoice = (typeof sortChoices)[number];
    const sortBy: SortChoice = sortChoices.includes(req.query.sortBy as SortChoice)
      ? (req.query.sortBy as SortChoice)
      : 'id';
    const sortOrder = req.query.sortOrder === 'desc' ? 'desc' : 'asc';

    const products = await productsService.listProducts({
      categoryId,
      search,
      minPrice: num(req.query.minPrice),
      maxPrice: num(req.query.maxPrice),
      colors: csv(req.query.colors),
      sizes: csv(req.query.sizes),
      inStock: req.query.inStock === 'true',
      minRating: num(req.query.minRating),
      onSale: req.query.onSale === 'true',
      page: num(req.query.page) ?? 1,
      limit: num(req.query.limit) ?? 12,
      sortBy,
      sortOrder,
    });
    res.json(products);
  }),
);

router.get(
  '/:id',
  asyncHandler(async (req, res) => {
    const id = parseIdParam(req.params.id);
    res.json(await productsService.getProductById(id));
  }),
);

router.post(
  '/',
  requireAuth,
  requireAdmin,
  validateBody(createProductSchema),
  asyncHandler(async (req, res) => {
    res.status(201).json(await productsService.createProduct(req.body));
  }),
);

router.put(
  '/:id',
  requireAuth,
  requireAdmin,
  validateBody(updateProductSchema),
  asyncHandler(async (req, res) => {
    const id = parseIdParam(req.params.id);
    res.json(await productsService.updateProduct(id, req.body));
  }),
);

router.delete(
  '/:id',
  requireAuth,
  requireAdmin,
  asyncHandler(async (req, res) => {
    const id = parseIdParam(req.params.id);
    await productsService.deleteProduct(id);
    res.status(204).send();
  }),
);

export default router;
