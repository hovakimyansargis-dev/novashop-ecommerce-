import { Router } from 'express';
import { z } from 'zod';
import { requireAdmin, requireAuth } from '../middlewares/auth.js';
import { validateBody } from '../middlewares/validate.js';
import * as cartService from '../services/cart.service.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const router = Router();

const syncCartSchema = z.object({
  session_id: z.string().trim().min(4).max(64),
  customer_id: z.coerce.number().int().positive().nullable().optional(),
  items: z.array(
    z.object({
      product_id: z.coerce.number().int().positive(),
      quantity: z.coerce.number().int().min(0),
    }),
  ),
});

router.post(
  '/sync',
  validateBody(syncCartSchema),
  asyncHandler(async (req, res) => {
    await cartService.syncCart(req.body);
    res.json({ ok: true });
  }),
);

router.get(
  '/demand',
  requireAuth,
  requireAdmin,
  asyncHandler(async (_req, res) => {
    res.json(await cartService.getDemandAnalytics());
  }),
);

export default router;
