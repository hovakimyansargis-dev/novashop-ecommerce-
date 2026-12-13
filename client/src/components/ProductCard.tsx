import AddShoppingCartIcon from '@mui/icons-material/AddShoppingCart';
import CheckCircleOutlineIcon from '@mui/icons-material/CheckCircleOutline';
import CompareArrowsIcon from '@mui/icons-material/CompareArrows';
import FavoriteIcon from '@mui/icons-material/Favorite';
import FavoriteBorderIcon from '@mui/icons-material/FavoriteBorder';
import StarRoundedIcon from '@mui/icons-material/StarRounded';
import VisibilityOutlinedIcon from '@mui/icons-material/VisibilityOutlined';
import {
  Box,
  Button,
  Card,
  CardActionArea,
  CardActions,
  CardContent,
  CardMedia,
  Chip,
  IconButton,
  Stack,
  SxProps,
  Theme,
  Tooltip,
  Typography,
} from '@mui/material';
import { alpha } from '@mui/material/styles';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { addToCart, setCartDrawerOpen } from '../store/cartSlice';
import { toggleCompare } from '../store/compareSlice';
import { useAppDispatch, useAppSelector } from '../store/store';
import { showSnackbar } from '../store/uiSlice';
import { toggleWishlist } from '../store/wishlistSlice';
import { Product } from '../types/shop';
import { ProductQuickViewDialog } from './ProductQuickViewDialog';

const FALLBACK_IMG =
  'https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=600&q=80';

interface ProductCardProps {
  product: Product;
  discount?: number;
  sx?: SxProps<Theme>;
}

export function ProductCard({ product, discount = 0, sx }: ProductCardProps) {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const wishlisted = useAppSelector((s) => s.wishlist.ids.includes(product.id));
  const compared = useAppSelector((s) => s.compare.ids.includes(product.id));
  const compareCount = useAppSelector((s) => s.compare.ids.length);
  const [quickOpen, setQuickOpen] = useState(false);

  const originalPrice = Number(product.price);
  const finalPrice =
    discount > 0 ? Number((originalPrice * (1 - discount / 100)).toFixed(2)) : originalPrice;
  const inStock = product.stock > 0;
  const isLowStock = product.stock > 0 && product.stock < 5;

  return (
    <>
      <Card
        sx={{
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          '&:hover': {
            transform: 'translateY(-4px)',
            borderColor: 'primary.main',
            boxShadow: (t) => `0 16px 32px -12px ${alpha(t.palette.primary.main, 0.25)}`,
          },
          ...sx,
        }}
      >
        <Box sx={{ position: 'relative' }}>
          <CardActionArea onClick={() => navigate(`/products/${product.id}`)}>
            <CardMedia
              component="img"
              height="190"
              image={product.image_url || FALLBACK_IMG}
              alt={product.name}
              loading="lazy"
              sx={{ objectFit: 'cover' }}
            />
          </CardActionArea>

          {discount > 0 && (
            <Chip
              size="small"
              label={`-${discount}%`}
              color="error"
              sx={{ position: 'absolute', top: 10, left: 10, fontWeight: 800 }}
            />
          )}

          <Stack
            direction="column"
            spacing={0.5}
            sx={{ position: 'absolute', top: 8, right: 8 }}
          >
            <Tooltip title={wishlisted ? 'Remove from Wishlist' : 'Save to Wishlist'} placement="left">
              <IconButton
                size="small"
                aria-label="Toggle wishlist"
                onClick={() => dispatch(toggleWishlist(product.id))}
                sx={{
                  bgcolor: (t) => alpha(t.palette.background.paper, 0.88),
                  color: wishlisted ? '#ef4444' : 'text.secondary',
                  '&:hover': { bgcolor: 'background.paper' },
                }}
              >
                {wishlisted ? <FavoriteIcon fontSize="small" /> : <FavoriteBorderIcon fontSize="small" />}
              </IconButton>
            </Tooltip>

            <Tooltip title="Quick View" placement="left">
              <IconButton
                size="small"
                aria-label="Quick view"
                onClick={() => setQuickOpen(true)}
                sx={{
                  bgcolor: (t) => alpha(t.palette.background.paper, 0.88),
                  color: 'text.secondary',
                  '&:hover': { bgcolor: 'background.paper', color: 'primary.main' },
                }}
              >
                <VisibilityOutlinedIcon fontSize="small" />
              </IconButton>
            </Tooltip>

            <Tooltip title={compared ? 'Remove from Compare' : 'Compare (up to 4)'} placement="left">
              <IconButton
                size="small"
                aria-label="Compare product"
                onClick={() => {
                  if (!compared && compareCount >= 4) {
                    dispatch(
                      showSnackbar({
                        message: 'You can compare up to 4 products at a time',
                        severity: 'warning',
                      }),
                    );
                    return;
                  }
                  dispatch(toggleCompare(product.id));
                }}
                sx={{
                  bgcolor: (t) => alpha(t.palette.background.paper, 0.88),
                  color: compared ? 'primary.main' : 'text.secondary',
                  '&:hover': { bgcolor: 'background.paper' },
                }}
              >
                <CompareArrowsIcon fontSize="small" />
              </IconButton>
            </Tooltip>
          </Stack>
        </Box>

        <CardActionArea onClick={() => navigate(`/products/${product.id}`)} sx={{ flexGrow: 1 }}>
          <CardContent sx={{ pb: 1 }}>
            <Stack direction="row" justifyContent="space-between" alignItems="center" mb={0.75}>
              {isLowStock ? (
                <Chip
                  size="small"
                  label={`Only ${product.stock} left!`}
                  sx={{
                    height: 20,
                    fontSize: '0.7rem',
                    fontWeight: 800,
                    bgcolor: 'rgba(245, 158, 11, 0.18)',
                    color: '#f59e0b',
                  }}
                />
              ) : (
                <Stack direction="row" spacing={0.5} alignItems="center">
                  <CheckCircleOutlineIcon
                    sx={{ fontSize: 15, color: inStock ? 'success.light' : 'error.light' }}
                  />
                  <Typography
                    variant="caption"
                    color={inStock ? 'success.light' : 'error.light'}
                    fontWeight={600}
                  >
                    {inStock ? 'In Stock' : 'Out of Stock'}
                  </Typography>
                </Stack>
              )}

              <Stack direction="row" spacing={0.75} alignItems="center">
                {Number(product.sold_count ?? 0) > 0 && (
                  <Typography variant="caption" color="text.secondary" fontWeight={600}>
                    {product.sold_count}+ sold
                  </Typography>
                )}
                {Number(product.review_count ?? 0) > 0 && (
                  <Stack direction="row" spacing={0.25} alignItems="center">
                    <StarRoundedIcon sx={{ fontSize: 16, color: '#f59e0b' }} />
                    <Typography variant="caption" fontWeight={700}>
                      {Number(product.avg_rating).toFixed(1)}
                    </Typography>
                  </Stack>
                )}
              </Stack>
            </Stack>

            <Typography variant="subtitle1" fontWeight={700} noWrap gutterBottom>
              {product.name}
            </Typography>

            {(product.color || product.size) && (
              <Stack direction="row" spacing={0.5} mb={1}>
                {product.color && <Chip size="small" variant="outlined" label={product.color} />}
                {product.size && <Chip size="small" variant="outlined" label={`Size ${product.size}`} />}
              </Stack>
            )}

            <Stack direction="row" spacing={1} alignItems="baseline">
              <Typography variant="h6" color="primary.main" fontWeight={800}>
                ${finalPrice.toFixed(2)}
              </Typography>
              {discount > 0 && (
                <Typography
                  variant="body2"
                  color="text.secondary"
                  sx={{ textDecoration: 'line-through' }}
                >
                  ${originalPrice.toFixed(2)}
                </Typography>
              )}
            </Stack>
          </CardContent>
        </CardActionArea>

        <CardActions sx={{ px: 2, pb: 2 }}>
          <Button
            fullWidth
            variant="contained"
            color="primary"
            startIcon={<AddShoppingCartIcon />}
            disabled={!inStock}
            onClick={() => {
              dispatch(addToCart({ ...product, price: finalPrice }));
              dispatch(setCartDrawerOpen(true));
              dispatch(showSnackbar({ message: `Added "${product.name}" to cart` }));
            }}
          >
            {inStock ? 'Add to cart' : 'Sold out'}
          </Button>
        </CardActions>
      </Card>

      <ProductQuickViewDialog
        product={quickOpen ? product : null}
        discount={discount}
        onClose={() => setQuickOpen(false)}
      />
    </>
  );
}
