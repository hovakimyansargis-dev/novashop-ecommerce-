import { createApi, fetchBaseQuery } from '@reduxjs/toolkit/query/react';
import {
  AnalyticsSummary,
  AuthUser,
  Category,
  Coupon,
  Customer,
  CustomerProfile360,
  CustomerPurchaseRow,
  DemandAnalytics,
  OrderDetails,
  OrderStatus,
  OrderSummary,
  PaginatedResult,
  ProductFacets,
  Payment,
  PaymentMethod,
  Product,
  Promotion,
  Review,
  UserRole,
} from '../types/shop';
import type { RootState } from './store';

export interface ProductQueryParams {
  categoryId?: number;
  search?: string;
  minPrice?: number;
  maxPrice?: number;
  colors?: string[];
  sizes?: string[];
  inStock?: boolean;
  minRating?: number;
  onSale?: boolean;
  page?: number;
  limit?: number;
  sortBy?: 'id' | 'price' | 'name' | 'stock' | 'popular' | 'rating';
  sortOrder?: 'asc' | 'desc';
}

export const shopApi = createApi({
  reducerPath: 'shopApi',
  baseQuery: fetchBaseQuery({
    baseUrl: '/api',
    prepareHeaders: (headers, { getState }) => {
      const token = (getState() as RootState).auth.token;
      if (token) {
        headers.set('Authorization', `Bearer ${token}`);
      }
      return headers;
    },
  }),
  tagTypes: ['Categories', 'Products', 'Customers', 'Orders', 'Analytics', 'Promotions', 'Reviews', 'Coupons', 'Demand'],
  endpoints: (builder) => ({
    login: builder.mutation<{ token: string; user: AuthUser }, { email: string; password: string }>({
      query: (body) => ({ url: '/auth/login', method: 'POST', body }),
    }),
    register: builder.mutation<
      { token: string; user: AuthUser },
      { first_name: string; last_name: string; email: string; password: string; phone?: string }
    >({
      query: (body) => ({ url: '/auth/register', method: 'POST', body }),
    }),

    getAnalyticsSummary: builder.query<AnalyticsSummary, void>({
      query: () => '/analytics/summary',
      providesTags: ['Analytics', 'Orders', 'Products'],
    }),

    getCategories: builder.query<Category[], void>({
      query: () => '/categories',
      providesTags: ['Categories'],
    }),
    createCategory: builder.mutation<Category, { name: string }>({
      query: (body) => ({ url: '/categories', method: 'POST', body }),
      invalidatesTags: ['Categories'],
    }),
    updateCategory: builder.mutation<Category, { id: number; name: string }>({
      query: ({ id, name }) => ({ url: `/categories/${id}`, method: 'PUT', body: { name } }),
      invalidatesTags: ['Categories', 'Products'],
    }),
    deleteCategory: builder.mutation<void, number>({
      query: (id) => ({ url: `/categories/${id}`, method: 'DELETE' }),
      invalidatesTags: ['Categories', 'Products'],
    }),

    getProducts: builder.query<PaginatedResult<Product>, ProductQueryParams | void>({
      query: (params) => {
        const sp = new URLSearchParams();
        if (params?.categoryId) sp.set('categoryId', String(params.categoryId));
        if (params?.search) sp.set('search', params.search);
        if (params?.minPrice !== undefined) sp.set('minPrice', String(params.minPrice));
        if (params?.maxPrice !== undefined) sp.set('maxPrice', String(params.maxPrice));
        if (params?.colors?.length) sp.set('colors', params.colors.join(','));
        if (params?.sizes?.length) sp.set('sizes', params.sizes.join(','));
        if (params?.inStock) sp.set('inStock', 'true');
        if (params?.minRating !== undefined) sp.set('minRating', String(params.minRating));
        if (params?.onSale) sp.set('onSale', 'true');
        if (params?.page) sp.set('page', String(params.page));
        if (params?.limit) sp.set('limit', String(params.limit));
        if (params?.sortBy) sp.set('sortBy', params.sortBy);
        if (params?.sortOrder) sp.set('sortOrder', params.sortOrder);
        const qs = sp.toString();
        return `/products${qs ? `?${qs}` : ''}`;
      },
      providesTags: ['Products'],
    }),
    getProductFacets: builder.query<ProductFacets, { categoryId?: number } | void>({
      query: (params) =>
        `/products/facets${params?.categoryId ? `?categoryId=${params.categoryId}` : ''}`,
      providesTags: ['Products'],
    }),
    getProductById: builder.query<Product, number>({
      query: (id) => `/products/${id}`,
      providesTags: (_r, _e, id) => [{ type: 'Products', id }],
    }),
    createProduct: builder.mutation<
      Product,
      {
        name: string;
        description?: string | null;
        image_url?: string | null;
        color?: string | null;
        size?: string | null;
        cost_price?: number;
        shipping_cost?: number;
        customs_cost?: number;
        price: number;
        stock: number;
        category_id: number | null;
      }
    >({
      query: (body) => ({ url: '/products', method: 'POST', body }),
      invalidatesTags: ['Products', 'Analytics'],
    }),
    updateProduct: builder.mutation<
      Product,
      {
        id: number;
        data: Partial<{
          name: string;
          description: string | null;
          image_url: string | null;
          color: string | null;
          size: string | null;
          cost_price: number;
          shipping_cost: number;
          customs_cost: number;
          price: number;
          stock: number;
          category_id: number | null;
        }>;
      }
    >({
      query: ({ id, data }) => ({ url: `/products/${id}`, method: 'PUT', body: data }),
      invalidatesTags: ['Products', 'Analytics'],
    }),
    deleteProduct: builder.mutation<void, number>({
      query: (id) => ({ url: `/products/${id}`, method: 'DELETE' }),
      invalidatesTags: ['Products', 'Analytics'],
    }),

    getCustomers: builder.query<Customer[], void>({
      query: () => '/customers',
      providesTags: ['Customers', 'Orders'],
    }),
    getCustomerPurchases: builder.query<
      {
        customer: Customer;
        purchases: CustomerPurchaseRow[];
        summary: {
          ordersCount: number;
          totalUnits: number;
          totalOrdered: number;
          totalPaid: number;
          totalProfit: number;
        };
      },
      number
    >({
      query: (id) => `/customers/${id}/purchases`,
      providesTags: (_r, _e, id) => [{ type: 'Customers', id }, 'Orders'],
    }),
    getCustomerProfile360: builder.query<CustomerProfile360, number>({
      query: (id) => `/customers/${id}/profile360`,
      providesTags: (_r, _e, id) => [{ type: 'Customers', id }, 'Orders', 'Demand'],
    }),
    createCustomer: builder.mutation<
      Customer,
      { first_name: string; last_name: string; email?: string | null; phone?: string | null }
    >({
      query: (body) => ({ url: '/customers', method: 'POST', body }),
      invalidatesTags: ['Customers', 'Analytics'],
    }),
    deleteCustomer: builder.mutation<void, number>({
      query: (id) => ({ url: `/customers/${id}`, method: 'DELETE' }),
      invalidatesTags: ['Customers', 'Analytics'],
    }),
    updateCustomerRole: builder.mutation<Customer, { id: number; role: UserRole }>({
      query: ({ id, role }) => ({ url: `/customers/${id}/role`, method: 'PATCH', body: { role } }),
      invalidatesTags: ['Customers'],
    }),

    getOrders: builder.query<OrderSummary[], { mine?: boolean } | void>({
      query: (params) => `/orders${params?.mine ? '?mine=true' : ''}`,
      providesTags: ['Orders'],
    }),
    getOrderById: builder.query<OrderDetails, { id: number; mine?: boolean } | number>({
      query: (arg) => {
        const id = typeof arg === 'number' ? arg : arg.id;
        const mine = typeof arg === 'object' && arg.mine;
        return `/orders/${id}${mine ? '?mine=true' : ''}`;
      },
      providesTags: (_result, _err, arg) => [{ type: 'Orders', id: typeof arg === 'number' ? arg : arg.id }],
    }),
    createOrder: builder.mutation<
      OrderDetails,
      {
        customer_id?: number;
        coupon_code?: string | null;
        payment_method?: PaymentMethod;
        shipping_address?: string | null;
        carrier?: string | null;
        items: Array<{ product_id: number; quantity: number }>;
      }
    >({
      query: (body) => ({ url: '/orders', method: 'POST', body }),
      invalidatesTags: ['Orders', 'Products', 'Analytics', 'Coupons', 'Demand', 'Customers'],
    }),
    updateOrderStatus: builder.mutation<OrderDetails, { id: number; status: OrderStatus }>({
      query: ({ id, status }) => ({
        url: `/orders/${id}/status`,
        method: 'PATCH',
        body: { status },
      }),
      invalidatesTags: (_result, _err, { id }) => ['Orders', 'Products', 'Analytics', 'Customers', { type: 'Orders', id }],
    }),
    addOrderTrackingUpdate: builder.mutation<
      OrderDetails,
      {
        id: number;
        data: {
          status?: OrderStatus;
          carrier?: string | null;
          shipping_address?: string | null;
          estimated_delivery?: string | null;
          title: string;
          location?: string | null;
          note?: string | null;
        };
      }
    >({
      query: ({ id, data }) => ({
        url: `/orders/${id}/tracking`,
        method: 'POST',
        body: data,
      }),
      invalidatesTags: (_result, _err, { id }) => ['Orders', 'Products', 'Analytics', 'Customers', { type: 'Orders', id }],
    }),
    cancelOrder: builder.mutation<OrderDetails, number>({
      query: (id) => ({ url: `/orders/${id}/cancel`, method: 'POST' }),
      invalidatesTags: (_result, _err, id) => ['Orders', 'Products', 'Analytics', { type: 'Orders', id }],
    }),

    createPayment: builder.mutation<
      Payment,
      { order_id: number; amount: number; method: PaymentMethod }
    >({
      query: (body) => ({ url: '/payments', method: 'POST', body }),
      invalidatesTags: (_result, _err, { order_id }) => [
        'Orders',
        'Analytics',
        { type: 'Orders', id: order_id },
      ],
    }),

    getPromotions: builder.query<Promotion[], { all?: boolean } | void>({
      query: (params) => `/promotions${params?.all ? '?all=true' : ''}`,
      providesTags: ['Promotions'],
    }),
    createPromotion: builder.mutation<
      Promotion,
      {
        title: string;
        description?: string | null;
        banner_url?: string | null;
        discount_percent: number;
        product_id?: number | null;
        starts_at?: string | null;
        ends_at?: string | null;
        is_active?: boolean;
      }
    >({
      query: (body) => ({ url: '/promotions', method: 'POST', body }),
      invalidatesTags: ['Promotions'],
    }),
    updatePromotion: builder.mutation<
      Promotion,
      {
        id: number;
        data: Partial<{
          title: string;
          description: string | null;
          banner_url: string | null;
          discount_percent: number;
          product_id: number | null;
          starts_at: string | null;
          ends_at: string | null;
          is_active: boolean;
        }>;
      }
    >({
      query: ({ id, data }) => ({ url: `/promotions/${id}`, method: 'PUT', body: data }),
      invalidatesTags: ['Promotions'],
    }),
    deletePromotion: builder.mutation<void, number>({
      query: (id) => ({ url: `/promotions/${id}`, method: 'DELETE' }),
      invalidatesTags: ['Promotions'],
    }),

    getProductReviews: builder.query<
      { items: Review[]; averageRating: number; totalReviews: number },
      number
    >({
      query: (productId) => `/reviews/product/${productId}`,
      providesTags: (_r, _e, productId) => [{ type: 'Reviews', id: productId }],
    }),
    createReview: builder.mutation<
      Review,
      { product_id: number; rating: number; comment?: string | null }
    >({
      query: (body) => ({ url: '/reviews', method: 'POST', body }),
      invalidatesTags: (_r, _e, { product_id }) => [
        { type: 'Reviews', id: product_id },
        'Products',
        { type: 'Products', id: product_id },
      ],
    }),
    deleteReview: builder.mutation<void, { id: number; product_id: number }>({
      query: ({ id }) => ({ url: `/reviews/${id}`, method: 'DELETE' }),
      invalidatesTags: (_r, _e, { product_id }) => [
        { type: 'Reviews', id: product_id },
        'Products',
        { type: 'Products', id: product_id },
      ],
    }),

    validateCoupon: builder.mutation<
      { code: string; discount_percent: number; discount_amount: number },
      { code: string; subtotal: number }
    >({
      query: (body) => ({ url: '/coupons/validate', method: 'POST', body }),
    }),
    getCoupons: builder.query<Coupon[], void>({
      query: () => '/coupons',
      providesTags: ['Coupons'],
    }),
    createCoupon: builder.mutation<
      Coupon,
      {
        code: string;
        discount_percent: number;
        min_order_amount?: number;
        max_uses?: number | null;
        expires_at?: string | null;
        is_active?: boolean;
      }
    >({
      query: (body) => ({ url: '/coupons', method: 'POST', body }),
      invalidatesTags: ['Coupons', 'Analytics'],
    }),
    updateCoupon: builder.mutation<
      Coupon,
      {
        id: number;
        data: Partial<{
          code: string;
          discount_percent: number;
          min_order_amount: number;
          max_uses: number | null;
          expires_at: string | null;
          is_active: boolean;
        }>;
      }
    >({
      query: ({ id, data }) => ({ url: `/coupons/${id}`, method: 'PUT', body: data }),
      invalidatesTags: ['Coupons', 'Analytics'],
    }),
    deleteCoupon: builder.mutation<void, number>({
      query: (id) => ({ url: `/coupons/${id}`, method: 'DELETE' }),
      invalidatesTags: ['Coupons', 'Analytics'],
    }),

    syncCart: builder.mutation<
      { ok: boolean },
      { session_id: string; customer_id?: number | null; items: Array<{ product_id: number; quantity: number }> }
    >({
      query: (body) => ({ url: '/cart/sync', method: 'POST', body }),
      invalidatesTags: ['Demand'],
    }),
    getDemandAnalytics: builder.query<DemandAnalytics, void>({
      query: () => '/cart/demand',
      providesTags: ['Demand', 'Orders', 'Products'],
    }),
  }),
});

export const {
  useLoginMutation,
  useRegisterMutation,
  useGetAnalyticsSummaryQuery,
  useGetCategoriesQuery,
  useCreateCategoryMutation,
  useUpdateCategoryMutation,
  useDeleteCategoryMutation,
  useGetProductsQuery,
  useGetProductByIdQuery,
  useGetProductFacetsQuery,
  useCreateProductMutation,
  useUpdateProductMutation,
  useDeleteProductMutation,
  useGetCustomersQuery,
  useGetCustomerPurchasesQuery,
  useGetCustomerProfile360Query,
  useCreateCustomerMutation,
  useDeleteCustomerMutation,
  useUpdateCustomerRoleMutation,
  useGetOrdersQuery,
  useGetOrderByIdQuery,
  useCreateOrderMutation,
  useUpdateOrderStatusMutation,
  useAddOrderTrackingUpdateMutation,
  useCancelOrderMutation,
  useCreatePaymentMutation,
  useGetPromotionsQuery,
  useCreatePromotionMutation,
  useUpdatePromotionMutation,
  useDeletePromotionMutation,
  useGetProductReviewsQuery,
  useCreateReviewMutation,
  useDeleteReviewMutation,
  useValidateCouponMutation,
  useGetCouponsQuery,
  useCreateCouponMutation,
  useUpdateCouponMutation,
  useDeleteCouponMutation,
  useSyncCartMutation,
  useGetDemandAnalyticsQuery,
} = shopApi;
