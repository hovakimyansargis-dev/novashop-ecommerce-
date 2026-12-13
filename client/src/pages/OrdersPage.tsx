import ArrowForwardIcon from '@mui/icons-material/ArrowForward';
import CancelOutlinedIcon from '@mui/icons-material/CancelOutlined';
import FileDownloadOutlinedIcon from '@mui/icons-material/FileDownloadOutlined';
import LocalShippingOutlinedIcon from '@mui/icons-material/LocalShippingOutlined';
import PaymentIcon from '@mui/icons-material/Payment';
import SearchIcon from '@mui/icons-material/Search';
import VisibilityOutlinedIcon from '@mui/icons-material/VisibilityOutlined';
import {
  Alert,
  Box,
  Button,
  ButtonBase,
  Card,
  Chip,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  FormControl,
  Grid2,
  IconButton,
  InputAdornment,
  InputLabel,
  Link,
  MenuItem,
  Select,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TextField,
  Typography,
} from '@mui/material';
import { useMemo, useState } from 'react';
import { Link as RouterLink } from 'react-router-dom';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { ShipmentTimeline } from '../components/ShipmentTimeline';
import {
  useAddOrderTrackingUpdateMutation,
  useCancelOrderMutation,
  useCreatePaymentMutation,
  useGetOrderByIdQuery,
  useGetOrdersQuery,
} from '../store/shopApi';
import { useAppDispatch } from '../store/store';
import { showSnackbar } from '../store/uiSlice';
import { OrderStatus, PaymentMethod } from '../types/shop';
import { downloadCsv } from '../utils/exportCsv';

const statusColorMap: Record<OrderStatus, 'default' | 'info' | 'success' | 'warning' | 'error'> = {
  new: 'info',
  processing: 'warning',
  paid: 'success',
  shipped: 'info',
  completed: 'success',
  cancelled: 'error',
};

const NEXT_STAGE: Partial<Record<OrderStatus, { status: OrderStatus; title: string; location: string }>> = {
  new: {
    status: 'processing',
    title: 'Packed & Verified at Central Warehouse',
    location: 'Yerevan Fulfillment Center',
  },
  processing: {
    status: 'paid',
    title: 'Payment Verified & Dispatched to Courier Hub',
    location: 'Yerevan Sorting Hub',
  },
  paid: {
    status: 'shipped',
    title: 'In Transit — Out for Delivery with Courier',
    location: 'Regional Distribution Hub',
  },
  shipped: {
    status: 'completed',
    title: 'Delivered & Signed by Recipient',
    location: 'Customer Address',
  },
};

export function OrdersPage() {
  const { data: orders = [], isLoading, isError } = useGetOrdersQuery();

  const [selectedOrderId, setSelectedOrderId] = useState<number | null>(null);
  const [statusFilter, setStatusFilter] = useState<OrderStatus | 'all'>('all');
  const [payFilter, setPayFilter] = useState<'all' | 'paid' | 'unpaid'>('all');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [search, setSearch] = useState('');

  const pipelineCounts = useMemo(() => {
    const counts = { new: 0, processing: 0, paid: 0, shipped: 0, completed: 0, cancelled: 0 };
    for (const o of orders) {
      counts[o.status] = (counts[o.status] ?? 0) + 1;
    }
    return counts;
  }, [orders]);

  const filteredOrders = useMemo(() => {
    return orders.filter((o) => {
      if (statusFilter !== 'all' && o.status !== statusFilter) return false;
      const isPaid = Number(o.paid_amount) >= Number(o.total_amount) && Number(o.total_amount) > 0;
      if (payFilter === 'paid' && !isPaid) return false;
      if (payFilter === 'unpaid' && (isPaid || o.status === 'cancelled')) return false;

      if (fromDate && new Date(o.order_date) < new Date(fromDate)) return false;
      if (toDate && new Date(o.order_date) > new Date(toDate + 'T23:59:59')) return false;

      if (search.trim()) {
        const q = search.toLowerCase();
        return (
          String(o.id).includes(q) ||
          (o.tracking_number ?? '').toLowerCase().includes(q) ||
          `${o.first_name} ${o.last_name}`.toLowerCase().includes(q) ||
          (o.email ?? '').toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [orders, statusFilter, payFilter, fromDate, toDate, search]);

  return (
    <Box>
      <Stack
        direction={{ xs: 'column', sm: 'row' }}
        justifyContent="space-between"
        alignItems={{ sm: 'center' }}
        spacing={2}
        mb={2.5}
      >
        <Box>
          <Typography variant="h4" mb={0.5}>
            Fulfillment, Tracking &amp; Payments ({filteredOrders.length})
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Manage live courier checkpoints, click any buyer to open Customer 360°, and track net profit.
          </Typography>
        </Box>
        {filteredOrders.length > 0 && (
          <Button
            variant="outlined"
            startIcon={<FileDownloadOutlinedIcon />}
            onClick={() =>
              downloadCsv(
                'orders_tracking_financials.csv',
                [
                  'Order ID',
                  'Tracking Code',
                  'Carrier',
                  'Customer',
                  'Date',
                  'Status',
                  'Units',
                  'Total ($)',
                  'Landed Cost ($)',
                  'Net Profit ($)',
                  'Paid ($)',
                ],
                filteredOrders.map((o) => [
                  o.id,
                  o.tracking_number ?? '',
                  o.carrier ?? '',
                  `${o.first_name} ${o.last_name}`,
                  o.order_date,
                  o.status,
                  o.total_units ?? 0,
                  Number(o.total_amount).toFixed(2),
                  Number(o.total_cost ?? 0).toFixed(2),
                  Number(o.net_profit ?? 0).toFixed(2),
                  Number(o.paid_amount).toFixed(2),
                ]),
              )
            }
          >
            Export CSV
          </Button>
        )}
      </Stack>

      {/* Visual Fulfillment Pipeline Cards (Clickable Filters) */}
      <Grid2 container spacing={1.5} mb={2.5}>
        {(
          [
            { key: 'all', label: 'All Orders', count: orders.length },
            { key: 'new', label: 'New', count: pipelineCounts.new },
            { key: 'processing', label: 'Packed', count: pipelineCounts.processing },
            { key: 'paid', label: 'Ready / Paid', count: pipelineCounts.paid },
            { key: 'shipped', label: 'In Transit', count: pipelineCounts.shipped },
            { key: 'completed', label: 'Delivered', count: pipelineCounts.completed },
          ] as const
        ).map((stage) => {
          const active = statusFilter === stage.key;
          return (
            <Grid2 key={stage.key} size={{ xs: 6, sm: 4, md: 2 }}>
              <ButtonBase
                onClick={() => setStatusFilter(stage.key)}
                sx={{ width: '100%', textAlign: 'left', borderRadius: 3 }}
              >
                <Card
                  sx={{
                    width: '100%',
                    p: 1.75,
                    borderColor: active ? 'primary.main' : 'divider',
                    borderWidth: active ? 2 : 1,
                  }}
                >
                  <Typography variant="caption" color="text.secondary" fontWeight={700}>
                    {stage.label.toUpperCase()}
                  </Typography>
                  <Typography variant="h5" fontWeight={800} color={active ? 'primary.main' : 'text.primary'}>
                    {stage.count}
                  </Typography>
                </Card>
              </ButtonBase>
            </Grid2>
          );
        })}
      </Grid2>

      <Card sx={{ p: 2, mb: 2.5 }}>
        <Stack direction={{ xs: 'column', md: 'row' }} spacing={1.5}>
          <TextField
            size="small"
            placeholder="Search Order #, Tracking NV-2026-..., or Customer..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            sx={{ flexGrow: 1 }}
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

          <TextField
            size="small"
            type="date"
            label="From Date"
            value={fromDate}
            onChange={(e) => setFromDate(e.target.value)}
            slotProps={{ inputLabel: { shrink: true } }}
          />
          <TextField
            size="small"
            type="date"
            label="To Date"
            value={toDate}
            onChange={(e) => setToDate(e.target.value)}
            slotProps={{ inputLabel: { shrink: true } }}
          />

          <FormControl size="small" sx={{ minWidth: 165 }}>
            <InputLabel>Payment</InputLabel>
            <Select
              label="Payment"
              value={payFilter}
              onChange={(e) => setPayFilter(e.target.value as typeof payFilter)}
            >
              <MenuItem value="all">All Payments</MenuItem>
              <MenuItem value="paid">Paid in Full</MenuItem>
              <MenuItem value="unpaid">Balance Due</MenuItem>
            </Select>
          </FormControl>
        </Stack>
      </Card>

      {isLoading && (
        <Box display="flex" justifyContent="center" py={6}>
          <CircularProgress />
        </Box>
      )}

      {isError && <Alert severity="error">Failed to load orders.</Alert>}

      {!isLoading && !isError && (
        <Card>
          <TableContainer>
            <Table size="small">
              <TableHead>
                <TableRow>
                  <TableCell>Order &amp; Tracking</TableCell>
                  <TableCell>Customer</TableCell>
                  <TableCell>When Bought</TableCell>
                  <TableCell>Shipment Stage</TableCell>
                  <TableCell align="right">Items</TableCell>
                  <TableCell align="right">Total</TableCell>
                  <TableCell align="right">Net Profit</TableCell>
                  <TableCell align="right">Paid</TableCell>
                  <TableCell align="right">Manage</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {filteredOrders.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={9} align="center" sx={{ py: 4, color: 'text.secondary' }}>
                      No matching orders found.
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredOrders.map((order) => (
                    <TableRow key={order.id} hover>
                      <TableCell>
                        <Typography variant="body2" fontWeight={800}>
                          #{order.id}
                        </Typography>
                        {order.tracking_number && (
                          <Typography variant="caption" color="primary.main" sx={{ fontFamily: 'monospace' }}>
                            {order.tracking_number}
                          </Typography>
                        )}
                      </TableCell>
                      <TableCell>
                        <Link
                          component={RouterLink}
                          to={`/customers/${order.customer_id}`}
                          underline="hover"
                          fontWeight={700}
                          color="text.primary"
                        >
                          {order.first_name} {order.last_name}
                        </Link>
                      </TableCell>
                      <TableCell sx={{ whiteSpace: 'nowrap' }}>
                        {new Date(order.order_date).toLocaleString()}
                      </TableCell>
                      <TableCell>
                        <Chip
                          size="small"
                          label={order.status.toUpperCase()}
                          color={statusColorMap[order.status] ?? 'default'}
                        />
                        {order.latest_tracking_location && (
                          <Typography variant="caption" color="text.secondary" display="block">
                            {order.latest_tracking_location}
                          </Typography>
                        )}
                      </TableCell>
                      <TableCell align="right">{order.total_units ?? 0} pcs</TableCell>
                      <TableCell align="right" sx={{ fontWeight: 700 }}>
                        ${Number(order.total_amount).toFixed(2)}
                      </TableCell>
                      <TableCell
                        align="right"
                        sx={{
                          fontWeight: 700,
                          color:
                            order.status === 'cancelled'
                              ? 'text.secondary'
                              : Number(order.net_profit ?? 0) >= 0
                                ? 'success.main'
                                : 'error.main',
                        }}
                      >
                        {order.status === 'cancelled'
                          ? '—'
                          : `+$${Number(order.net_profit ?? 0).toFixed(2)}`}
                      </TableCell>
                      <TableCell align="right">${Number(order.paid_amount).toFixed(2)}</TableCell>
                      <TableCell align="right">
                        <IconButton
                          size="small"
                          color="primary"
                          onClick={() => setSelectedOrderId(order.id)}
                        >
                          <VisibilityOutlinedIcon fontSize="small" />
                        </IconButton>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </TableContainer>
        </Card>
      )}

      {selectedOrderId !== null && (
        <OrderDetailsDialog
          orderId={selectedOrderId}
          onClose={() => setSelectedOrderId(null)}
        />
      )}
    </Box>
  );
}

function OrderDetailsDialog({ orderId, onClose }: { orderId: number; onClose: () => void }) {
  const dispatch = useAppDispatch();

  const { data: order, isLoading } = useGetOrderByIdQuery(orderId);
  const [addTracking, { isLoading: postingTracking }] = useAddOrderTrackingUpdateMutation();
  const [cancelOrder, { isLoading: cancelling }] = useCancelOrderMutation();
  const [createPayment, { isLoading: paying }] = useCreatePaymentMutation();

  const [nextStatus, setNextStatus] = useState<OrderStatus | ''>('');
  const [carrier, setCarrier] = useState('');
  const [cpTitle, setCpTitle] = useState('');
  const [cpLocation, setCpLocation] = useState('');
  const [cpNote, setCpNote] = useState('');

  const [amount, setAmount] = useState('');
  const [method, setMethod] = useState<PaymentMethod>('card');
  const [payError, setPayError] = useState<string | null>(null);
  const [confirmCancelOpen, setConfirmCancelOpen] = useState(false);

  const handleQuickAdvance = async () => {
    if (!order) return;
    const step = NEXT_STAGE[order.status];
    if (!step) return;
    await addTracking({
      id: orderId,
      data: {
        status: step.status,
        title: step.title,
        location: step.location,
      },
    }).unwrap();
    dispatch(showSnackbar({ message: `Order #${orderId} advanced to ${step.status.toUpperCase()}` }));
  };

  const handlePostCheckpoint = async () => {
    if (!cpTitle.trim()) return;
    await addTracking({
      id: orderId,
      data: {
        status: nextStatus || undefined,
        carrier: carrier.trim() || undefined,
        title: cpTitle.trim(),
        location: cpLocation.trim() || null,
        note: cpNote.trim() || null,
      },
    }).unwrap();
    setCpTitle('');
    setCpLocation('');
    setCpNote('');
    setNextStatus('');
    dispatch(showSnackbar({ message: 'Live tracking checkpoint posted!' }));
  };

  const handlePay = async () => {
    const parsed = Number(amount);
    if (!parsed || parsed <= 0) {
      setPayError('Enter a valid payment amount.');
      return;
    }
    setPayError(null);
    try {
      await createPayment({ order_id: orderId, amount: parsed, method }).unwrap();
      setAmount('');
      dispatch(showSnackbar({ message: 'Payment recorded successfully!' }));
    } catch (err) {
      const apiErr = err as { data?: { error?: string } };
      setPayError(apiErr?.data?.error ?? 'Failed to record payment.');
    }
  };

  const handleCancelOrder = async () => {
    setConfirmCancelOpen(false);
    try {
      await cancelOrder(orderId).unwrap();
      dispatch(
        showSnackbar({
          message: `Order #${orderId} cancelled and product stock restored.`,
          severity: 'info',
        }),
      );
    } catch (err) {
      const apiErr = err as { data?: { error?: string } };
      dispatch(
        showSnackbar({
          message: apiErr?.data?.error ?? 'Failed to cancel order.',
          severity: 'error',
        }),
      );
    }
  };

  const suggestedNext = order ? NEXT_STAGE[order.status] : undefined;

  return (
    <>
      <Dialog open onClose={onClose} maxWidth="md" fullWidth>
        <DialogTitle sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 1 }}>
          <span>
            Order #{orderId} — {order ? new Date(order.order_date).toLocaleString() : ''}
          </span>
          {order && suggestedNext && (
            <Button
              size="small"
              variant="contained"
              endIcon={<ArrowForwardIcon />}
              disabled={postingTracking}
              onClick={handleQuickAdvance}
            >
              Advance to {suggestedNext.status.toUpperCase()}
            </Button>
          )}
        </DialogTitle>
        <DialogContent dividers>
          {isLoading || !order ? (
            <Box display="flex" justifyContent="center" py={4}>
              <CircularProgress />
            </Box>
          ) : (
            <Stack spacing={3}>
              <Stack
                direction={{ xs: 'column', sm: 'row' }}
                justifyContent="space-between"
                alignItems={{ sm: 'center' }}
                spacing={2}
              >
                <Box>
                  <Typography variant="subtitle2" color="text.secondary">
                    Customer Profile
                  </Typography>
                  <Link
                    component={RouterLink}
                    to={`/customers/${order.customer_id}`}
                    onClick={onClose}
                    underline="hover"
                    variant="body1"
                    fontWeight={800}
                    color="primary.main"
                  >
                    {order.customer?.first_name} {order.customer?.last_name} ({order.customer?.email}) → Open 360°
                  </Link>
                </Box>

                {order.status !== 'cancelled' && order.status !== 'completed' && (
                  <Button
                    size="small"
                    color="error"
                    variant="outlined"
                    startIcon={<CancelOutlinedIcon />}
                    disabled={cancelling}
                    onClick={() => setConfirmCancelOpen(true)}
                  >
                    Cancel &amp; Restore Stock
                  </Button>
                )}
              </Stack>

              {/* Live Visual Shipment Timeline */}
              <ShipmentTimeline
                status={order.status}
                trackingNumber={order.tracking_number}
                carrier={order.carrier}
                shippingAddress={order.shipping_address}
                estimatedDelivery={order.estimated_delivery}
                events={order.tracking_events ?? []}
              />

              {/* Admin Post Custom Tracking Checkpoint */}
              {order.status !== 'cancelled' && (
                <Card sx={{ p: 2 }}>
                  <Stack direction="row" spacing={1} alignItems="center" mb={1.5}>
                    <LocalShippingOutlinedIcon color="primary" fontSize="small" />
                    <Typography variant="subtitle2" fontWeight={800}>
                      Post Live Courier Checkpoint
                    </Typography>
                  </Stack>
                  <Grid2 container spacing={1.5}>
                    <Grid2 size={{ xs: 12, sm: 6 }}>
                      <TextField
                        size="small"
                        label="Checkpoint Title (e.g. Arrived at Gyumri Hub)"
                        value={cpTitle}
                        onChange={(e) => setCpTitle(e.target.value)}
                        fullWidth
                      />
                    </Grid2>
                    <Grid2 size={{ xs: 12, sm: 6 }}>
                      <TextField
                        size="small"
                        label="Hub / Location"
                        value={cpLocation}
                        onChange={(e) => setCpLocation(e.target.value)}
                        fullWidth
                      />
                    </Grid2>
                    <Grid2 size={{ xs: 12, sm: 4 }}>
                      <FormControl size="small" fullWidth>
                        <InputLabel>Update Stage (optional)</InputLabel>
                        <Select
                          label="Update Stage (optional)"
                          value={nextStatus}
                          onChange={(e) => setNextStatus(e.target.value as OrderStatus | '')}
                        >
                          <MenuItem value="">Keep ({order.status.toUpperCase()})</MenuItem>
                          {(['new', 'processing', 'paid', 'shipped', 'completed'] as const).map(
                            (st) => (
                              <MenuItem key={st} value={st}>
                                {st.toUpperCase()}
                              </MenuItem>
                            ),
                          )}
                        </Select>
                      </FormControl>
                    </Grid2>
                    <Grid2 size={{ xs: 12, sm: 4 }}>
                      <TextField
                        size="small"
                        label="Carrier Override (optional)"
                        placeholder={order.carrier ?? 'NovaExpress Courier'}
                        value={carrier}
                        onChange={(e) => setCarrier(e.target.value)}
                        fullWidth
                      />
                    </Grid2>
                    <Grid2 size={{ xs: 12, sm: 4 }}>
                      <TextField
                        size="small"
                        label="Courier Note"
                        value={cpNote}
                        onChange={(e) => setCpNote(e.target.value)}
                        fullWidth
                      />
                    </Grid2>
                  </Grid2>
                  <Box mt={1.5} display="flex" justifyContent="flex-end">
                    <Button
                      size="small"
                      variant="contained"
                      disabled={!cpTitle.trim() || postingTracking}
                      onClick={handlePostCheckpoint}
                    >
                      Publish Tracking Update
                    </Button>
                  </Box>
                </Card>
              )}

              <Box>
                <Typography variant="subtitle1" fontWeight={700} mb={1}>
                  Purchased Items ({order.total_units ?? order.items.length} pcs)
                </Typography>
                <Table size="small">
                  <TableHead>
                    <TableRow>
                      <TableCell>Product</TableCell>
                      <TableCell align="right">Qty</TableCell>
                      <TableCell align="right">Sell Price</TableCell>
                      <TableCell align="right">Landed Cost</TableCell>
                      <TableCell align="right">Subtotal</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {order.items.map((item) => (
                      <TableRow key={item.id}>
                        <TableCell>{item.product_name ?? `Product #${item.product_id}`}</TableCell>
                        <TableCell align="right">{item.quantity}</TableCell>
                        <TableCell align="right">${Number(item.unit_price).toFixed(2)}</TableCell>
                        <TableCell align="right">
                          ${Number(item.unit_cost ?? 0).toFixed(2)}
                        </TableCell>
                        <TableCell align="right">
                          ${(item.quantity * Number(item.unit_price)).toFixed(2)}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </Box>

              <Divider />

              <Stack direction="row" justifyContent="space-between" flexWrap="wrap" gap={1.5}>
                {order.coupon_code && (
                  <Chip
                    size="small"
                    color="success"
                    variant="outlined"
                    label={`Coupon ${order.coupon_code}: -$${Number(order.discount_amount ?? 0).toFixed(2)}`}
                  />
                )}
                <Typography variant="body1">
                  Order Total: <strong>${order.total_amount.toFixed(2)}</strong>
                </Typography>
                <Typography variant="body1" color="text.secondary">
                  Landed Cost: <strong>${Number(order.total_cost ?? 0).toFixed(2)}</strong>
                </Typography>
                {order.status !== 'cancelled' && (
                  <Typography variant="body1" color="success.main">
                    Net Profit: <strong>+${Number(order.net_profit ?? 0).toFixed(2)}</strong>
                  </Typography>
                )}
                <Typography variant="body1" color="primary.main">
                  Paid: <strong>${order.paid_amount.toFixed(2)}</strong>
                </Typography>
                <Typography variant="body1" color="warning.main">
                  Remaining:{' '}
                  <strong>${Math.max(0, order.total_amount - order.paid_amount).toFixed(2)}</strong>
                </Typography>
              </Stack>

              <Box>
                <Typography variant="subtitle1" fontWeight={700} mb={1}>
                  Record Cash / Card Payment
                </Typography>
                {payError && (
                  <Alert severity="error" sx={{ mb: 1.5 }}>
                    {payError}
                  </Alert>
                )}
                <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5}>
                  <TextField
                    size="small"
                    label="Amount ($)"
                    type="number"
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    placeholder={String(Math.max(0, order.total_amount - order.paid_amount).toFixed(2))}
                  />
                  <FormControl size="small" sx={{ minWidth: 130 }}>
                    <InputLabel>Method</InputLabel>
                    <Select
                      label="Method"
                      value={method}
                      onChange={(e) => setMethod(e.target.value as PaymentMethod)}
                    >
                      <MenuItem value="card">Card</MenuItem>
                      <MenuItem value="cash">Cash</MenuItem>
                    </Select>
                  </FormControl>
                  <Button
                    variant="contained"
                    startIcon={<PaymentIcon />}
                    disabled={paying || order.status === 'cancelled'}
                    onClick={handlePay}
                  >
                    Add Payment
                  </Button>
                </Stack>

                {order.payments.length > 0 && (
                  <Box mt={2}>
                    <Typography variant="caption" color="text.secondary">
                      Payment History:
                    </Typography>
                    {order.payments.map((p) => (
                      <Typography key={p.id} variant="body2">
                        • ${Number(p.amount).toFixed(2)} via {p.method.toUpperCase()} on{' '}
                        {new Date(p.paid_at).toLocaleString()}
                      </Typography>
                    ))}
                  </Box>
                )}
              </Box>
            </Stack>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={onClose}>Close</Button>
        </DialogActions>
      </Dialog>

      <ConfirmDialog
        open={confirmCancelOpen}
        title={`Cancel Order #${orderId}?`}
        description="This will mark the order as cancelled and automatically restore all item quantities back to product stock."
        confirmLabel="Yes, Cancel Order"
        onConfirm={handleCancelOrder}
        onCancel={() => setConfirmCancelOpen(false)}
      />
    </>
  );
}
