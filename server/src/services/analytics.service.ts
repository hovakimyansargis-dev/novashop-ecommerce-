import { RowDataPacket } from 'mysql2';
import { pool } from '../config/db.js';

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

export async function getAnalyticsSummary(): Promise<AnalyticsSummary> {
  // 1. Exact collected payments
  const [revenueRows] = await pool.query<RowDataPacket[]>(
    'SELECT COALESCE(SUM(amount), 0) AS totalRevenue FROM payments',
  );

  // 2. Exact sales & COGS breakdown across all non-cancelled orders
  const [econRows] = await pool.query<RowDataPacket[]>(
    `SELECT
       COUNT(DISTINCT o.id) AS activeOrders,
       COALESCE(SUM(oi.quantity), 0) AS totalUnitsSold,
       COALESCE(SUM(oi.quantity * oi.unit_price), 0) AS grossItemsSales,
       COALESCE(SUM(oi.quantity * p.cost_price), 0) AS procurementCost,
       COALESCE(SUM(oi.quantity * (p.shipping_cost + p.customs_cost)), 0) AS logisticsCost,
       COALESCE(SUM(oi.quantity * oi.unit_cost), 0) AS totalCogs
     FROM orders o
     JOIN order_items oi ON oi.order_id = o.id
     JOIN products p ON oi.product_id = p.id
     WHERE o.status != 'cancelled'`,
  );

  const [discountRows] = await pool.query<RowDataPacket[]>(
    `SELECT COALESCE(SUM(discount_amount), 0) AS totalDiscounts
     FROM orders
     WHERE status != 'cancelled'`,
  );

  const [ordersCountRows] = await pool.query<RowDataPacket[]>(
    'SELECT COUNT(*) AS totalOrders FROM orders',
  );
  const [customersCountRows] = await pool.query<RowDataPacket[]>(
    'SELECT COUNT(*) AS totalCustomers FROM customers',
  );
  const [invRows] = await pool.query<RowDataPacket[]>(
    `SELECT
       COUNT(*) AS totalProducts,
       COALESCE(SUM(stock * price), 0) AS inventoryRetailValue,
       COALESCE(SUM(stock * (cost_price + shipping_cost + customs_cost)), 0) AS inventoryLandedCost
     FROM products`,
  );
  const [couponsCountRows] = await pool.query<RowDataPacket[]>(
    'SELECT COUNT(*) AS activeCouponsCount FROM coupons WHERE is_active = TRUE',
  );

  const [lowStockRows] = await pool.query<RowDataPacket[]>(
    'SELECT id, name, stock, price FROM products WHERE stock < 5 ORDER BY stock ASC LIMIT 12',
  );

  const [topProductRows] = await pool.query<RowDataPacket[]>(
    `SELECT
       p.id,
       p.name,
       COALESCE(SUM(oi.quantity), 0) AS total_sold,
       COALESCE(SUM(oi.quantity * oi.unit_price), 0) AS revenue,
       COALESCE(SUM(oi.quantity * oi.unit_cost), 0) AS cost
     FROM order_items oi
     JOIN orders o ON oi.order_id = o.id
     JOIN products p ON oi.product_id = p.id
     WHERE o.status != 'cancelled'
     GROUP BY p.id, p.name
     ORDER BY revenue DESC
     LIMIT 6`,
  );

  const [topCustomerRows] = await pool.query<RowDataPacket[]>(
    `SELECT
       c.id,
       c.first_name,
       c.last_name,
       COUNT(DISTINCT o.id) AS orders_count,
       COALESCE(SUM(oi.quantity), 0) AS units_bought,
       COALESCE(SUM(oi.quantity * oi.unit_price), 0) AS total_ordered,
       MAX(o.order_date) AS last_order_date
     FROM customers c
     JOIN orders o ON o.customer_id = c.id
     JOIN order_items oi ON oi.order_id = o.id
     WHERE o.status != 'cancelled'
     GROUP BY c.id, c.first_name, c.last_name
     ORDER BY total_ordered DESC
     LIMIT 6`,
  );

  const [statusRows] = await pool.query<RowDataPacket[]>(
    'SELECT status, COUNT(*) AS count FROM orders GROUP BY status ORDER BY count DESC',
  );

  const [payMethodRows] = await pool.query<RowDataPacket[]>(
    'SELECT method, COUNT(*) AS count, COALESCE(SUM(amount), 0) AS amount FROM payments GROUP BY method ORDER BY amount DESC',
  );

  const [catRevRows] = await pool.query<RowDataPacket[]>(
    `SELECT
       COALESCE(c.name, 'Uncategorized') AS category_name,
       COALESCE(SUM(oi.quantity), 0) AS units,
       COALESCE(SUM(oi.quantity * oi.unit_price), 0) AS revenue,
       COALESCE(SUM(oi.quantity * (oi.unit_price - oi.unit_cost)), 0) AS profit
     FROM order_items oi
     JOIN orders o ON oi.order_id = o.id
     JOIN products p ON oi.product_id = p.id
     LEFT JOIN categories c ON p.category_id = c.id
     WHERE o.status != 'cancelled'
     GROUP BY COALESCE(c.name, 'Uncategorized')
     ORDER BY revenue DESC
     LIMIT 8`,
  );

  const [dailyRows] = await pool.query<RowDataPacket[]>(
    `SELECT
       DATE_FORMAT(o.order_date, '%m-%d') AS day,
       COUNT(DISTINCT o.id) AS orders,
       COALESCE(SUM(oi.quantity * oi.unit_price), 0) AS revenue,
       COALESCE(SUM(oi.quantity * oi.unit_cost), 0) AS cost
     FROM orders o
     LEFT JOIN order_items oi ON oi.order_id = o.id
     WHERE o.status != 'cancelled' AND o.order_date >= DATE_SUB(CURDATE(), INTERVAL 14 DAY)
     GROUP BY DATE_FORMAT(o.order_date, '%m-%d')
     ORDER BY day ASC`,
  );

  const [recentRows] = await pool.query<RowDataPacket[]>(
    `SELECT
       o.id,
       o.status,
       o.order_date,
       c.first_name,
       c.last_name,
       COALESCE((SELECT SUM(oi.quantity) FROM order_items oi WHERE oi.order_id = o.id), 0) AS total_units,
       GREATEST(0, COALESCE((SELECT SUM(oi.quantity * oi.unit_price) FROM order_items oi WHERE oi.order_id = o.id), 0) - COALESCE(o.discount_amount, 0)) AS total_amount,
       COALESCE((SELECT SUM(oi.quantity * oi.unit_cost) FROM order_items oi WHERE oi.order_id = o.id), 0) AS total_cost
     FROM orders o
     JOIN customers c ON o.customer_id = c.id
     ORDER BY o.id DESC
     LIMIT 7`,
  );

  const grossItemsSales = Number(econRows[0]?.grossItemsSales ?? 0);
  const totalDiscounts = Number(discountRows[0]?.totalDiscounts ?? 0);
  const totalSales = Number(Math.max(0, grossItemsSales - totalDiscounts).toFixed(2));
  const totalRevenue = Number(Number(revenueRows[0]?.totalRevenue ?? 0).toFixed(2));
  const unpaidBalance = Number(Math.max(0, totalSales - totalRevenue).toFixed(2));

  const totalProcurementCost = Number(Number(econRows[0]?.procurementCost ?? 0).toFixed(2));
  const totalLogisticsAndCustomsCost = Number(Number(econRows[0]?.logisticsCost ?? 0).toFixed(2));
  const totalCogs = Number(Number(econRows[0]?.totalCogs ?? 0).toFixed(2));
  const netProfit = Number((totalSales - totalCogs).toFixed(2));
  const profitMarginPercent =
    totalSales > 0 ? Number(((netProfit / totalSales) * 100).toFixed(1)) : 0;

  const totalOrders = Number(ordersCountRows[0]?.totalOrders ?? 0);
  const activeOrders = Number(econRows[0]?.activeOrders ?? 0);

  return {
    totalSales,
    totalRevenue,
    unpaidBalance,
    totalProcurementCost,
    totalLogisticsAndCustomsCost,
    totalCogs,
    netProfit,
    profitMarginPercent,
    totalOrders,
    totalUnitsSold: Number(econRows[0]?.totalUnitsSold ?? 0),
    totalCustomers: Number(customersCountRows[0]?.totalCustomers ?? 0),
    totalProducts: Number(invRows[0]?.totalProducts ?? 0),
    averageOrderValue: activeOrders > 0 ? Number((totalSales / activeOrders).toFixed(2)) : 0,
    activeCouponsCount: Number(couponsCountRows[0]?.activeCouponsCount ?? 0),
    inventoryRetailValue: Number(Number(invRows[0]?.inventoryRetailValue ?? 0).toFixed(2)),
    inventoryLandedCost: Number(Number(invRows[0]?.inventoryLandedCost ?? 0).toFixed(2)),
    lowStockProducts: lowStockRows as AnalyticsSummary['lowStockProducts'],
    topProducts: topProductRows.map((r) => {
      const rev = Number(r.revenue);
      const cst = Number(r.cost);
      return {
        id: Number(r.id),
        name: String(r.name),
        total_sold: Number(r.total_sold),
        revenue: Number(rev.toFixed(2)),
        cost: Number(cst.toFixed(2)),
        profit: Number((rev - cst).toFixed(2)),
      };
    }),
    topCustomers: topCustomerRows.map((r) => ({
      id: Number(r.id),
      first_name: String(r.first_name),
      last_name: String(r.last_name),
      orders_count: Number(r.orders_count),
      units_bought: Number(r.units_bought),
      total_ordered: Number(Number(r.total_ordered).toFixed(2)),
      last_order_date: r.last_order_date ? String(r.last_order_date) : null,
    })),
    ordersByStatus: statusRows.map((r) => ({
      status: String(r.status),
      count: Number(r.count),
    })),
    paymentMethods: payMethodRows.map((r) => ({
      method: String(r.method),
      count: Number(r.count),
      amount: Number(Number(r.amount).toFixed(2)),
    })),
    categoryRevenue: catRevRows.map((r) => ({
      category_name: String(r.category_name),
      units: Number(r.units),
      revenue: Number(Number(r.revenue).toFixed(2)),
      profit: Number(Number(r.profit).toFixed(2)),
    })),
    dailyRevenue: dailyRows.map((r) => {
      const rev = Number(r.revenue);
      const cst = Number(r.cost);
      return {
        day: String(r.day),
        revenue: Number(rev.toFixed(2)),
        cost: Number(cst.toFixed(2)),
        profit: Number((rev - cst).toFixed(2)),
        orders: Number(r.orders),
      };
    }),
    recentOrders: recentRows.map((r) => {
      const amt = Number(r.total_amount);
      const cst = Number(r.total_cost);
      return {
        id: Number(r.id),
        first_name: String(r.first_name),
        last_name: String(r.last_name),
        status: String(r.status),
        order_date: String(r.order_date),
        total_units: Number(r.total_units),
        total_amount: Number(amt.toFixed(2)),
        net_profit: r.status === 'cancelled' ? 0 : Number((amt - cst).toFixed(2)),
      };
    }),
  };
}
