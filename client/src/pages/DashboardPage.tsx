import AccountBalanceWalletOutlinedIcon from '@mui/icons-material/AccountBalanceWalletOutlined';
import AddIcon from '@mui/icons-material/Add';
import AttachMoneyIcon from '@mui/icons-material/AttachMoney';
import Inventory2OutlinedIcon from '@mui/icons-material/Inventory2Outlined';
import LocalShippingOutlinedIcon from '@mui/icons-material/LocalShippingOutlined';
import PeopleOutlineIcon from '@mui/icons-material/PeopleOutline';
import ReceiptLongOutlinedIcon from '@mui/icons-material/ReceiptLongOutlined';
import SavingsOutlinedIcon from '@mui/icons-material/SavingsOutlined';
import WarningAmberIcon from '@mui/icons-material/WarningAmber';
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  CircularProgress,
  Divider,
  Grid2,
  LinearProgress,
  Link,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  Typography,
} from '@mui/material';
import { ReactNode } from 'react';
import { Link as RouterLink } from 'react-router-dom';
import { SvgAreaTrendChart, SvgDonutChart } from '../components/AdminVisualCharts';
import { useGetAnalyticsSummaryQuery, useUpdateProductMutation } from '../store/shopApi';
import { useAppDispatch } from '../store/store';
import { showSnackbar } from '../store/uiSlice';

export function DashboardPage() {
  const dispatch = useAppDispatch();
  const { data, isLoading, isError } = useGetAnalyticsSummaryQuery();
  const [updateProduct] = useUpdateProductMutation();

  if (isLoading) {
    return (
      <Box display="flex" justifyContent="center" py={8}>
        <CircularProgress />
      </Box>
    );
  }

  if (isError || !data) {
    return (
      <Alert severity="error">
        Failed to load analytics. Make sure you are signed in as an Admin.
      </Alert>
    );
  }

  const maxTopRevenue = Math.max(1, ...data.topProducts.map((p) => p.revenue));
  const maxCatRevenue = Math.max(1, ...(data.categoryRevenue ?? []).map((c) => c.revenue));

  const handleQuickRestock = async (id: number, name: string, currentStock: number) => {
    await updateProduct({ id, data: { stock: currentStock + 10 } }).unwrap();
    dispatch(showSnackbar({ message: `Restocked "${name}" (+10 units)` }));
  };

  return (
    <Box>
      <Stack
        direction={{ xs: 'column', sm: 'row' }}
        justifyContent="space-between"
        alignItems={{ sm: 'center' }}
        spacing={2}
        mb={3}
      >
        <Box>
          <Typography variant="h4" mb={0.5}>
            Financial &amp; Operations Dashboard
          </Typography>
          <Typography variant="body2" color="text.secondary">
            100% live database figures — gross sales, supplier purchase cost, road/import freight, and net profit.
          </Typography>
        </Box>
        <Stack direction="row" spacing={1.5}>
          <Button variant="outlined" component={RouterLink} to="/products">
            Inventory &amp; Costs
          </Button>
          <Button variant="outlined" component={RouterLink} to="/customers">
            Customer Logs
          </Button>
          <Button variant="contained" component={RouterLink} to="/orders">
            Orders ({data.totalOrders})
          </Button>
        </Stack>
      </Stack>

      {/* Primary Financial KPIs */}
      <Grid2 container spacing={2} mb={3}>
        <Grid2 size={{ xs: 12, sm: 6, md: 4, lg: 2 }}>
          <KpiCard
            title="Total Sales"
            value={`$${data.totalSales.toLocaleString('en-US', { minimumFractionDigits: 2 })}`}
            subtitle={`${data.totalUnitsSold} units across ${data.totalOrders} orders`}
            icon={<AttachMoneyIcon color="primary" />}
          />
        </Grid2>
        <Grid2 size={{ xs: 12, sm: 6, md: 4, lg: 2 }}>
          <KpiCard
            title="Supplier Buy Cost"
            value={`$${data.totalProcurementCost.toLocaleString('en-US', { minimumFractionDigits: 2 })}`}
            subtitle="Factory / wholesale price"
            icon={<Inventory2OutlinedIcon color="info" />}
          />
        </Grid2>
        <Grid2 size={{ xs: 12, sm: 6, md: 4, lg: 2 }}>
          <KpiCard
            title="Road & Import Fees"
            value={`$${data.totalLogisticsAndCustomsCost.toLocaleString('en-US', { minimumFractionDigits: 2 })}`}
            subtitle="Freight + customs duty"
            icon={<LocalShippingOutlinedIcon color="warning" />}
          />
        </Grid2>
        <Grid2 size={{ xs: 12, sm: 6, md: 4, lg: 2 }}>
          <KpiCard
            title="Net Profit"
            value={`$${data.netProfit.toLocaleString('en-US', { minimumFractionDigits: 2 })}`}
            subtitle={`${data.profitMarginPercent}% net margin`}
            icon={<SavingsOutlinedIcon color="success" />}
            highlightColor="success.main"
          />
        </Grid2>
        <Grid2 size={{ xs: 12, sm: 6, md: 4, lg: 2 }}>
          <KpiCard
            title="Collected Cash/Card"
            value={`$${data.totalRevenue.toLocaleString('en-US', { minimumFractionDigits: 2 })}`}
            subtitle={`Unpaid balance: $${data.unpaidBalance.toFixed(2)}`}
            icon={<AccountBalanceWalletOutlinedIcon color="secondary" />}
          />
        </Grid2>
        <Grid2 size={{ xs: 12, sm: 6, md: 4, lg: 2 }}>
          <KpiCard
            title="Warehouse Stock"
            value={`$${data.inventoryLandedCost.toLocaleString('en-US', { maximumFractionDigits: 0 })}`}
            subtitle={`Retail value: $${data.inventoryRetailValue.toLocaleString('en-US', { maximumFractionDigits: 0 })}`}
            icon={<ReceiptLongOutlinedIcon color="primary" />}
          />
        </Grid2>
      </Grid2>

      {/* 14-Day Revenue vs Profit Bar Chart + Order Status Breakdown */}
      <Grid2 container spacing={2.5} mb={3}>
        <Grid2 size={{ xs: 12, md: 8 }}>
          <Card sx={{ height: '100%' }}>
            <CardContent>
              <Stack direction="row" justifyContent="space-between" alignItems="center" mb={2}>
                <Typography variant="h6">14-Day Sales vs Net Profit</Typography>
                <Stack direction="row" spacing={2}>
                  <Stack direction="row" spacing={0.75} alignItems="center">
                    <Box sx={{ width: 12, height: 12, borderRadius: 0.5, bgcolor: 'primary.main' }} />
                    <Typography variant="caption">Sales</Typography>
                  </Stack>
                  <Stack direction="row" spacing={0.75} alignItems="center">
                    <Box sx={{ width: 12, height: 12, borderRadius: 0.5, bgcolor: 'success.main' }} />
                    <Typography variant="caption">Net Profit</Typography>
                  </Stack>
                </Stack>
              </Stack>

              {data.dailyRevenue.length === 0 ? (
                <Typography variant="body2" color="text.secondary" py={4}>
                  No orders in the last 14 days.
                </Typography>
              ) : (
                <SvgAreaTrendChart data={data.dailyRevenue} />
              )}
            </CardContent>
          </Card>
        </Grid2>

        <Grid2 size={{ xs: 12, md: 4 }}>
          <Card sx={{ height: '100%' }}>
            <CardContent>
              <Typography variant="h6" mb={2}>
                Revenue Breakdown Donut
              </Typography>
              <SvgDonutChart
                centerLabel="SALES"
                centerValue={`$${Math.round(data.totalSales).toLocaleString()}`}
                segments={[
                  { label: 'Net Profit', value: Math.max(0, data.netProfit), color: '#22c55e' },
                  { label: 'Supplier Buy Cost', value: data.totalProcurementCost, color: '#38bdf8' },
                  { label: 'Road & Customs', value: data.totalLogisticsAndCustomsCost, color: '#f59e0b' },
                ]}
              />

              <Divider sx={{ my: 2 }} />

              <Typography variant="subtitle2" fontWeight={700} mb={1}>
                Orders by Status &amp; Payment Split
              </Typography>
              <Stack direction="row" spacing={0.75} flexWrap="wrap" useFlexGap mb={1.25}>
                {(data.paymentMethods ?? []).map((pm) => (
                  <Chip
                    key={pm.method}
                    size="small"
                    color="primary"
                    variant="outlined"
                    label={`${pm.method.toUpperCase()}: $${pm.amount.toFixed(0)} (${pm.count})`}
                  />
                ))}
              </Stack>
              <Stack spacing={1}>
                {data.ordersByStatus.map((s) => {
                  const pct = data.totalOrders > 0 ? Math.round((s.count / data.totalOrders) * 100) : 0;
                  return (
                    <Box key={s.status}>
                      <Stack direction="row" justifyContent="space-between" mb={0.25}>
                        <Typography variant="caption" fontWeight={700}>
                          {s.status.toUpperCase()}
                        </Typography>
                        <Typography variant="caption" color="text.secondary">
                          {s.count} ({pct}%)
                        </Typography>
                      </Stack>
                      <LinearProgress variant="determinate" value={pct} sx={{ height: 6, borderRadius: 3 }} />
                    </Box>
                  );
                })}
              </Stack>
            </CardContent>
          </Card>
        </Grid2>
      </Grid2>

      {/* Department Revenue Visual Bars */}
      {(data.categoryRevenue ?? []).length > 0 && (
        <Card sx={{ mb: 3 }}>
          <CardContent>
            <Typography variant="h6" mb={2}>
              Revenue &amp; Net Profit by Department
            </Typography>
            <Grid2 container spacing={2}>
              {(data.categoryRevenue ?? []).map((cat) => (
                <Grid2 key={cat.category_name} size={{ xs: 12, sm: 6, md: 3 }}>
                  <Stack direction="row" justifyContent="space-between" mb={0.5}>
                    <Typography variant="body2" fontWeight={700} noWrap sx={{ maxWidth: '58%' }}>
                      {cat.category_name}
                    </Typography>
                    <Typography variant="caption" fontWeight={700}>
                      ${cat.revenue.toFixed(0)} (
                      <Box component="span" color="success.main">
                        +${cat.profit.toFixed(0)}
                      </Box>
                      )
                    </Typography>
                  </Stack>
                  <LinearProgress
                    variant="determinate"
                    value={Math.round((cat.revenue / maxCatRevenue) * 100)}
                    sx={{ height: 8, borderRadius: 4 }}
                  />
                  <Typography variant="caption" color="text.secondary">
                    {cat.units} units sold
                  </Typography>
                </Grid2>
              ))}
            </Grid2>
          </CardContent>
        </Card>
      )}

      {/* Top Buyers + Top Products (with Profit) + Low Stock Quick Restock */}
      <Grid2 container spacing={2.5}>
        <Grid2 size={{ xs: 12, lg: 4 }}>
          <Card sx={{ height: '100%' }}>
            <CardContent>
              <Stack direction="row" justifyContent="space-between" alignItems="center" mb={1.5}>
                <Stack direction="row" spacing={1} alignItems="center">
                  <PeopleOutlineIcon color="primary" fontSize="small" />
                  <Typography variant="h6">Top Customers</Typography>
                </Stack>
                <Button size="small" component={RouterLink} to="/customers">
                  Full Logs
                </Button>
              </Stack>
              <Table size="small">
                <TableHead>
                  <TableRow>
                    <TableCell>Buyer</TableCell>
                    <TableCell align="right">Qty</TableCell>
                    <TableCell align="right">Spent</TableCell>
                    <TableCell align="right">Last Buy</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {data.topCustomers.map((c) => (
                    <TableRow key={c.id} hover>
                      <TableCell>
                        <Link
                          component={RouterLink}
                          to={`/customers/${c.id}`}
                          underline="hover"
                          fontWeight={700}
                          color="primary.main"
                        >
                          {c.first_name} {c.last_name}
                        </Link>
                      </TableCell>
                      <TableCell align="right">{c.units_bought}</TableCell>
                      <TableCell align="right">${c.total_ordered.toFixed(2)}</TableCell>
                      <TableCell align="right">
                        <Typography variant="caption" color="text.secondary">
                          {c.last_order_date
                            ? new Date(c.last_order_date).toLocaleDateString()
                            : '—'}
                        </Typography>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </Grid2>

        <Grid2 size={{ xs: 12, lg: 4 }}>
          <Card sx={{ height: '100%' }}>
            <CardContent>
              <Typography variant="h6" mb={2}>
                Top Products by Revenue &amp; Profit
              </Typography>
              <Stack spacing={1.75}>
                {data.topProducts.map((p) => (
                  <Box key={p.id}>
                    <Stack direction="row" justifyContent="space-between" mb={0.5}>
                      <Typography variant="body2" fontWeight={600} noWrap sx={{ maxWidth: '52%' }}>
                        {p.name}
                      </Typography>
                      <Typography variant="caption" fontWeight={700}>
                        {p.total_sold} pcs • ${p.revenue.toFixed(0)} (
                        <Box component="span" color="success.main">
                          +${p.profit.toFixed(0)}
                        </Box>
                        )
                      </Typography>
                    </Stack>
                    <LinearProgress
                      variant="determinate"
                      value={Math.round((p.revenue / maxTopRevenue) * 100)}
                      sx={{ height: 6, borderRadius: 3 }}
                    />
                  </Box>
                ))}
              </Stack>
            </CardContent>
          </Card>
        </Grid2>

        <Grid2 size={{ xs: 12, lg: 4 }}>
          <Card sx={{ height: '100%' }}>
            <CardContent>
              <Stack direction="row" alignItems="center" spacing={1} mb={1.5}>
                <WarningAmberIcon color="warning" fontSize="small" />
                <Typography variant="h6">Low Stock (&lt; 5) — 1-Click Restock</Typography>
              </Stack>
              {data.lowStockProducts.length === 0 ? (
                <Typography variant="body2" color="text.secondary">
                  All products have healthy stock levels.
                </Typography>
              ) : (
                <Table size="small">
                  <TableBody>
                    {data.lowStockProducts.slice(0, 7).map((p) => (
                      <TableRow key={p.id}>
                        <TableCell sx={{ maxWidth: 155 }}>
                          <Typography variant="body2" noWrap>
                            {p.name}
                          </Typography>
                        </TableCell>
                        <TableCell align="right">
                          <Chip
                            size="small"
                            label={`${p.stock} left`}
                            color={p.stock === 0 ? 'error' : 'warning'}
                          />
                        </TableCell>
                        <TableCell align="right">
                          <Button
                            size="small"
                            variant="outlined"
                            startIcon={<AddIcon />}
                            onClick={() => handleQuickRestock(p.id, p.name, p.stock)}
                          >
                            10
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </Grid2>
      </Grid2>
    </Box>
  );
}

function KpiCard({
  title,
  value,
  subtitle,
  icon,
  highlightColor,
}: {
  title: string;
  value: string;
  subtitle?: string;
  icon: ReactNode;
  highlightColor?: string;
}) {
  return (
    <Card sx={{ height: '100%' }}>
      <CardContent>
        <Stack direction="row" justifyContent="space-between" alignItems="center" mb={0.75}>
          <Typography variant="caption" color="text.secondary" fontWeight={700}>
            {title}
          </Typography>
          {icon}
        </Stack>
        <Typography variant="h5" fontWeight={800} color={highlightColor ?? 'text.primary'}>
          {value}
        </Typography>
        {subtitle && (
          <Typography variant="caption" color="text.secondary" display="block" mt={0.5}>
            {subtitle}
          </Typography>
        )}
      </CardContent>
    </Card>
  );
}
