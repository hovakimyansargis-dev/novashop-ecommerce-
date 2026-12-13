import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import LocalShippingOutlinedIcon from '@mui/icons-material/LocalShippingOutlined';
import ShoppingCartOutlinedIcon from '@mui/icons-material/ShoppingCartOutlined';
import StarRoundedIcon from '@mui/icons-material/StarRounded';
import WorkspacePremiumOutlinedIcon from '@mui/icons-material/WorkspacePremiumOutlined';
import {
  Alert,
  Avatar,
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
  MenuItem,
  Rating,
  Select,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Typography,
} from '@mui/material';
import { Link as RouterLink, useNavigate, useParams } from 'react-router-dom';
import { ShipmentTimeline } from '../components/ShipmentTimeline';
import {
  useGetCustomerProfile360Query,
  useUpdateCustomerRoleMutation,
} from '../store/shopApi';
import { useAppDispatch, useAppSelector } from '../store/store';
import { showSnackbar } from '../store/uiSlice';
import { UserRole } from '../types/shop';

export function CustomerProfilePage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const dispatch = useAppDispatch();
  const currentUser = useAppSelector((s) => s.auth.user);

  const customerId = Number(id);
  const { data, isLoading, isError } = useGetCustomerProfile360Query(customerId, {
    skip: !Number.isInteger(customerId) || customerId <= 0,
  });
  const [updateRole] = useUpdateCustomerRoleMutation();

  if (isLoading) {
    return (
      <Box display="flex" justifyContent="center" py={8}>
        <CircularProgress />
      </Box>
    );
  }

  if (isError || !data) {
    return (
      <Box>
        <Button startIcon={<ArrowBackIcon />} onClick={() => navigate('/customers')} sx={{ mb: 2 }}>
          Back to Customers
        </Button>
        <Alert severity="error">Customer profile not found.</Alert>
      </Box>
    );
  }

  const { customer, summary, favoriteProducts, categoryAffinity, activeCart, ordersWithTracking, purchases, reviews } =
    data;

  const activeShipments = ordersWithTracking.filter(
    (o) => !['completed', 'cancelled'].includes(o.status),
  );
  const maxFavQty = Math.max(1, ...favoriteProducts.map((f) => f.total_qty));

  return (
    <Box>
      <Button startIcon={<ArrowBackIcon />} onClick={() => navigate('/customers')} sx={{ mb: 2 }}>
        Back to All Customers
      </Button>

      {/* Customer 360 Header Card */}
      <Card sx={{ p: 3, mb: 3 }}>
        <Stack
          direction={{ xs: 'column', md: 'row' }}
          justifyContent="space-between"
          alignItems={{ md: 'center' }}
          spacing={2}
        >
          <Stack direction="row" spacing={2} alignItems="center">
            <Avatar
              sx={{
                width: 58,
                height: 58,
                bgcolor: 'primary.main',
                color: 'primary.contrastText',
                fontSize: '1.35rem',
                fontWeight: 800,
              }}
            >
              {customer.first_name[0]?.toUpperCase()}
            </Avatar>
            <Box>
              <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap" useFlexGap>
                <Typography variant="h4">
                  {customer.first_name} {customer.last_name}
                </Typography>
                <Chip size="small" label={`ID #${customer.id}`} variant="outlined" />
                {summary.totalOrdered >= 500 && (
                  <Chip
                    size="small"
                    icon={<WorkspacePremiumOutlinedIcon sx={{ fontSize: 15 }} />}
                    label="VIP Buyer"
                    color="warning"
                  />
                )}
              </Stack>
              <Typography variant="body2" color="text.secondary" mt={0.5}>
                {customer.email ?? 'No email'} • {customer.phone ?? 'No phone'} • Joined{' '}
                {new Date(customer.created_at).toLocaleDateString()}
              </Typography>
            </Box>
          </Stack>

          <Stack direction="row" spacing={1.5} alignItems="center">
            <Select
              size="small"
              value={customer.role}
              disabled={customer.id === currentUser?.id}
              onChange={async (e) => {
                const role = e.target.value as UserRole;
                await updateRole({ id: customer.id, role }).unwrap();
                dispatch(showSnackbar({ message: `Updated role to ${role.toUpperCase()}` }));
              }}
            >
              <MenuItem value="customer">Role: CUSTOMER</MenuItem>
              <MenuItem value="admin">Role: ADMIN</MenuItem>
            </Select>
          </Stack>
        </Stack>

        <Divider sx={{ my: 2.5 }} />

        {/* 6 Customer Lifetime KPIs */}
        <Grid2 container spacing={2}>
          {[
            { label: 'Orders Placed', value: String(summary.ordersCount) },
            { label: 'Items Bought', value: `${summary.totalUnits} pcs` },
            { label: 'Total Ordered', value: `$${summary.totalOrdered.toFixed(2)}` },
            { label: 'Net Profit Generated', value: `+$${summary.totalProfit.toFixed(2)}`, color: 'success.main' },
            { label: 'Avg Order Value', value: `$${summary.avgOrderValue.toFixed(2)}` },
            {
              label: 'Currently in Cart',
              value: `${summary.activeCartUnits} pcs ($${summary.activeCartValue.toFixed(0)})`,
              color: summary.activeCartUnits > 0 ? 'secondary.main' : undefined,
            },
          ].map((kpi) => (
            <Grid2 key={kpi.label} size={{ xs: 6, sm: 4, md: 2 }}>
              <Typography variant="caption" color="text.secondary" fontWeight={700}>
                {kpi.label.toUpperCase()}
              </Typography>
              <Typography variant="h6" fontWeight={800} color={kpi.color ?? 'text.primary'}>
                {kpi.value}
              </Typography>
            </Grid2>
          ))}
        </Grid2>
      </Card>

      {/* Row 1: Currently Buying (Live Cart) + Currently Tracking (Active Shipments) */}
      <Grid2 container spacing={2.5} mb={3}>
        <Grid2 size={{ xs: 12, md: 5 }}>
          <Card sx={{ height: '100%' }}>
            <CardContent>
              <Stack direction="row" spacing={1} alignItems="center" mb={1.5}>
                <ShoppingCartOutlinedIcon color="secondary" fontSize="small" />
                <Typography variant="h6">
                  Currently Buying — Live Cart ({activeCart.length})
                </Typography>
              </Stack>
              {activeCart.length === 0 ? (
                <Typography variant="body2" color="text.secondary">
                  This customer&apos;s shopping cart is currently empty.
                </Typography>
              ) : (
                <Stack spacing={1.5}>
                  {activeCart.map((item) => (
                    <Stack
                      key={item.product_id}
                      direction="row"
                      spacing={1.5}
                      alignItems="center"
                      sx={{ pb: 1, borderBottom: '1px solid', borderColor: 'divider' }}
                    >
                      <Avatar
                        variant="rounded"
                        src={item.product_image ?? undefined}
                        sx={{ width: 42, height: 42 }}
                      />
                      <Box flexGrow={1} minWidth={0}>
                        <Link
                          component={RouterLink}
                          to={`/products/${item.product_id}`}
                          underline="hover"
                          color="text.primary"
                          fontWeight={700}
                          noWrap
                          display="block"
                        >
                          {item.product_name}
                        </Link>
                        <Typography variant="caption" color="text.secondary">
                          Updated {new Date(item.updated_at).toLocaleString()}
                        </Typography>
                      </Box>
                      <Chip
                        size="small"
                        color="secondary"
                        label={`${item.quantity} × $${item.price.toFixed(2)}`}
                      />
                    </Stack>
                  ))}
                </Stack>
              )}
            </CardContent>
          </Card>
        </Grid2>

        <Grid2 size={{ xs: 12, md: 7 }}>
          <Card sx={{ height: '100%' }}>
            <CardContent>
              <Stack direction="row" spacing={1} alignItems="center" mb={1.5}>
                <LocalShippingOutlinedIcon color="primary" fontSize="small" />
                <Typography variant="h6">
                  Active Shipments Being Tracked ({activeShipments.length})
                </Typography>
              </Stack>
              {activeShipments.length === 0 ? (
                <Typography variant="body2" color="text.secondary">
                  No orders currently in transit (all previous orders are delivered or cancelled).
                </Typography>
              ) : (
                <Stack spacing={2}>
                  {activeShipments.map((ord) => (
                    <Box key={ord.id}>
                      <Stack direction="row" justifyContent="space-between" mb={0.75}>
                        <Typography variant="subtitle2" fontWeight={800}>
                          Order #{ord.id} • {ord.total_units} pcs • ${ord.total_amount.toFixed(2)}
                        </Typography>
                        <Chip size="small" color="primary" label={ord.status.toUpperCase()} />
                      </Stack>
                      <ShipmentTimeline
                        status={ord.status}
                        trackingNumber={ord.tracking_number}
                        carrier={ord.carrier}
                        shippingAddress={ord.shipping_address}
                        estimatedDelivery={ord.estimated_delivery}
                        events={ord.events.slice(-2)}
                      />
                    </Box>
                  ))}
                </Stack>
              )}
            </CardContent>
          </Card>
        </Grid2>
      </Grid2>

      {/* Row 2: What They Bought Most (Favorite Products) + Department Affinity */}
      <Grid2 container spacing={2.5} mb={3}>
        <Grid2 size={{ xs: 12, md: 7 }}>
          <Card sx={{ height: '100%' }}>
            <CardContent>
              <Typography variant="h6" mb={2}>
                What They Bought Most (Top Products)
              </Typography>
              {favoriteProducts.length === 0 ? (
                <Typography variant="body2" color="text.secondary">
                  No completed purchases yet.
                </Typography>
              ) : (
                <Stack spacing={1.75}>
                  {favoriteProducts.slice(0, 8).map((fp) => (
                    <Box key={fp.product_id}>
                      <Stack direction="row" justifyContent="space-between" alignItems="center" mb={0.5}>
                        <Stack direction="row" spacing={1.25} alignItems="center" sx={{ maxWidth: '62%' }}>
                          <Avatar
                            variant="rounded"
                            src={fp.product_image ?? undefined}
                            sx={{ width: 32, height: 32 }}
                          />
                          <Box minWidth={0}>
                            <Typography variant="body2" fontWeight={700} noWrap>
                              {fp.product_name}
                            </Typography>
                            <Typography variant="caption" color="text.secondary">
                              {fp.category_name} • Ordered {fp.times_ordered}×
                            </Typography>
                          </Box>
                        </Stack>
                        <Typography variant="caption" fontWeight={800}>
                          {fp.total_qty} pcs • ${fp.total_spent.toFixed(2)} (
                          <Box component="span" color="success.main">
                            +${fp.total_profit.toFixed(2)}
                          </Box>
                          )
                        </Typography>
                      </Stack>
                      <LinearProgress
                        variant="determinate"
                        value={Math.round((fp.total_qty / maxFavQty) * 100)}
                        sx={{ height: 6, borderRadius: 3 }}
                      />
                    </Box>
                  ))}
                </Stack>
              )}
            </CardContent>
          </Card>
        </Grid2>

        <Grid2 size={{ xs: 12, md: 5 }}>
          <Card sx={{ height: '100%' }}>
            <CardContent>
              <Typography variant="h6" mb={2}>
                Department Spend Share (%)
              </Typography>
              {categoryAffinity.length === 0 ? (
                <Typography variant="body2" color="text.secondary">
                  No department spend history yet.
                </Typography>
              ) : (
                <Stack spacing={1.5}>
                  {categoryAffinity.map((cat) => (
                    <Box key={cat.category_name}>
                      <Stack direction="row" justifyContent="space-between" mb={0.4}>
                        <Typography variant="body2" fontWeight={600}>
                          {cat.category_name}
                        </Typography>
                        <Typography variant="caption" fontWeight={700}>
                          {cat.share_percent}% (${cat.spent.toFixed(2)} • {cat.units} pcs)
                        </Typography>
                      </Stack>
                      <LinearProgress
                        variant="determinate"
                        color="secondary"
                        value={cat.share_percent}
                        sx={{ height: 7, borderRadius: 3.5 }}
                      />
                    </Box>
                  ))}
                </Stack>
              )}

              {reviews.length > 0 && (
                <>
                  <Divider sx={{ my: 2 }} />
                  <Stack direction="row" spacing={0.75} alignItems="center" mb={1}>
                    <StarRoundedIcon sx={{ color: '#f59e0b', fontSize: 20 }} />
                    <Typography variant="subtitle1" fontWeight={700}>
                      Reviews Left ({reviews.length})
                    </Typography>
                  </Stack>
                  <Stack spacing={1.25}>
                    {reviews.slice(0, 4).map((rev) => (
                      <Box key={rev.id}>
                        <Stack direction="row" justifyContent="space-between" alignItems="center">
                          <Typography variant="caption" fontWeight={700}>
                            {rev.product_name}
                          </Typography>
                          <Rating value={rev.rating} size="small" readOnly />
                        </Stack>
                        {rev.comment && (
                          <Typography variant="caption" color="text.secondary" display="block">
                            &ldquo;{rev.comment}&rdquo;
                          </Typography>
                        )}
                      </Box>
                    ))}
                  </Stack>
                </>
              )}
            </CardContent>
          </Card>
        </Grid2>
      </Grid2>

      {/* Row 3: Complete Chronological Item-by-Item Purchase Log */}
      <Card>
        <CardContent>
          <Typography variant="h6" mb={1.5}>
            Complete Chronological Purchase Log ({purchases.length} line items)
          </Typography>
          {purchases.length === 0 ? (
            <Alert severity="info">No historical purchases recorded for this customer.</Alert>
          ) : (
            <TableContainer>
              <Table size="small">
                <TableHead>
                  <TableRow>
                    <TableCell>When Bought</TableCell>
                    <TableCell>Order</TableCell>
                    <TableCell>Product</TableCell>
                    <TableCell align="right">How Many</TableCell>
                    <TableCell align="right">Unit Price</TableCell>
                    <TableCell align="right">Total</TableCell>
                    <TableCell align="right">Net Profit</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {purchases.map((row, idx) => (
                    <TableRow key={`${row.order_id}-${row.product_id}-${idx}`} hover>
                      <TableCell sx={{ whiteSpace: 'nowrap' }}>
                        {new Date(row.order_date).toLocaleString()}
                      </TableCell>
                      <TableCell>
                        <Stack direction="row" spacing={0.75} alignItems="center">
                          <Typography variant="body2" fontWeight={700}>
                            #{row.order_id}
                          </Typography>
                          <Chip size="small" label={row.status.toUpperCase()} variant="outlined" />
                        </Stack>
                      </TableCell>
                      <TableCell sx={{ fontWeight: 600 }}>{row.product_name}</TableCell>
                      <TableCell align="right">{row.quantity} pcs</TableCell>
                      <TableCell align="right">${row.unit_price.toFixed(2)}</TableCell>
                      <TableCell align="right" sx={{ fontWeight: 700 }}>
                        ${row.line_total.toFixed(2)}
                      </TableCell>
                      <TableCell
                        align="right"
                        sx={{
                          fontWeight: 700,
                          color: row.line_profit >= 0 ? 'success.main' : 'error.main',
                        }}
                      >
                        {row.status === 'cancelled'
                          ? 'Cancelled'
                          : `+${row.line_profit.toFixed(2)}`}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>
          )}
        </CardContent>
      </Card>
    </Box>
  );
}
