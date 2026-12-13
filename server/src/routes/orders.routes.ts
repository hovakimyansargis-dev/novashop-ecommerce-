import { Router } from 'express';
import { z } from 'zod';
import { AuthenticatedRequest, requireAdmin, requireAuth } from '../middlewares/auth.js';
import { AppError } from '../middlewares/errorHandler.js';
import { parseIdParam, validateBody } from '../middlewares/validate.js';
import * as ordersService from '../services/orders.service.js';
import * as paymentsService from '../services/payments.service.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const router = Router();

const createOrderSchema = z.object({
  customer_id: z.coerce.number().int().positive().optional(),
  coupon_code: z.string().trim().max(40).nullable().optional(),
  payment_method: z.enum(['card', 'cash']).optional(),
  shipping_address: z.string().trim().max(255).nullable().optional(),
  carrier: z.string().trim().max(60).nullable().optional(),
  items: z
    .array(
      z.object({
        product_id: z.coerce.number().int().positive(),
        quantity: z.coerce.number().int().positive(),
      }),
    )
    .min(1, 'Order must contain at least one item'),
});

const updateStatusSchema = z.object({
  status: z.enum(['new', 'processing', 'paid', 'shipped', 'completed', 'cancelled']),
});

const trackingUpdateSchema = z.object({
  status: z.enum(['new', 'processing', 'paid', 'shipped', 'completed', 'cancelled']).optional(),
  carrier: z.string().trim().max(60).nullable().optional(),
  shipping_address: z.string().trim().max(255).nullable().optional(),
  estimated_delivery: z.string().trim().max(20).nullable().optional(),
  title: z.string().trim().min(2).max(140),
  location: z.string().trim().max(120).nullable().optional(),
  note: z.string().trim().max(255).nullable().optional(),
});

router.use(requireAuth);

router.get(
  '/',
  asyncHandler(async (req: AuthenticatedRequest, res) => {
    const mineOnly = req.query.mine === 'true' || req.user?.role !== 'admin';
    const customerFilter = mineOnly ? req.user?.id : undefined;
    const orders = await ordersService.listOrders(customerFilter);
    if (mineOnly) {
      res.json(
        orders.map(({ total_cost: _tc, net_profit: _np, ...safeOrder }) => safeOrder),
      );
      return;
    }
    res.json(orders);
  }),
);

router.get(
  '/:id',
  asyncHandler(async (req: AuthenticatedRequest, res) => {
    const id = parseIdParam(req.params.id);
    const order = await ordersService.getOrderById(id);
    if (req.user?.role !== 'admin' && order.customer_id !== req.user?.id) {
      throw new AppError('Forbidden', 403);
    }
    if (req.query.mine === 'true' || req.user?.role !== 'admin') {
      const { total_cost: _tc, net_profit: _np, ...safeOrder } = order;
      res.json({
        ...safeOrder,
        items: safeOrder.items.map(({ unit_cost: _uc, ...safeItem }) => safeItem),
      });
      return;
    }
    res.json(order);
  }),
);

router.post(
  '/',
  validateBody(createOrderSchema),
  asyncHandler(async (req: AuthenticatedRequest, res) => {
    const targetCustomerId =
      req.user?.role === 'admin' && req.body.customer_id
        ? req.body.customer_id
        : req.user?.id;
    if (!targetCustomerId) {
      throw new AppError('Customer ID is required', 400);
    }
    let order = await ordersService.createOrder({
      customer_id: targetCustomerId,
      coupon_code: req.body.coupon_code,
      shipping_address: req.body.shipping_address,
      carrier: req.body.carrier,
      items: req.body.items,
    });
    if (req.body.payment_method === 'card' && order.total_amount > 0) {
      await paymentsService.createPayment({
        order_id: order.id,
        amount: order.total_amount,
        method: 'card',
      });
      order = await ordersService.getOrderById(order.id);
    }
    res.status(201).json(order);
  }),
);

router.patch(
  '/:id/status',
  requireAdmin,
  validateBody(updateStatusSchema),
  asyncHandler(async (req, res) => {
    const id = parseIdParam(req.params.id);
    const stageTitles: Record<string, string> = {
      new: 'Order Marked New',
      processing: 'Packed & Preparing at Fulfillment Center',
      paid: 'Payment Confirmed & Ready for Dispatch',
      shipped: 'Handed Over to Courier — In Transit',
      completed: 'Delivered to Customer',
      cancelled: 'Order Cancelled & Stock Restored',
    };
    const order = await ordersService.addTrackingUpdate(id, {
      status: req.body.status,
      title: stageTitles[req.body.status] ?? `Status changed to ${req.body.status}`,
      location: 'Fulfillment Operations',
    });
    res.json(order);
  }),
);

router.post(
  '/:id/tracking',
  requireAdmin,
  validateBody(trackingUpdateSchema),
  asyncHandler(async (req, res) => {
    const id = parseIdParam(req.params.id);
    const order = await ordersService.addTrackingUpdate(id, req.body);
    res.json(order);
  }),
);

router.post(
  '/:id/cancel',
  asyncHandler(async (req: AuthenticatedRequest, res) => {
    const id = parseIdParam(req.params.id);
    const existing = await ordersService.getOrderById(id);
    if (req.user?.role !== 'admin' && existing.customer_id !== req.user?.id) {
      throw new AppError('Forbidden', 403);
    }
    const order = await ordersService.addTrackingUpdate(id, {
      status: 'cancelled',
      title: 'Order Cancelled & Inventory Restored',
      location: req.user?.role === 'admin' ? 'Admin Console' : 'Customer Request',
    });
    res.json(order);
  }),
);

export default router;
