import CancelOutlinedIcon from '@mui/icons-material/CancelOutlined';
import LocalShippingOutlinedIcon from '@mui/icons-material/LocalShippingOutlined';
import SearchIcon from '@mui/icons-material/Search';
import ShoppingBagOutlinedIcon from '@mui/icons-material/ShoppingBagOutlined';
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  CircularProgress,
  Collapse,
  Divider,
  InputAdornment,
  Stack,
  Tab,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  Tabs,
  TextField,
  Typography,
} from '@mui/material';
import { useMemo, useState } from 'react';
import { Link as RouterLink } from 'react-router-dom';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { ShipmentTimeline } from '../components/ShipmentTimeline';
import {
  useCancelOrderMutation,
  useGetOrderByIdQuery,
  useGetOrdersQuery,
} from '../store/shopApi';
import { useAppDispatch } from '../store/store';
import { showSnackbar } from '../store/uiSlice';
import { OrderStatus, OrderSummary } from '../types/shop';

const statusColorMap: Record<OrderStatus, 'default' | 'info' | 'success' | 'warning' | 'error'> = {
  new: 'info',
  processing: 'warning',
  paid: 'success',
  shipped: 'info',
  completed: 'success',
  cancelled: 'error',
};

type TabFilter = 'all' | 'active' | 'completed' | 'cancelled';

export function MyOrdersPage() {
  const { data: orders = [], isLoading, isError } = useGetOrdersQuery({ mine: true });
  const [expandedId, setExpandedId] = useState<number | null>(null);
  const [tab, setTab] = useState<TabFilter>('all');
  const [query, setQuery] = useState('');

  const filtered = useMemo(() => {
    return orders.filter((o) => {
      if (tab === 'active' && ['completed', 'cancelled'].includes(o.status)) return false;
      if (tab === 'completed' && o.status !== 'completed') return false;
      if (tab === 'cancelled' && o.status !== 'cancelled') return false;

      if (query.trim()) {
        const q = query.toLowerCase();
        return (
          String(o.id).includes(q) ||
          (o.tracking_number ?? '').toLowerCase().includes(q) ||
          (o.shipping_address ?? '').toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [orders, tab, query]);

  return (
    <Box maxWidth={980} mx="auto">
      <Stack
        direction={{ xs: 'column', sm: 'row' }}
        justifyContent="space-between"
        alignItems={{ sm: 'center' }}
        spacing={2}
        mb={2.5}
      >
        <Box>
          <Typography variant="h4" mb={0.5}>
            My Orders &amp; Live Tracking
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Track courier checkpoints in real time by order number or tracking code.
          </Typography>
        </Box>

        <TextField
          size="small"
          placeholder="Track by Order # or NV-2026-..."
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          sx={{ minWidth: 260 }}
          slotProps={{
            input: {
              startAdornment: (
                <InputAdornment position="start">
                  <SearchIcon fontSize="small" color="primary" />
                </InputAdornment>
              ),
            },
          }}
        />
      </Stack>

      <Tabs
        value={tab}
        onChange={(_e, val: TabFilter) => setTab(val)}
        variant="scrollable"
        scrollButtons="auto"
        sx={{ mb: 2.5 }}
      >
        <Tab value="all" label={`All (${orders.length})`} />
        <Tab
          value="active"
          label={`In Progress / Transit (${orders.filter((o) => !['completed', 'cancelled'].includes(o.status)).length})`}
        />
        <Tab
          value="completed"
          label={`Delivered (${orders.filter((o) => o.status === 'completed').length})`}
        />
        <Tab
          value="cancelled"
          label={`Cancelled (${orders.filter((o) => o.status === 'cancelled').length})`}
        />
      </Tabs>

      {isLoading && (
        <Box display="flex" justifyContent="center" py={6}>
          <CircularProgress />
        </Box>
      )}

      {isError && <Alert severity="error">Could not load your orders.</Alert>}

      {!isLoading && !isError && orders.length === 0 && (
        <Card sx={{ p: 5, textAlign: 'center' }}>
          <ShoppingBagOutlinedIcon color="primary" sx={{ fontSize: 48, mb: 1.5 }} />
          <Typography variant="h6" gutterBottom>
            You haven&apos;t placed any orders yet
          </Typography>
          <Typography variant="body2" color="text.secondary" mb={2.5}>
            Explore our catalog and add items to your cart to place your first order.
          </Typography>
          <Button variant="contained" component={RouterLink} to="/catalog">
            Start Shopping
          </Button>
        </Card>
      )}

      {!isLoading && orders.length > 0 && filtered.length === 0 && (
        <Alert severity="info">No orders matched your tracking search or status tab.</Alert>
      )}

      <Stack spacing={2}>
        {filtered.map((order, idx) => (
          <CustomerOrderCard
            key={order.id}
            order={order}
            expanded={expandedId === order.id || (expandedId === null && idx === 0)}
            onToggle={() =>
              setExpandedId(
                expandedId === order.id || (expandedId === null && idx === 0) ? -1 : order.id,
              )
            }
          />
        ))}
      </Stack>
    </Box>
  );
}

function CustomerOrderCard({
  order,
  expanded,
  onToggle,
}: {
  order: OrderSummary;
  expanded: boolean;
  onToggle: () => void;
}) {
  const dispatch = useAppDispatch();
  const [cancelOrder, { isLoading: cancelling }] = useCancelOrderMutation();
  const [confirmOpen, setConfirmOpen] = useState(false);

  const { data: detail, isLoading } = useGetOrderByIdQuery(
    { id: order.id, mine: true },
    { skip: !expanded },
  );

  const isPaid = Number(order.paid_amount) >= Number(order.total_amount) && Number(order.total_amount) > 0;

  const handleCancel = async () => {
    setConfirmOpen(false);
    try {
      await cancelOrder(order.id).unwrap();
      dispatch(showSnackbar({ message: `Order #${order.id} has been cancelled.`, severity: 'info' }));
    } catch {
      dispatch(showSnackbar({ message: 'Unable to cancel this order.', severity: 'error' }));
    }
  };

  return (
    <>
      <Card>
        <CardContent>
          <Stack
            direction={{ xs: 'column', sm: 'row' }}
            justifyContent="space-between"
            alignItems={{ sm: 'center' }}
            spacing={1.5}
          >
            <Box>
              <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap" useFlexGap mb={0.5}>
                <Typography variant="subtitle1" fontWeight={800}>
                  Order #{order.id}
                </Typography>
                <Chip
                  size="small"
                  label={order.status.toUpperCase()}
                  color={statusColorMap[order.status] ?? 'default'}
                />
                {order.tracking_number && (
                  <Chip
                    size="small"
                    icon={<LocalShippingOutlinedIcon sx={{ fontSize: 14 }} />}
                    variant="outlined"
                    color="primary"
                    label={order.tracking_number}
                    sx={{ fontFamily: 'monospace', fontWeight: 700 }}
                  />
                )}
                <Chip
                  size="small"
                  variant="outlined"
                  color={isPaid ? 'success' : 'default'}
                  label={isPaid ? 'Paid' : 'Cash on Delivery'}
                />
              </Stack>

              <Typography variant="caption" color="text.secondary" display="block">
                Placed on {new Date(order.order_date).toLocaleString()} • {order.total_units ?? 1} item(s)
                {order.latest_tracking_title ? ` • Latest: ${order.latest_tracking_title}` : ''}
              </Typography>
            </Box>

            <Stack direction="row" spacing={1.5} alignItems="center">
              <Typography variant="h6" color="primary.main" fontWeight={800}>
                ${Number(order.total_amount).toFixed(2)}
              </Typography>
              <Button size="small" variant={expanded ? 'outlined' : 'contained'} onClick={onToggle}>
                {expanded ? 'Collapse' : 'Live Tracking'}
              </Button>
            </Stack>
          </Stack>

          <Collapse in={expanded}>
            <Divider sx={{ my: 2 }} />

            {isLoading || !detail ? (
              <Box display="flex" justifyContent="center" py={3}>
                <CircularProgress size={26} />
              </Box>
            ) : (
              <Stack spacing={2.5}>
                <ShipmentTimeline
                  status={detail.status}
                  trackingNumber={detail.tracking_number}
                  carrier={detail.carrier}
                  shippingAddress={detail.shipping_address}
                  estimatedDelivery={detail.estimated_delivery}
                  events={detail.tracking_events ?? []}
                />

                <Box>
                  <Typography variant="subtitle2" fontWeight={700} mb={1}>
                    Items in Shipment
                  </Typography>
                  <Table size="small">
                    <TableHead>
                      <TableRow>
                        <TableCell>Item</TableCell>
                        <TableCell align="right">Qty</TableCell>
                        <TableCell align="right">Price</TableCell>
                        <TableCell align="right">Subtotal</TableCell>
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {detail.items.map((item) => (
                        <TableRow key={item.id}>
                          <TableCell>
                            <Typography
                              variant="body2"
                              fontWeight={600}
                              component={RouterLink}
                              to={`/products/${item.product_id}`}
                              sx={{ color: 'text.primary', textDecoration: 'none' }}
                            >
                              {item.product_name ?? `Product #${item.product_id}`}
                            </Typography>
                          </TableCell>
                          <TableCell align="right">{item.quantity}</TableCell>
                          <TableCell align="right">${Number(item.unit_price).toFixed(2)}</TableCell>
                          <TableCell align="right" sx={{ fontWeight: 700 }}>
                            ${(item.quantity * Number(item.unit_price)).toFixed(2)}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </Box>

                {(order.status === 'new' || order.status === 'processing') && (
                  <Box display="flex" justifyContent="flex-end">
                    <Button
                      size="small"
                      color="error"
                      variant="outlined"
                      startIcon={<CancelOutlinedIcon />}
                      disabled={cancelling}
                      onClick={() => setConfirmOpen(true)}
                    >
                      Cancel Order
                    </Button>
                  </Box>
                )}
              </Stack>
            )}
          </Collapse>
        </CardContent>
      </Card>

      <ConfirmDialog
        open={confirmOpen}
        title={`Cancel Order #${order.id}?`}
        description="Are you sure you want to cancel this order?"
        confirmLabel="Yes, Cancel Order"
        onConfirm={handleCancel}
        onCancel={() => setConfirmOpen(false)}
      />
    </>
  );
}
