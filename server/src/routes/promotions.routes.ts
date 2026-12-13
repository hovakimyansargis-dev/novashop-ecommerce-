import { Router } from 'express';
import { z } from 'zod';
import { requireAdmin, requireAuth } from '../middlewares/auth.js';
import { parseIdParam, validateBody } from '../middlewares/validate.js';
import * as promotionsService from '../services/promotions.service.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const router = Router();

const createPromotionSchema = z.object({
  title: z.string().trim().min(1, 'Title is required').max(150),
  description: z.string().trim().max(2000).nullable().optional(),
  banner_url: z
    .string()
    .trim()
    .url('Invalid banner URL')
    .max(500)
    .nullable()
    .optional()
    .or(z.literal('')),
  discount_percent: z.coerce.number().int().min(0).max(95).default(0),
  product_id: z.coerce.number().int().positive().nullable().optional(),
  starts_at: z.string().nullable().optional(),
  ends_at: z.string().nullable().optional(),
  is_active: z.boolean().optional().default(true),
});

const updatePromotionSchema = createPromotionSchema.partial();

router.get(
  '/',
  asyncHandler(async (req, res) => {
    const includeInactive = req.query.all === 'true';
    const promotions = await promotionsService.listPromotions(includeInactive);
    res.json(promotions);
  }),
);

router.get(
  '/:id',
  asyncHandler(async (req, res) => {
    const id = parseIdParam(req.params.id);
    const promotion = await promotionsService.getPromotionById(id);
    res.json(promotion);
  }),
);

router.post(
  '/',
  requireAuth,
  requireAdmin,
  validateBody(createPromotionSchema),
  asyncHandler(async (req, res) => {
    const promotion = await promotionsService.createPromotion(req.body);
    res.status(201).json(promotion);
  }),
);

router.put(
  '/:id',
  requireAuth,
  requireAdmin,
  validateBody(updatePromotionSchema),
  asyncHandler(async (req, res) => {
    const id = parseIdParam(req.params.id);
    const promotion = await promotionsService.updatePromotion(id, req.body);
    res.json(promotion);
  }),
);

router.delete(
  '/:id',
  requireAuth,
  requireAdmin,
  asyncHandler(async (req, res) => {
    const id = parseIdParam(req.params.id);
    await promotionsService.deletePromotion(id);
    res.status(204).send();
  }),
);

export default router;
