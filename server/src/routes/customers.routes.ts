import { Router } from 'express';
import { z } from 'zod';
import { requireAdmin, requireAuth } from '../middlewares/auth.js';
import { parseIdParam, validateBody } from '../middlewares/validate.js';
import * as customersService from '../services/customers.service.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const router = Router();

const createCustomerSchema = z.object({
  first_name: z.string().trim().min(1, 'First name is required').max(50),
  last_name: z.string().trim().min(1, 'Last name is required').max(50),
  email: z.string().trim().email('Invalid email').max(100).nullable().optional(),
  phone: z.string().trim().max(20).nullable().optional(),
});

const updateCustomerSchema = createCustomerSchema.partial();

router.use(requireAuth, requireAdmin);

router.get(
  '/',
  asyncHandler(async (_req, res) => {
    const customers = await customersService.listCustomers();
    res.json(customers);
  }),
);

router.get(
  '/:id',
  asyncHandler(async (req, res) => {
    const id = parseIdParam(req.params.id);
    const customer = await customersService.getCustomerById(id);
    res.json(customer);
  }),
);

router.get(
  '/:id/purchases',
  asyncHandler(async (req, res) => {
    const id = parseIdParam(req.params.id);
    res.json(await customersService.getCustomerPurchases(id));
  }),
);

router.get(
  '/:id/profile360',
  asyncHandler(async (req, res) => {
    const id = parseIdParam(req.params.id);
    res.json(await customersService.getCustomerProfile360(id));
  }),
);

router.post(
  '/',
  validateBody(createCustomerSchema),
  asyncHandler(async (req, res) => {
    const customer = await customersService.createCustomer(req.body);
    res.status(201).json(customer);
  }),
);

router.put(
  '/:id',
  validateBody(updateCustomerSchema),
  asyncHandler(async (req, res) => {
    const id = parseIdParam(req.params.id);
    const customer = await customersService.updateCustomer(id, req.body);
    res.json(customer);
  }),
);

router.patch(
  '/:id/role',
  validateBody(z.object({ role: z.enum(['customer', 'admin']) })),
  asyncHandler(async (req, res) => {
    const id = parseIdParam(req.params.id);
    const customer = await customersService.updateCustomerRole(id, req.body.role);
    res.json(customer);
  }),
);

router.delete(
  '/:id',
  asyncHandler(async (req, res) => {
    const id = parseIdParam(req.params.id);
    await customersService.deleteCustomer(id);
    res.status(204).send();
  }),
);

export default router;
