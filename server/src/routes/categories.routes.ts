import { Router } from 'express';
import { z } from 'zod';
import { requireAdmin, requireAuth } from '../middlewares/auth.js';
import { parseIdParam, validateBody } from '../middlewares/validate.js';
import * as categoriesService from '../services/categories.service.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const router = Router();

const categorySchema = z.object({
  name: z.string().trim().min(1, 'Category name is required').max(100),
});

router.get(
  '/',
  asyncHandler(async (_req, res) => {
    const categories = await categoriesService.listCategories();
    res.json(categories);
  }),
);

router.get(
  '/:id',
  asyncHandler(async (req, res) => {
    const id = parseIdParam(req.params.id);
    const category = await categoriesService.getCategoryById(id);
    res.json(category);
  }),
);

router.post(
  '/',
  requireAuth,
  requireAdmin,
  validateBody(categorySchema),
  asyncHandler(async (req, res) => {
    const category = await categoriesService.createCategory(req.body.name);
    res.status(201).json(category);
  }),
);

router.put(
  '/:id',
  requireAuth,
  requireAdmin,
  validateBody(categorySchema),
  asyncHandler(async (req, res) => {
    const id = parseIdParam(req.params.id);
    const category = await categoriesService.updateCategory(id, req.body.name);
    res.json(category);
  }),
);

router.delete(
  '/:id',
  requireAuth,
  requireAdmin,
  asyncHandler(async (req, res) => {
    const id = parseIdParam(req.params.id);
    await categoriesService.deleteCategory(id);
    res.status(204).send();
  }),
);

export default router;
