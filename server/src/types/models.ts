export interface Category {
  id: number;
  name: string;
  product_count?: number;
}

export interface Product {
  id: number;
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
  category_name?: string | null;
  avg_rating?: number;
  review_count?: number;
  sold_count?: number;
}

export type UserRole = 'customer' | 'admin';

export interface Customer {
  id: number;
  first_name: string;
  last_name: string;
  email: string | null;
  phone: string | null;
  role: UserRole;
  created_at: Date;
  orders_count?: number;
  units_bought?: number;
  total_ordered?: number;
  total_spent?: number;
  last_order_date?: Date | string | null;
  active_cart_units?: number;
  in_transit_orders?: number;
  product_keywords?: string | null;
}

export interface AuthUser {
  id: number;
  first_name: string;
  last_name: string;
  email: string;
  role: UserRole;
}

export type OrderStatus = 'new' | 'processing' | 'paid' | 'shipped' | 'completed' | 'cancelled';

export interface Order {
  id: number;
  customer_id: number;
  order_date: Date;
  status: OrderStatus;
  coupon_code?: string | null;
  discount_amount?: number;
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
  paid_at: Date;
}

export interface OrderTrackingEvent {
  id: number;
  order_id: number;
  stage: string;
  title: string;
  location: string | null;
  note: string | null;
  created_at: Date | string;
}

export interface OrderDetails extends Order {
  tracking_number?: string | null;
  carrier?: string | null;
  shipping_address?: string | null;
  estimated_delivery?: string | null;
  tracking_events?: OrderTrackingEvent[];
  customer?: Pick<Customer, 'id' | 'first_name' | 'last_name' | 'email'>;
  items: OrderItem[];
  payments: Payment[];
  total_amount: number;
  paid_amount: number;
  total_cost?: number;
  net_profit?: number;
  total_units?: number;
}

export interface PaginatedResult<T> {
  items: T[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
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
  created_at: Date;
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
  created_at: Date;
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
  created_at: Date;
}
