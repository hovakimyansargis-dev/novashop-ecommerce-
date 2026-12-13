import AddIcon from '@mui/icons-material/Add';
import AddShoppingCartIcon from '@mui/icons-material/AddShoppingCart';
import CheckCircleOutlineIcon from '@mui/icons-material/CheckCircleOutline';
import CloseIcon from '@mui/icons-material/Close';
import LocalShippingOutlinedIcon from '@mui/icons-material/LocalShippingOutlined';
import OpenInNewIcon from '@mui/icons-material/OpenInNew';
import RemoveIcon from '@mui/icons-material/Remove';
import TimerOutlinedIcon from '@mui/icons-material/TimerOutlined';
import VerifiedUserOutlinedIcon from '@mui/icons-material/VerifiedUserOutlined';
import {
  Box,
  Button,
  Card,
  Chip,
  Dialog,
  DialogContent,
  DialogTitle,
  Divider,
  Grid2,
  IconButton,
  Rating,
  Stack,
  Typography,
} from '@mui/material';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { addToCart, setCartDrawerOpen, updateQuantity } from '../store/cartSlice';
import { useGetProductByIdQuery } from '../store/shopApi';
import { useAppDispatch, useAppSelector } from '../store/store';
import { showSnackbar } from '../store/uiSlice';
import { Promotion } from '../types/shop';

const FALLBACK_BANNER =
  'https://images.unsplash.com/photo-1607082348824-0a96f2a4b9da?auto=format&fit=crop&w=900&q=80';

function getDaysLeft(endsAt: string | null): number | null {
  if (!endsAt) return null;
  const diff = new Date(endsAt).getTime() - Date.now();
  return Math.max(0, Math.ceil(diff / (1000 * 60 * 60 * 24)));
}

export function PromotionDetailDialog({
  promo,
  onClose,
}: {
  promo: Promotion | null;
  onClose: () => void;
}) {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const cartItems = useAppSelector((s) => s.cart.items);
  const [qty, setQty] = useState(1);

  const productId = promo?.product_id ?? 0;
  const { data: fullProduct } = useGetProductByIdQuery(productId, {
    skip: !promo || !productId,
  });

  if (!promo) return null;

  const daysLeft = getDaysLeft(promo.ends_at);
  const originalPrice = promo.product_price ? Number(promo.product_price) : null;
  const discountedPrice =
    originalPrice !== null
      ? Number((originalPrice * (1 - promo.discount_percent / 100)).toFixed(2))
      : null;
  const savedPerUnit =
    originalPrice !== null && discountedPrice !== null
      ? Number((originalPrice - discountedPrice).toFixed(2))
      : 0;

  const stock = fullProduct?.stock ?? promo.product_stock ?? 0;
  const maxQty = Math.max(1, stock);

  const handleBuyDeal = () => {
    if (!promo.product_id || !promo.product_name || discountedPrice === null) return;
    const itemPayload = {
      id: promo.product_id,
      name: promo.product_name,
      description: fullProduct?.description ?? promo.description,
      image_url: promo.product_image ?? promo.banner_url,
      price: discountedPrice,
      stock,
      category_id: fullProduct?.category_id ?? null,
    };
    const existing = cartItems.find((i) => i.product.id === promo.product_id);
    if (!existing) {
      dispatch(addToCart(itemPayload));
      if (qty > 1) {
        dispatch(updateQuantity({ productId: promo.product_id, quantity: qty }));
      }
    } else {
      dispatch(
        updateQuantity({
          productId: promo.product_id,
          quantity: Math.min(stock, existing.quantity + qty),
        }),
      );
    }
    onClose();
    dispatch(setCartDrawerOpen(true));
    dispatch(showSnackbar({ message: `Added ${qty} × "${promo.product_name}" with -${promo.discount_percent}% deal!` }));
  };

  return (
    <Dialog open onClose={onClose} maxWidth="md" fullWidth>
      <DialogTitle sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <Stack direction="row" spacing={1} alignItems="center">
          {promo.discount_percent > 0 && (
            <Chip label={`SAVE ${promo.discount_percent}%`} color="error" size="small" />
          )}
          <Typography variant="h6" component="span">
            Special Offer Details
          </Typography>
        </Stack>
        <IconButton onClick={onClose}>
          <CloseIcon />
        </IconButton>
      </DialogTitle>

      <DialogContent dividers>
        <Grid2 container spacing={3.5} alignItems="flex-start">
          <Grid2 size={{ xs: 12, md: 5 }}>
            <Box
              component="img"
              src={promo.banner_url || promo.product_image || FALLBACK_BANNER}
              alt={promo.title}
              sx={{ width: '100%', height: 280, objectFit: 'cover', borderRadius: 2.5 }}
            />
            <Stack spacing={1} mt={2}>
              <Stack direction="row" spacing={1} alignItems="center">
                <LocalShippingOutlinedIcon fontSize="small" color="primary" />
                <Typography variant="caption" color="text.secondary">
                  Fast nationwide delivery • Free shipping on orders over $75
                </Typography>
              </Stack>
              <Stack direction="row" spacing={1} alignItems="center">
                <VerifiedUserOutlinedIcon fontSize="small" color="success" />
                <Typography variant="caption" color="text.secondary">
                  Official quality guarantee &amp; 1-click order cancellation
                </Typography>
              </Stack>
            </Stack>
          </Grid2>

          <Grid2 size={{ xs: 12, md: 7 }}>
            <Stack spacing={2}>
              <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
                {daysLeft !== null && (
                  <Chip
                    icon={<TimerOutlinedIcon sx={{ fontSize: 15 }} />}
                    label={daysLeft === 0 ? 'Ends today!' : `${daysLeft} days remaining`}
                    size="small"
                    color="primary"
                    variant="outlined"
                  />
                )}
                {stock === 0 ? (
                  <Chip size="small" label="Sold Out" color="error" />
                ) : stock < 5 ? (
                  <Chip
                    size="small"
                    label={`Hurry — only ${stock} left!`}
                    sx={{ bgcolor: 'rgba(245, 158, 11, 0.18)', color: '#f59e0b', fontWeight: 700 }}
                  />
                ) : (
                  <Chip
                    size="small"
                    icon={<CheckCircleOutlineIcon sx={{ fontSize: 15 }} />}
                    label="In Stock & Ready to Ship"
                    color="success"
                    variant="outlined"
                  />
                )}
              </Stack>

              <Typography variant="h5" fontWeight={800}>
                {promo.title}
              </Typography>

              {promo.product_name && (
                <Typography variant="subtitle1" color="primary.main" fontWeight={700}>
                  Featured Product: {promo.product_name}
                </Typography>
              )}

              {fullProduct && (
                <Stack direction="row" spacing={1} alignItems="center">
                  <Rating
                    value={Number(fullProduct.avg_rating ?? 0)}
                    precision={0.5}
                    readOnly
                    size="small"
                  />
                  <Typography variant="caption" color="text.secondary">
                    {Number(fullProduct.avg_rating ?? 0).toFixed(1)} ({fullProduct.review_count ?? 0}{' '}
                    customer reviews)
                    {Number(fullProduct.sold_count ?? 0) > 0
                      ? ` • ${fullProduct.sold_count}+ bought`
                      : ''}
                  </Typography>
                </Stack>
              )}

              <Box>
                <Typography variant="subtitle2" fontWeight={700} gutterBottom>
                  Why this offer is worth it:
                </Typography>
                <Typography variant="body2" color="text.secondary" lineHeight={1.65}>
                  {promo.description}{' '}
                  {fullProduct?.description && fullProduct.description !== promo.description
                    ? fullProduct.description
                    : ''}
                </Typography>
              </Box>

              {originalPrice !== null && discountedPrice !== null && (
                <Card sx={{ p: 2, bgcolor: 'background.default' }}>
                  <Stack direction="row" justifyContent="space-between" alignItems="center" flexWrap="wrap" gap={1}>
                    <Box>
                      <Typography variant="caption" color="text.secondary">
                        Deal Price
                      </Typography>
                      <Stack direction="row" spacing={1.25} alignItems="baseline">
                        <Typography variant="h4" color="primary.main" fontWeight={800}>
                          ${discountedPrice.toFixed(2)}
                        </Typography>
                        <Typography
                          variant="body1"
                          color="text.secondary"
                          sx={{ textDecoration: 'line-through' }}
                        >
                          ${originalPrice.toFixed(2)}
                        </Typography>
                      </Stack>
                    </Box>
                    <Chip
                      color="success"
                      label={`You save $${(savedPerUnit * qty).toFixed(2)}`}
                      sx={{ fontWeight: 700 }}
                    />
                  </Stack>
                </Card>
              )}

              <Divider />

              {promo.product_id ? (
                <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5} alignItems={{ sm: 'center' }}>
                  {stock > 0 && (
                    <Stack direction="row" spacing={0.5} alignItems="center">
                      <IconButton
                        size="small"
                        sx={{ border: '1px solid', borderColor: 'divider' }}
                        disabled={qty <= 1}
                        onClick={() => setQty((q) => Math.max(1, q - 1))}
                      >
                        <RemoveIcon fontSize="small" />
                      </IconButton>
                      <Typography variant="body1" fontWeight={700} minWidth={28} textAlign="center">
                        {qty}
                      </Typography>
                      <IconButton
                        size="small"
                        sx={{ border: '1px solid', borderColor: 'divider' }}
                        disabled={qty >= maxQty}
                        onClick={() => setQty((q) => Math.min(maxQty, q + 1))}
                      >
                        <AddIcon fontSize="small" />
                      </IconButton>
                    </Stack>
                  )}

                  <Button
                    variant="contained"
                    size="large"
                    startIcon={<AddShoppingCartIcon />}
                    disabled={stock <= 0}
                    onClick={handleBuyDeal}
                    sx={{ flexGrow: 1 }}
                  >
                    {stock > 0 ? 'Add Deal to Cart' : 'Sold Out'}
                  </Button>

                  <Button
                    variant="outlined"
                    endIcon={<OpenInNewIcon fontSize="small" />}
                    onClick={() => {
                      onClose();
                      navigate(`/products/${promo.product_id}`);
                    }}
                  >
                    Product &amp; Reviews
                  </Button>
                </Stack>
              ) : (
                <Button
                  variant="contained"
                  onClick={() => {
                    onClose();
                    navigate('/catalog?sale=1');
                  }}
                >
                  Explore Discounted Products
                </Button>
              )}
            </Stack>
          </Grid2>
        </Grid2>
      </DialogContent>
    </Dialog>
  );
}
