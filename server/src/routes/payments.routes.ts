import { Router } from 'express';
import { z } from 'zod';
import { AuthenticatedRequest, requireAuth } from '../middlewares/auth.js';
import { AppError } from '../middlewares/errorHandler.js';
import { parseIdParam, validateBody } from '../middlewares/validate.js';
import * as ordersService from '../services/orders.service.js';
import * as paymentsService from '../services/payments.service.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const router = Router();

const createPaymentSchema = z.object({
  order_id: z.coerce.number().int().positive(),
  amount: z.coerce.number().positive('Payment amount must be > 0'),
  method: z.enum(['cash', 'card']),
});

router.use(requireAuth);

router.get(
  '/order/:orderId',
  asyncHandler(async (req: AuthenticatedRequest, res) => {
    const orderId = parseIdParam(req.params.orderId);
    const order = await ordersService.getOrderById(orderId);
    if (req.user?.role !== 'admin' && order.customer_id !== req.user?.id) {
      throw new AppError('Forbidden', 403);
    }
    const payments = await paymentsService.listPaymentsByOrder(orderId);
    res.json(payments);
  }),
);

router.post(
  '/',
  validateBody(createPaymentSchema),
  asyncHandler(async (req: AuthenticatedRequest, res) => {
    const order = await ordersService.getOrderById(req.body.order_id);
    if (req.user?.role !== 'admin' && order.customer_id !== req.user?.id) {
      throw new AppError('Forbidden', 403);
    }
    const payment = await paymentsService.createPayment(req.body);
    res.status(201).json(payment);
  }),
);

export default router;
