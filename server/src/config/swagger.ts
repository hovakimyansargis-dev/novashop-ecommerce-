export const swaggerDocument = {
  openapi: '3.0.3',
  info: {
    title: 'Shop Full-Stack API',
    version: '1.0.0',
    description:
      'REST API for the Shop portfolio application built with Node.js, Express, TypeScript, and MySQL.',
  },
  servers: [{ url: '/api' }],
  components: {
    securitySchemes: {
      bearerAuth: {
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'JWT',
      },
    },
  },
  paths: {
    '/health': {
      get: {
        summary: 'Health check',
        tags: ['System'],
        responses: { 200: { description: 'Service is healthy' } },
      },
    },
    '/auth/register': {
      post: {
        summary: 'Register a new customer account',
        tags: ['Auth'],
        responses: { 201: { description: 'Registered and JWT returned' } },
      },
    },
    '/auth/login': {
      post: {
        summary: 'Login with email and password',
        tags: ['Auth'],
        responses: { 200: { description: 'JWT and user profile returned' } },
      },
    },
    '/auth/me': {
      get: {
        summary: 'Get current authenticated user',
        tags: ['Auth'],
        security: [{ bearerAuth: [] }],
        responses: { 200: { description: 'Current user' } },
      },
    },
    '/products': {
      get: {
        summary: 'List products with pagination, search, category filter, and sorting',
        tags: ['Products'],
        parameters: [
          { name: 'page', in: 'query', schema: { type: 'integer', default: 1 } },
          { name: 'limit', in: 'query', schema: { type: 'integer', default: 12 } },
          { name: 'categoryId', in: 'query', schema: { type: 'integer' } },
          { name: 'search', in: 'query', schema: { type: 'string' } },
          { name: 'sortBy', in: 'query', schema: { type: 'string', enum: ['id', 'price', 'name', 'stock'] } },
          { name: 'sortOrder', in: 'query', schema: { type: 'string', enum: ['asc', 'desc'] } },
        ],
        responses: { 200: { description: 'Paginated product list' } },
      },
      post: {
        summary: 'Create a product (Admin)',
        tags: ['Products'],
        security: [{ bearerAuth: [] }],
        responses: { 201: { description: 'Product created' } },
      },
    },
    '/categories': {
      get: { summary: 'List all categories', tags: ['Categories'], responses: { 200: { description: 'Category list' } } },
    },
    '/orders': {
      get: {
        summary: 'List orders (Admin sees all; Customer sees own orders)',
        tags: ['Orders'],
        security: [{ bearerAuth: [] }],
        responses: { 200: { description: 'Order list' } },
      },
      post: {
        summary: 'Create an order with transactional stock reservation',
        tags: ['Orders'],
        security: [{ bearerAuth: [] }],
        responses: { 201: { description: 'Order created' } },
      },
    },
    '/orders/{id}/cancel': {
      post: {
        summary: 'Cancel an order and restore product stock',
        tags: ['Orders'],
        security: [{ bearerAuth: [] }],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'integer' } }],
        responses: { 200: { description: 'Order cancelled and stock restored' } },
      },
    },
    '/payments': {
      post: {
        summary: 'Record a cash or card payment for an order',
        tags: ['Payments'],
        security: [{ bearerAuth: [] }],
        responses: { 201: { description: 'Payment recorded' } },
      },
    },
    '/analytics/summary': {
      get: {
        summary: 'Get revenue, top products, low stock alerts, and order stats (Admin)',
        tags: ['Analytics'],
        security: [{ bearerAuth: [] }],
        responses: { 200: { description: 'Analytics summary' } },
      },
    },
  },
};
