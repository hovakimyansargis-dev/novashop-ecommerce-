import AddIcon from '@mui/icons-material/Add';
import CheckCircleOutlineIcon from '@mui/icons-material/CheckCircleOutline';
import CloseIcon from '@mui/icons-material/Close';
import CreditCardIcon from '@mui/icons-material/CreditCard';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutline';
import LocalAtmIcon from '@mui/icons-material/LocalAtm';
import LocalOfferOutlinedIcon from '@mui/icons-material/LocalOfferOutlined';
import LocalShippingOutlinedIcon from '@mui/icons-material/LocalShippingOutlined';
import LoginIcon from '@mui/icons-material/Login';
import RemoveIcon from '@mui/icons-material/Remove';
import ShoppingBagOutlinedIcon from '@mui/icons-material/ShoppingBagOutlined';
import {
  Alert,
  Box,
  Button,
  Card,
  Chip,
  Divider,
  Drawer,
  FormControl,
  IconButton,
  InputLabel,
  LinearProgress,
  List,
  ListItem,
  MenuItem,
  Select,
  Stack,
  TextField,
  ToggleButton,
  ToggleButtonGroup,
  Typography,
} from '@mui/material';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  clearCart,
  removeFromCart,
  setCartDrawerOpen,
  updateQuantity,
} from '../store/cartSlice';
import {
  useCreateOrderMutation,
  useGetCustomersQuery,
  useValidateCouponMutation,
} from '../store/shopApi';
import { useAppDispatch, useAppSelector } from '../store/store';
import { showSnackbar, openAuthDialog } from '../store/uiSlice';
import { PaymentMethod } from '../types/shop';

const FREE_SHIPPING_THRESHOLD = 75;

export function CartDrawer() {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const { items, drawerOpen } = useAppSelector((state) => state.cart);
  const { user } = useAppSelector((state) => state.auth);
  const { adminStorePreview } = useAppSelector((state) => state.theme);
  const isAdminConsole = user?.role === 'admin' && !adminStorePreview;

  const { data: customers = [] } = useGetCustomersQuery(undefined, { skip: !isAdminConsole });
  const [createOrder, { isLoading }] = useCreateOrderMutation();
  const [validateCoupon, { isLoading: validatingCoupon }] = useValidateCouponMutation();

  const [customerId, setCustomerId] = useState<number | ''>('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('card');
  const [shippingAddress, setShippingAddress] = useState('Yerevan, Northern Ave 10');
  const [couponInput, setCouponInput] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState<{
    code: string;
    discount_percent: number;
  } | null>(null);
  const [confirmedOrder, setConfirmedOrder] = useState<{
    id: number;
    total: number;
    method: PaymentMethod;
    tracking?: string | null;
  } | null>(null);
  const [error, setError] = useState<string | null>(null);

  const subtotal = items.reduce((sum, item) => sum + Number(item.product.price) * item.quantity, 0);
  const discountAmount = appliedCoupon
    ? Number(((subtotal * appliedCoupon.discount_percent) / 100).toFixed(2))
    : 0;
  const total = Math.max(0, subtotal - discountAmount);
  const remainingForFreeShip = Math.max(0, FREE_SHIPPING_THRESHOLD - total);
  const freeShipPct = Math.min(100, Math.round((total / FREE_SHIPPING_THRESHOLD) * 100));

  const handleClose = () => {
    setConfirmedOrder(null);
    dispatch(setCartDrawerOpen(false));
  };

  const handleApplyCoupon = async () => {
    if (!couponInput.trim()) return;
    setError(null);
    try {
      const res = await validateCoupon({
        code: couponInput.trim(),
        subtotal,
      }).unwrap();
      setAppliedCoupon({ code: res.code, discount_percent: res.discount_percent });
      setCouponInput('');
      dispatch(showSnackbar({ message: `Coupon ${res.code} (-${res.discount_percent}%) applied!` }));
    } catch (err) {
      const apiErr = err as { data?: { error?: string } };
      setError(apiErr?.data?.error ?? 'Invalid coupon code.');
    }
  };

  const handleCheckout = async () => {
    if (!user) {
      handleClose();
      dispatch(openAuthDialog());
      return;
    }

    setError(null);
    try {
      const order = await createOrder({
        customer_id: isAdminConsole && customerId ? Number(customerId) : user.id,
        coupon_code: appliedCoupon?.code ?? null,
        payment_method: paymentMethod,
        shipping_address: shippingAddress.trim() || 'Yerevan, Standard Delivery',
        items: items.map((i) => ({ product_id: i.product.id, quantity: i.quantity })),
      }).unwrap();
      dispatch(clearCart());
      setAppliedCoupon(null);
      setConfirmedOrder({
        id: order.id,
        total: order.total_amount,
        method: paymentMethod,
        tracking: order.tracking_number,
      });
    } catch (err) {
      const apiErr = err as { data?: { error?: string } };
      setError(apiErr?.data?.error ?? 'Failed to create order.');
    }
  };

  return (
    <Drawer
      anchor="right"
      open={drawerOpen}
      onClose={handleClose}
      PaperProps={{ sx: { width: { xs: '100%', sm: 415 }, p: 2.5 } }}
    >
      <Stack direction="row" alignItems="center" justifyContent="space-between" mb={2}>
        <Stack direction="row" alignItems="center" spacing={1}>
          <ShoppingBagOutlinedIcon color="primary" />
          <Typography variant="h6">Shopping Cart</Typography>
        </Stack>
        <IconButton onClick={handleClose}>
          <CloseIcon />
        </IconButton>
      </Stack>

      <Divider />

      {confirmedOrder ? (
        <Box sx={{ py: 5, textAlign: 'center' }}>
          <CheckCircleOutlineIcon color="success" sx={{ fontSize: 56, mb: 1.5 }} />
          <Typography variant="h5" fontWeight={800} gutterBottom>
            Order #{confirmedOrder.id} Confirmed!
          </Typography>
          {confirmedOrder.tracking && (
            <Chip
              size="small"
              color="primary"
              variant="outlined"
              label={`Tracking: ${confirmedOrder.tracking}`}
              sx={{ mb: 1.5, fontFamily: 'monospace', fontWeight: 700 }}
            />
          )}
          <Typography variant="body2" color="text.secondary" mb={3}>
            {confirmedOrder.method === 'card'
              ? `Your card payment of $${confirmedOrder.total.toFixed(2)} is complete and your items are being prepared.`
              : `Your order of $${confirmedOrder.total.toFixed(2)} has been placed with Cash on Delivery.`}
          </Typography>

          <Stack spacing={1.5}>
            <Button
              variant="contained"
              fullWidth
              onClick={() => {
                handleClose();
                navigate('/my-orders');
              }}
            >
              Track My Order
            </Button>
            <Button variant="outlined" fullWidth onClick={handleClose}>
              Continue Shopping
            </Button>
          </Stack>
        </Box>
      ) : items.length === 0 ? (
        <Box sx={{ py: 8, textAlign: 'center', color: 'text.secondary' }}>
          <Typography variant="body1">Your cart is empty.</Typography>
          <Typography variant="body2" mt={0.5}>
            Add products from the catalog to place an order.
          </Typography>
        </Box>
      ) : (
        <>
          {/* Free Express Shipping Progress */}
          <Card sx={{ p: 1.5, mt: 2, bgcolor: 'background.default' }}>
            <Stack direction="row" spacing={1} alignItems="center" mb={0.75}>
              <LocalShippingOutlinedIcon
                fontSize="small"
                color={remainingForFreeShip === 0 ? 'success' : 'primary'}
              />
              <Typography variant="caption" fontWeight={700}>
                {remainingForFreeShip === 0
                  ? 'You unlocked FREE Express Shipping!'
                  : `Add $${remainingForFreeShip.toFixed(2)} more for FREE Express Shipping`}
              </Typography>
            </Stack>
            <LinearProgress
              variant="determinate"
              color={remainingForFreeShip === 0 ? 'success' : 'primary'}
              value={freeShipPct}
              sx={{ height: 6, borderRadius: 3 }}
            />
          </Card>

          <List sx={{ flexGrow: 1, overflowY: 'auto', py: 1 }}>
            {items.map(({ product, quantity }) => (
              <ListItem
                key={product.id}
                sx={{
                  px: 0,
                  py: 1.5,
                  borderBottom: '1px solid',
                  borderColor: 'divider',
                  flexDirection: 'column',
                  alignItems: 'stretch',
                }}
              >
                <Stack direction="row" justifyContent="space-between" alignItems="flex-start">
                  <Box>
                    <Typography variant="subtitle2" fontWeight={600}>
                      {product.name}
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                      ${Number(product.price).toFixed(2)} each
                    </Typography>
                  </Box>
                  <IconButton
                    size="small"
                    color="error"
                    onClick={() => dispatch(removeFromCart(product.id))}
                  >
                    <DeleteOutlineIcon fontSize="small" />
                  </IconButton>
                </Stack>

                <Stack direction="row" alignItems="center" justifyContent="space-between" mt={1}>
                  <Stack direction="row" alignItems="center" spacing={1}>
                    <IconButton
                      size="small"
                      sx={{ border: '1px solid', borderColor: 'divider' }}
                      onClick={() =>
                        dispatch(updateQuantity({ productId: product.id, quantity: quantity - 1 }))
                      }
                    >
                      <RemoveIcon fontSize="small" />
                    </IconButton>
                    <Typography variant="body2" fontWeight={600} minWidth={20} textAlign="center">
                      {quantity}
                    </Typography>
                    <IconButton
                      size="small"
                      sx={{ border: '1px solid', borderColor: 'divider' }}
                      disabled={quantity >= product.stock}
                      onClick={() =>
                        dispatch(updateQuantity({ productId: product.id, quantity: quantity + 1 }))
                      }
                    >
                      <AddIcon fontSize="small" />
                    </IconButton>
                  </Stack>
                  <Typography variant="subtitle2" fontWeight={700}>
                    ${(Number(product.price) * quantity).toFixed(2)}
                  </Typography>
                </Stack>
              </ListItem>
            ))}
          </List>

          <Box pt={1.5}>
            {error && (
              <Alert severity="error" sx={{ mb: 1.5 }}>
                {error}
              </Alert>
            )}

            {appliedCoupon ? (
              <Stack direction="row" justifyContent="space-between" alignItems="center" mb={1.5}>
                <Chip
                  icon={<LocalOfferOutlinedIcon />}
                  label={`${appliedCoupon.code} (-${appliedCoupon.discount_percent}%)`}
                  color="success"
                  onDelete={() => setAppliedCoupon(null)}
                />
                <Typography variant="body2" color="success.main" fontWeight={700}>
                  -${discountAmount.toFixed(2)}
                </Typography>
              </Stack>
            ) : (
              <Stack direction="row" spacing={1} mb={1.5}>
                <TextField
                  size="small"
                  placeholder="Promo code (e.g. WELCOME10)"
                  value={couponInput}
                  onChange={(e) => setCouponInput(e.target.value)}
                  fullWidth
                />
                <Button
                  variant="outlined"
                  disabled={!couponInput.trim() || validatingCoupon}
                  onClick={handleApplyCoupon}
                >
                  Apply
                </Button>
              </Stack>
            )}

            <TextField
              size="small"
              label="Delivery Address"
              value={shippingAddress}
              onChange={(e) => setShippingAddress(e.target.value)}
              fullWidth
              sx={{ mb: 1.5 }}
            />

            <Box mb={1.75}>
              <Typography variant="caption" color="text.secondary" fontWeight={700} display="block" mb={0.5}>
                PAYMENT METHOD
              </Typography>
              <ToggleButtonGroup
                exclusive
                fullWidth
                size="small"
                color="primary"
                value={paymentMethod}
                onChange={(_e, val) => val && setPaymentMethod(val)}
              >
                <ToggleButton value="card">
                  <CreditCardIcon fontSize="small" sx={{ mr: 0.75 }} />
                  Pay by Card
                </ToggleButton>
                <ToggleButton value="cash">
                  <LocalAtmIcon fontSize="small" sx={{ mr: 0.75 }} />
                  Cash on Delivery
                </ToggleButton>
              </ToggleButtonGroup>
            </Box>

            {isAdminConsole && (
              <FormControl fullWidth size="small" sx={{ mb: 1.5 }}>
                <InputLabel>Place on behalf of customer (Admin)</InputLabel>
                <Select
                  label="Place on behalf of customer (Admin)"
                  value={customerId}
                  onChange={(e) => setCustomerId(e.target.value as number)}
                >
                  <MenuItem value="">Order for myself</MenuItem>
                  {customers.map((c) => (
                    <MenuItem key={c.id} value={c.id}>
                      {c.first_name} {c.last_name} {c.email ? `(${c.email})` : ''}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
            )}

            <Stack spacing={0.5} mb={2}>
              {discountAmount > 0 && (
                <Stack direction="row" justifyContent="space-between">
                  <Typography variant="body2" color="text.secondary">
                    Subtotal
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    ${subtotal.toFixed(2)}
                  </Typography>
                </Stack>
              )}
              <Stack direction="row" justifyContent="space-between">
                <Typography variant="subtitle1" fontWeight={600}>
                  Total
                </Typography>
                <Typography variant="h6" color="primary" fontWeight={800}>
                  ${total.toFixed(2)}
                </Typography>
              </Stack>
            </Stack>

            {user ? (
              <Button
                variant="contained"
                fullWidth
                size="large"
                disabled={isLoading}
                onClick={handleCheckout}
              >
                {isLoading ? 'Placing Order...' : 'Place Order'}
              </Button>
            ) : (
              <Button
                variant="contained"
                fullWidth
                size="large"
                startIcon={<LoginIcon />}
                onClick={handleCheckout}
              >
                Sign In to Checkout
              </Button>
            )}
          </Box>
        </>
      )}
    </Drawer>
  );
}
