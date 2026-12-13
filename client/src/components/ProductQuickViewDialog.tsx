import AddIcon from '@mui/icons-material/Add';
import AddShoppingCartIcon from '@mui/icons-material/AddShoppingCart';
import CloseIcon from '@mui/icons-material/Close';
import OpenInNewIcon from '@mui/icons-material/OpenInNew';
import RemoveIcon from '@mui/icons-material/Remove';
import {
  Box,
  Button,
  Chip,
  Dialog,
  DialogContent,
  DialogTitle,
  Grid2,
  IconButton,
  Rating,
  Stack,
  Typography,
} from '@mui/material';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { addToCart, setCartDrawerOpen, updateQuantity } from '../store/cartSlice';
import { useAppDispatch, useAppSelector } from '../store/store';
import { showSnackbar } from '../store/uiSlice';
import { Product } from '../types/shop';

const FALLBACK_IMG =
  'https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=700&q=80';

export function ProductQuickViewDialog({
  product,
  discount = 0,
  onClose,
}: {
  product: Product | null;
  discount?: number;
  onClose: () => void;
}) {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const cartItems = useAppSelector((s) => s.cart.items);
  const [qty, setQty] = useState(1);

  if (!product) return null;

  const orig = Number(product.price);
  const finalPrice = discount > 0 ? Number((orig * (1 - discount / 100)).toFixed(2)) : orig;
  const maxQty = Math.max(1, product.stock);

  const handleAdd = () => {
    const existing = cartItems.find((i) => i.product.id === product.id);
    if (!existing) {
      dispatch(addToCart({ ...product, price: finalPrice }));
      if (qty > 1) {
        dispatch(updateQuantity({ productId: product.id, quantity: qty }));
      }
    } else {
      dispatch(
        updateQuantity({
          productId: product.id,
          quantity: Math.min(product.stock, existing.quantity + qty),
        }),
      );
    }
    onClose();
    dispatch(setCartDrawerOpen(true));
    dispatch(showSnackbar({ message: `Added ${qty} × "${product.name}" to cart` }));
  };

  return (
    <Dialog open onClose={onClose} maxWidth="md" fullWidth>
      <DialogTitle sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <Typography variant="h6" component="span" noWrap>
          Quick View
        </Typography>
        <IconButton onClick={onClose}>
          <CloseIcon />
        </IconButton>
      </DialogTitle>
      <DialogContent dividers>
        <Grid2 container spacing={3} alignItems="center">
          <Grid2 size={{ xs: 12, sm: 5 }}>
            <Box
              component="img"
              src={product.image_url || FALLBACK_IMG}
              alt={product.name}
              sx={{ width: '100%', height: 260, objectFit: 'cover', borderRadius: 2 }}
            />
          </Grid2>
          <Grid2 size={{ xs: 12, sm: 7 }}>
            <Stack spacing={1.5}>
              <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
                <Chip size="small" label={product.category_name ?? 'General'} variant="outlined" />
                {product.color && <Chip size="small" label={product.color} variant="outlined" />}
                {product.size && <Chip size="small" label={`Size ${product.size}`} variant="outlined" />}
                {product.stock === 0 ? (
                  <Chip size="small" label="Out of Stock" color="error" />
                ) : product.stock < 5 ? (
                  <Chip
                    size="small"
                    label={`Only ${product.stock} left!`}
                    sx={{ bgcolor: 'rgba(245, 158, 11, 0.18)', color: '#f59e0b', fontWeight: 700 }}
                  />
                ) : (
                  <Chip size="small" label="In Stock" color="success" variant="outlined" />
                )}
              </Stack>

              <Typography variant="h5" fontWeight={800}>
                {product.name}
              </Typography>

              <Stack direction="row" spacing={1} alignItems="center">
                <Rating value={Number(product.avg_rating ?? 0)} precision={0.5} readOnly size="small" />
                <Typography variant="caption" color="text.secondary">
                  ({product.review_count ?? 0} reviews)
                </Typography>
              </Stack>

              <Stack direction="row" spacing={1.5} alignItems="baseline">
                <Typography variant="h4" color="primary.main" fontWeight={800}>
                  ${finalPrice.toFixed(2)}
                </Typography>
                {discount > 0 && (
                  <Typography
                    variant="body1"
                    color="text.secondary"
                    sx={{ textDecoration: 'line-through' }}
                  >
                    ${orig.toFixed(2)}
                  </Typography>
                )}
              </Stack>

              <Typography variant="body2" color="text.secondary">
                {product.description || 'Quality item ready for express shipping.'}
              </Typography>

              {product.stock > 0 && (
                <Stack direction="row" spacing={1.5} alignItems="center" pt={1}>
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

                  <Button
                    variant="contained"
                    startIcon={<AddShoppingCartIcon />}
                    onClick={handleAdd}
                    sx={{ flexGrow: 1 }}
                  >
                    Add to Cart (${(finalPrice * qty).toFixed(2)})
                  </Button>
                </Stack>
              )}

              <Button
                size="small"
                endIcon={<OpenInNewIcon fontSize="small" />}
                onClick={() => {
                  onClose();
                  navigate(`/products/${product.id}`);
                }}
                sx={{ alignSelf: 'flex-start' }}
              >
                Full Details &amp; Reviews
              </Button>
            </Stack>
          </Grid2>
        </Grid2>
      </DialogContent>
    </Dialog>
  );
}
