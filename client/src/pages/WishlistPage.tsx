import DeleteSweepOutlinedIcon from '@mui/icons-material/DeleteSweepOutlined';
import FavoriteBorderIcon from '@mui/icons-material/FavoriteBorder';
import ShoppingCartCheckoutIcon from '@mui/icons-material/ShoppingCartCheckout';
import { Alert, Box, Button, CircularProgress, Grid2, Stack, Typography } from '@mui/material';
import { Link as RouterLink } from 'react-router-dom';
import { ProductCard } from '../components/ProductCard';
import { usePromoDiscounts } from '../hooks/usePromoDiscounts';
import { addToCart, setCartDrawerOpen } from '../store/cartSlice';
import { useGetProductsQuery } from '../store/shopApi';
import { useAppDispatch, useAppSelector } from '../store/store';
import { showSnackbar } from '../store/uiSlice';
import { clearWishlist } from '../store/wishlistSlice';

export function WishlistPage() {
  const dispatch = useAppDispatch();
  const ids = useAppSelector((s) => s.wishlist.ids);
  const { data, isLoading } = useGetProductsQuery({ limit: 250 });
  const discounts = usePromoDiscounts();

  const savedProducts = (data?.items ?? []).filter((p) => ids.includes(p.id));

  const handleAddAllToCart = () => {
    let added = 0;
    for (const p of savedProducts) {
      if (p.stock > 0) {
        const disc = discounts.get(p.id) ?? 0;
        const price = disc > 0 ? Number((Number(p.price) * (1 - disc / 100)).toFixed(2)) : Number(p.price);
        dispatch(addToCart({ ...p, price }));
        added += 1;
      }
    }
    if (added > 0) {
      dispatch(setCartDrawerOpen(true));
      dispatch(showSnackbar({ message: `Added ${added} items to cart` }));
    }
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
          <Typography variant="h4">Saved Wishlist ({savedProducts.length})</Typography>
          <Typography variant="body2" color="text.secondary">
            Keep track of your favorite products and move them to your cart anytime.
          </Typography>
        </Box>

        {savedProducts.length > 0 && (
          <Stack direction="row" spacing={1.5}>
            <Button
              variant="contained"
              startIcon={<ShoppingCartCheckoutIcon />}
              onClick={handleAddAllToCart}
            >
              Add all to cart
            </Button>
            <Button
              variant="outlined"
              color="error"
              startIcon={<DeleteSweepOutlinedIcon />}
              onClick={() => {
                dispatch(clearWishlist());
                dispatch(showSnackbar({ message: 'Wishlist cleared', severity: 'info' }));
              }}
            >
              Clear
            </Button>
          </Stack>
        )}
      </Stack>

      {isLoading && (
        <Box display="flex" justifyContent="center" py={8}>
          <CircularProgress />
        </Box>
      )}

      {!isLoading && savedProducts.length === 0 && (
        <Alert
          severity="info"
          icon={<FavoriteBorderIcon />}
          action={
            <Button color="inherit" size="small" component={RouterLink} to="/catalog">
              Browse Catalog
            </Button>
          }
        >
          Your wishlist is empty. Click the heart icon on any product card to save it here.
        </Alert>
      )}

      <Grid2 container spacing={2.5}>
        {savedProducts.map((product) => (
          <Grid2 key={product.id} size={{ xs: 12, sm: 6, md: 4, lg: 3 }}>
            <ProductCard product={product} discount={discounts.get(product.id) ?? 0} />
          </Grid2>
        ))}
      </Grid2>
    </Box>
  );
}
