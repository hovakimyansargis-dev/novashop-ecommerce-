export interface Category {
  id: number;
  name: string;
  product_count?: number;
  sample_image?: string | null;
  min_price?: number | null;
}

export interface Product {
  id: number;
  name: string;
  description: string | null;
  image_url: string | null;
  color?: string | null;
  size?: string | null;
  cost_price?: number;
  shipping_cost?: number;
  customs_cost?: number;
  price: number;
  stock: number;
  category_id: number | null;
  category_name?: string | null;
  avg_rating?: number;
  review_count?: number;
  sold_count?: number;
  in_carts_qty?: number;
  in_carts_users?: number;
}

export interface ProductFacets {
  colors: string[];
  sizes: string[];
  minPrice: number;
  maxPrice: number;
}

export interface PaginatedResult<T> {
  items: T[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export type UserRole = 'customer' | 'admin';

export interface AuthUser {
  id: number;
  first_name: string;
  last_name: string;
  email: string;
  role: UserRole;
}

export interface Customer {
  id: number;
  first_name: string;
  last_name: string;
  email: string | null;
  phone: string | null;
  role: UserRole;
  created_at: string;
  orders_count?: number;
  units_bought?: number;
  total_ordered?: number;
  total_spent?: number;
  last_order_date?: string | null;
  active_cart_units?: number;
  in_transit_orders?: number;
  product_keywords?: string;
}

export interface CustomerPurchaseRow {
  order_id: number;
  order_date: string;
  status: string;
  product_id: number;
  product_name: string;
  product_image: string | null;
  quantity: number;
  unit_price: number;
  unit_cost: number;
  line_total: number;
  line_profit: number;
}

export type OrderStatus = 'new' | 'processing' | 'paid' | 'shipped' | 'completed' | 'cancelled';

export interface OrderTrackingEvent {
  id: number;
  order_id: number;
  stage: string;
  title: string;
  location: string | null;
  note: string | null;
  created_at: string;
}

export interface OrderSummary {
  id: number;
  customer_id: number;
  order_date: string;
  status: OrderStatus;
  coupon_code?: string | null;
  discount_amount?: number;
  tracking_number?: string | null;
  carrier?: string | null;
  shipping_address?: string | null;
  estimated_delivery?: string | null;
  latest_tracking_title?: string | null;
  latest_tracking_location?: string | null;
  first_name: string;
  last_name: string;
  email: string | null;
  total_units?: number;
  total_amount: number;
  total_cost?: number;
  net_profit?: number;
  paid_amount: number;
}

export interface OrderItem {
  id: number;
  order_id: number;
  product_id: number;
  quantity: number;
  unit_price: number;
  unit_cost?: number;
  product_name?: string;
}

export type PaymentMethod = 'cash' | 'card';

export interface Payment {
  id: number;
  order_id: number;
  amount: number;
  method: PaymentMethod;
  paid_at: string;
}

export interface OrderDetails {
  id: number;
  customer_id: number;
  order_date: string;
  status: OrderStatus;
  coupon_code?: string | null;
  discount_amount?: number;
  tracking_number?: string | null;
  carrier?: string | null;
  shipping_address?: string | null;
  estimated_delivery?: string | null;
  tracking_events?: OrderTrackingEvent[];
  customer?: Pick<Customer, 'id' | 'first_name' | 'last_name' | 'email'>;
  items: OrderItem[];
  payments: Payment[];
  total_units?: number;
  total_amount: number;
  total_cost?: number;
  net_profit?: number;
  paid_amount: number;
}

export interface AnalyticsSummary {
  totalSales: number;
  totalRevenue: number;
  unpaidBalance: number;
  totalProcurementCost: number;
  totalLogisticsAndCustomsCost: number;
  totalCogs: number;
  netProfit: number;
  profitMarginPercent: number;
  totalOrders: number;
  totalUnitsSold: number;
  totalCustomers: number;
  totalProducts: number;
  averageOrderValue: number;
  activeCouponsCount: number;
  inventoryRetailValue: number;
  inventoryLandedCost: number;
  lowStockProducts: Array<{ id: number; name: string; stock: number; price: number }>;
  topProducts: Array<{
    id: number;
    name: string;
    total_sold: number;
    revenue: number;
    cost: number;
    profit: number;
  }>;
  topCustomers: Array<{
    id: number;
    first_name: string;
    last_name: string;
    orders_count: number;
    units_bought: number;
    total_ordered: number;
    last_order_date: string | null;
  }>;
  ordersByStatus: Array<{ status: string; count: number }>;
  paymentMethods: Array<{ method: string; count: number; amount: number }>;
  categoryRevenue: Array<{
    category_name: string;
    units: number;
    revenue: number;
    profit: number;
  }>;
  dailyRevenue: Array<{
    day: string;
    revenue: number;
    cost: number;
    profit: number;
    orders: number;
  }>;
  recentOrders: Array<{
    id: number;
    first_name: string;
    last_name: string;
    status: string;
    order_date: string;
    total_units: number;
    total_amount: number;
    net_profit: number;
  }>;
}

export interface Promotion {
  id: number;
  title: string;
  description: string | null;
  banner_url: string | null;
  discount_percent: number;
  product_id: number | null;
  starts_at: string | null;
  ends_at: string | null;
  is_active: boolean;
  created_at: string;
  product_name?: string | null;
  product_price?: number | null;
  product_image?: string | null;
  product_stock?: number | null;
}

export interface Review {
  id: number;
  product_id: number;
  customer_id: number;
  rating: number;
  comment: string | null;
  created_at: string;
  first_name?: string;
  last_name?: string;
}

export interface Coupon {
  id: number;
  code: string;
  discount_percent: number;
  min_order_amount: number;
  max_uses: number | null;
  used_count: number;
  expires_at: string | null;
  is_active: boolean;
  created_at: string;
}

export interface DemandAnalytics {
  activeCartsCount: number;
  totalItemsInCarts: number;
  potentialCartValue: number;
  liveCartEntries: Array<{
    id: number;
    session_id: string;
    customer_id: number | null;
    customer_name: string;
    customer_email: string | null;
    product_id: number;
    product_name: string;
    product_image: string | null;
    product_price: number;
    quantity: number;
    updated_at: string;
  }>;
  productDemand: Array<{
    product_id: number;
    name: string;
    category_name: string;
    price: number;
    stock: number;
    sold_units: number;
    in_carts_users: number;
    in_carts_qty: number;
    demand_points: number;
    sell_through_percent: number;
    conversion_percent: number;
    demand_percent: number;
  }>;
  categoryDemand: Array<{
    category_name: string;
    sold_units: number;
    in_carts_qty: number;
    demand_share_percent: number;
  }>;
}

export interface CustomerProfile360 {
  customer: Customer;
  summary: {
    ordersCount: number;
    totalUnits: number;
    totalOrdered: number;
    totalPaid: number;
    totalProfit: number;
    avgOrderValue: number;
    activeTrackingCount: number;
    activeCartUnits: number;
    activeCartValue: number;
  };
  favoriteProducts: Array<{
    product_id: number;
    product_name: string;
    product_image: string | null;
    category_name: string;
    times_ordered: number;
    total_qty: number;
    total_spent: number;
    total_profit: number;
  }>;
  categoryAffinity: Array<{
    category_name: string;
    units: number;
    spent: number;
    share_percent: number;
  }>;
  activeCart: Array<{
    product_id: number;
    product_name: string;
    product_image: string | null;
    price: number;
    quantity: number;
    updated_at: string;
  }>;
  ordersWithTracking: Array<{
    id: number;
    order_date: string;
    status: OrderStatus;
    tracking_number: string | null;
    carrier: string | null;
    shipping_address: string | null;
    estimated_delivery: string | null;
    total_units: number;
    total_amount: number;
    events: OrderTrackingEvent[];
  }>;
  purchases: CustomerPurchaseRow[];
  reviews: Array<{
    id: number;
    product_id: number;
    product_name: string;
    rating: number;
    comment: string | null;
    created_at: string;
  }>;
}
