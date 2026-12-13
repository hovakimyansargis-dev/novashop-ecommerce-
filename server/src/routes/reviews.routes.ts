import { Router } from 'express';
import { z } from 'zod';
import { AuthenticatedRequest, requireAuth } from '../middlewares/auth.js';
import { parseIdParam, validateBody } from '../middlewares/validate.js';
import * as reviewsService from '../services/reviews.service.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const router = Router();

const createReviewSchema = z.object({
  product_id: z.coerce.number().int().positive(),
  rating: z.coerce.number().int().min(1).max(5),
  comment: z.string().trim().max(1000).nullable().optional(),
});

router.get(
  '/product/:productId',
  asyncHandler(async (req, res) => {
    const productId = parseIdParam(req.params.productId);
    res.json(await reviewsService.listProductReviews(productId));
  }),
);

router.post(
  '/',
  requireAuth,
  validateBody(createReviewSchema),
  asyncHandler(async (req: AuthenticatedRequest, res) => {
    const review = await reviewsService.createReview({
      product_id: req.body.product_id,
      customer_id: req.user!.id,
      rating: req.body.rating,
      comment: req.body.comment,
    });
    res.status(201).json(review);
  }),
);

router.delete(
  '/:id',
  requireAuth,
  asyncHandler(async (req: AuthenticatedRequest, res) => {
    const id = parseIdParam(req.params.id);
    await reviewsService.deleteReview(id, req.user!);
    res.status(204).send();
  }),
);

export default router;
