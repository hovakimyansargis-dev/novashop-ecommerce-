import { Router } from 'express';
import { requireAdmin, requireAuth } from '../middlewares/auth.js';
import * as analyticsService from '../services/analytics.service.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const router = Router();

router.get(
  '/summary',
  requireAuth,
  requireAdmin,
  asyncHandler(async (_req, res) => {
    const summary = await analyticsService.getAnalyticsSummary();
    res.json(summary);
  }),
);

export default router;
