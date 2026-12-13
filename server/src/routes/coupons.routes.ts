import { Router } from 'express';
import { z } from 'zod';
import { requireAdmin, requireAuth } from '../middlewares/auth.js';
import { parseIdParam, validateBody } from '../middlewares/validate.js';
import * as couponsService from '../services/coupons.service.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const router = Router();

const validateSchema = z.object({
  code: z.string().trim().min(1).max(40),
  subtotal: z.coerce.number().min(0),
});

const couponSchema = z.object({
  code: z.string().trim().min(2).max(40),
  discount_percent: z.coerce.number().int().min(1).max(90),
  min_order_amount: z.coerce.number().min(0).default(0),
  max_uses: z.coerce.number().int().positive().nullable().optional(),
  expires_at: z.string().nullable().optional(),
  is_active: z.boolean().optional().default(true),
});

router.post(
  '/validate',
  validateBody(validateSchema),
  asyncHandler(async (req, res) => {
    const result = await couponsService.validateCouponCode(req.body.code, req.body.subtotal);
    res.json(result);
  }),
);

router.use(requireAuth, requireAdmin);

router.get(
  '/',
  asyncHandler(async (_req, res) => {
    res.json(await couponsService.listCoupons());
  }),
);

router.post(
  '/',
  validateBody(couponSchema),
  asyncHandler(async (req, res) => {
    res.status(201).json(await couponsService.createCoupon(req.body));
  }),
);

router.put(
  '/:id',
  validateBody(couponSchema.partial()),
  asyncHandler(async (req, res) => {
    const id = parseIdParam(req.params.id);
    res.json(await couponsService.updateCoupon(id, req.body));
  }),
);

router.delete(
  '/:id',
  asyncHandler(async (req, res) => {
    const id = parseIdParam(req.params.id);
    await couponsService.deleteCoupon(id);
    res.status(204).send();
  }),
);

export default router;
