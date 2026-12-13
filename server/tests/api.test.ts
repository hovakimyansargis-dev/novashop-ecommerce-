import jwt from 'jsonwebtoken';
import request from 'supertest';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { env } from '../src/config/env.js';

const mockQuery = vi.fn();
const mockBeginTransaction = vi.fn();
const mockCommit = vi.fn();
const mockRollback = vi.fn();
const mockRelease = vi.fn();

const mockConnection = {
  query: mockQuery,
  beginTransaction: mockBeginTransaction,
  commit: mockCommit,
  rollback: mockRollback,
  release: mockRelease,
};

vi.mock('../src/config/db.js', () => ({
  pool: {
    query: (...args: unknown[]) => mockQuery(...args),
    getConnection: async () => mockConnection,
  },
  testDatabaseConnection: vi.fn(),
}));

import { app } from '../src/app.js';
import * as ordersService from '../src/services/orders.service.js';

describe('Shop API & Transactional Services', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('GET /api/health returns ok', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ status: 'ok', service: 'shop-api' });
  });

  it('GET /api/orders requires authentication', async () => {
    const res = await request(app).get('/api/orders');
    expect(res.status).toBe(401);
  });

  it('POST /api/products forbids customer role', async () => {
    const customerToken = jwt.sign(
      { id: 2, first_name: 'Aram', last_name: 'P', email: 'a@b.c', role: 'customer' },
      env.JWT_SECRET,
    );
    const res = await request(app)
      .post('/api/products')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({ name: 'Test', price: 10, stock: 5, category_id: null });

    expect(res.status).toBe(403);
  });

  it('createOrder rolls back when product stock is insufficient', async () => {
    mockQuery
      .mockResolvedValueOnce([[{ id: 1 }]]) // customer exists
      .mockResolvedValueOnce([{ insertId: 10 }]) // insert order
      .mockResolvedValueOnce([[{ id: 5, name: 'Keyboard', price: 90, stock: 1 }]]); // product lock

    await expect(
      ordersService.createOrder({
        customer_id: 1,
        items: [{ product_id: 5, quantity: 3 }],
      }),
    ).rejects.toThrow('Insufficient stock');

    expect(mockBeginTransaction).toHaveBeenCalledTimes(1);
    expect(mockRollback).toHaveBeenCalledTimes(1);
    expect(mockCommit).not.toHaveBeenCalled();
    expect(mockRelease).toHaveBeenCalledTimes(1);
  });

  it('updateOrderStatus to cancelled restores product stock', async () => {
    mockQuery
      .mockResolvedValueOnce([[{ id: 10, status: 'new' }]]) // lock order
      .mockResolvedValueOnce([{ affectedRows: 1 }]) // update order status
      .mockResolvedValueOnce([[{ product_id: 5, quantity: 2 }]]) // fetch order_items
      .mockResolvedValueOnce([{ affectedRows: 1 }]) // restore stock
      // getOrderById queries:
      .mockResolvedValueOnce([
        [{ id: 10, customer_id: 1, order_date: new Date(), status: 'cancelled', first_name: 'A', last_name: 'B', email: 'a@b.c' }],
      ])
      .mockResolvedValueOnce([[{ id: 1, order_id: 10, product_id: 5, quantity: 2, unit_price: 90 }]])
      .mockResolvedValueOnce([[]]);

    const result = await ordersService.updateOrderStatus(10, 'cancelled');

    expect(result.status).toBe('cancelled');
    expect(mockCommit).toHaveBeenCalledTimes(1);
    expect(mockQuery).toHaveBeenCalledWith(
      'UPDATE products SET stock = stock + ? WHERE id = ?',
      [2, 5],
    );
  });
});
