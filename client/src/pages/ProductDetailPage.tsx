import AddShoppingCartIcon from '@mui/icons-material/AddShoppingCart';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutline';
import FavoriteIcon from '@mui/icons-material/Favorite';
import FavoriteBorderIcon from '@mui/icons-material/FavoriteBorder';
import LocalShippingOutlinedIcon from '@mui/icons-material/LocalShippingOutlined';
import VerifiedUserOutlinedIcon from '@mui/icons-material/VerifiedUserOutlined';
import {
  Alert,
  Avatar,
  Box,
  Button,
  Card,
  Chip,
  CircularProgress,
  Divider,
  Grid2,
  IconButton,
  Rating,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import { FormEvent, useEffect, useState } from 'react';
import { Link as RouterLink, useNavigate, useParams } from 'react-router-dom';
import { usePromoDiscounts } from '../hooks/usePromoDiscounts';
import { addToCart, setCartDrawerOpen } from '../store/cartSlice';
import { recordViewedProduct } from '../store/recentlyViewedSlice';
import {
  useCreateReviewMutation,
  useDeleteReviewMutation,
  useGetProductByIdQuery,
  useGetProductReviewsQuery,
  useGetProductsQuery,
} from '../store/shopApi';
import { ProductCard } from '../components/ProductCard';
import { useAppDispatch, useAppSelector } from '../store/store';
import { showSnackbar } from '../store/uiSlice';
import { toggleWishlist } from '../store/wishlistSlice';

const FALLBACK_IMG =
  'https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=800&q=80';

export function ProductDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const dispatch = useAppDispatch();

  const productId = Number(id);
  const validId = Number.isInteger(productId) && productId > 0;

  const { user } = useAppSelector((s) => s.auth);
  const wishlisted = useAppSelector((s) => s.wishlist.ids.includes(productId));
  const discounts = usePromoDiscounts();

  const { data: product, isLoading, isError } = useGetProductByIdQuery(productId, {
    skip: !validId,
  });
  const { data: reviewsData } = useGetProductReviewsQuery(productId, {
    skip: !validId,
  });
  const { data: relatedData } = useGetProductsQuery(
    { categoryId: product?.category_id ?? undefined, limit: 5 },
    { skip: !product?.category_id },
  );
  const [createReview, { isLoading: submittingReview }] = useCreateReviewMutation();
  const [deleteReview] = useDeleteReviewMutation();

  const [rating, setRating] = useState<number | null>(5);
  const [comment, setComment] = useState('');

  useEffect(() => {
    if (product) {
      dispatch(recordViewedProduct(product));
    }
  }, [product, dispatch]);

  if (isLoading) {
    return (
      <Box display="flex" justifyContent="center" py={8}>
        <CircularProgress />
      </Box>
    );
  }

  if (isError || !product) {
    return (
      <Box>
        <Button startIcon={<ArrowBackIcon />} onClick={() => navigate('/')} sx={{ mb: 2 }}>
          Back to Storefront
        </Button>
        <Alert severity="error">Product not found.</Alert>
      </Box>
    );
  }

  const discount = discounts.get(product.id) ?? 0;
  const originalPrice = Number(product.price);
  const finalPrice =
    discount > 0 ? Number((originalPrice * (1 - discount / 100)).toFixed(2)) : originalPrice;

  const handleReviewSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!rating) return;
    try {
      await createReview({
        product_id: product.id,
        rating,
        comment: comment.trim() || null,
      }).unwrap();
      setComment('');
      setRating(5);
      dispatch(showSnackbar({ message: 'Thank you for your review!' }));
    } catch {
      dispatch(showSnackbar({ message: 'Failed to submit review.', severity: 'error' }));
    }
  };

  const reviews = reviewsData?.items ?? [];

  return (
    <Box maxWidth={1040}>
      <Button startIcon={<ArrowBackIcon />} onClick={() => navigate(-1)} sx={{ mb: 2 }}>
        Back
      </Button>

      <Card sx={{ p: { xs: 2, md: 4 }, mb: 4 }}>
        <Grid2 container spacing={4} alignItems="center">
          <Grid2 size={{ xs: 12, md: 6 }}>
            <Box
              component="img"
              src={product.image_url || FALLBACK_IMG}
              alt={product.name}
              sx={{
                width: '100%',
                maxHeight: 380,
                objectFit: 'cover',
                borderRadius: 2,
              }}
            />
          </Grid2>

          <Grid2 size={{ xs: 12, md: 6 }}>
            <Stack spacing={2}>
              <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
                <Chip label={product.category_name ?? 'Uncategorized'} variant="outlined" />
                {product.color && <Chip label={product.color} variant="outlined" />}
                {product.size && <Chip label={`Size ${product.size}`} variant="outlined" />}
                {product.stock === 0 ? (
                  <Chip label="Out of Stock" color="error" />
                ) : product.stock < 5 ? (
                  <Chip
                    label={`Only ${product.stock} left in stock!`}
                    sx={{ bgcolor: 'rgba(245, 158, 11, 0.18)', color: '#f59e0b', fontWeight: 800 }}
                  />
                ) : (
                  <Chip label="In Stock" color="success" variant="outlined" />
                )}
                {Number(product.sold_count ?? 0) > 0 && (
                  <Chip label={`${product.sold_count}+ bought`} variant="outlined" />
                )}
                {discount > 0 && <Chip label={`-${discount}% OFF`} color="error" />}
              </Stack>

              <Typography variant="h4">{product.name}</Typography>

              <Stack direction="row" spacing={1} alignItems="center">
                <Rating value={reviewsData?.averageRating ?? 0} precision={0.5} readOnly size="small" />
                <Typography variant="body2" color="text.secondary">
                  {reviewsData?.totalReviews
                    ? `${reviewsData.averageRating} (${reviewsData.totalReviews} reviews)`
                    : 'No reviews yet'}
                </Typography>
              </Stack>

              <Stack direction="row" spacing={1.5} alignItems="baseline">
                <Typography variant="h4" color="primary" fontWeight={800}>
                  ${finalPrice.toFixed(2)}
                </Typography>
                {discount > 0 && (
                  <Typography
                    variant="h6"
                    color="text.secondary"
                    sx={{ textDecoration: 'line-through' }}
                  >
                    ${originalPrice.toFixed(2)}
                  </Typography>
                )}
              </Stack>

              <Typography variant="body1" color="text.secondary" lineHeight={1.7}>
                {product.description || 'No description provided for this product.'}
              </Typography>

              <Stack spacing={0.75} sx={{ p: 1.5, borderRadius: 2, bgcolor: 'background.default' }}>
                <Stack direction="row" spacing={1} alignItems="center">
                  <LocalShippingOutlinedIcon fontSize="small" color="primary" />
                  <Typography variant="caption" fontWeight={600}>
                    Express Delivery in 1–2 business days • Free shipping over $75
                  </Typography>
                </Stack>
                <Stack direction="row" spacing={1} alignItems="center">
                  <VerifiedUserOutlinedIcon fontSize="small" color="success" />
                  <Typography variant="caption" color="text.secondary">
                    14-day hassle-free returns &amp; official warranty
                  </Typography>
                </Stack>
              </Stack>

              <Stack direction="row" spacing={1.5}>
                <Button
                  variant="contained"
                  size="large"
                  startIcon={<AddShoppingCartIcon />}
                  disabled={product.stock <= 0}
                  onClick={() => {
                    dispatch(addToCart({ ...product, price: finalPrice }));
                    dispatch(setCartDrawerOpen(true));
                    dispatch(showSnackbar({ message: `Added "${product.name}" to cart` }));
                  }}
                  sx={{ flexGrow: 1 }}
                >
                  Add to Cart
                </Button>
                <Button
                  variant="outlined"
                  color={wishlisted ? 'error' : 'primary'}
                  startIcon={wishlisted ? <FavoriteIcon /> : <FavoriteBorderIcon />}
                  onClick={() => dispatch(toggleWishlist(product.id))}
                >
                  {wishlisted ? 'Saved' : 'Save'}
                </Button>
              </Stack>
            </Stack>
          </Grid2>
        </Grid2>
      </Card>

      {/* Customer Reviews Section */}
      <Card sx={{ p: { xs: 2, md: 3.5 } }}>
        <Typography variant="h5" fontWeight={700} mb={2}>
          Customer Reviews ({reviews.length})
        </Typography>

        {user ? (
          <Box component="form" onSubmit={handleReviewSubmit} mb={3}>
            <Stack spacing={1.5}>
              <Stack direction="row" spacing={1.5} alignItems="center">
                <Typography variant="body2" fontWeight={600}>
                  Your Rating:
                </Typography>
                <Rating value={rating} onChange={(_e, val) => setRating(val)} />
              </Stack>
              <TextField
                size="small"
                multiline
                rows={2}
                placeholder="Share your experience with this product..."
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                fullWidth
              />
              <Box>
                <Button
                  type="submit"
                  variant="contained"
                  disabled={submittingReview || !rating}
                >
                  Submit Review
                </Button>
              </Box>
            </Stack>
          </Box>
        ) : (
          <Alert
            severity="info"
            sx={{ mb: 3 }}
            action={
              <Button color="inherit" size="small" component={RouterLink} to="/login">
                Sign in
              </Button>
            }
          >
            Sign in to rate and review this product.
          </Alert>
        )}

        <Divider sx={{ mb: 2 }} />

        {reviews.length === 0 ? (
          <Typography variant="body2" color="text.secondary">
            Be the first to write a review for this product!
          </Typography>
        ) : (
          <Stack spacing={2}>
            {reviews.map((rev) => (
              <Stack
                key={rev.id}
                direction="row"
                spacing={2}
                alignItems="flex-start"
                sx={{ pb: 2, borderBottom: '1px solid', borderColor: 'divider' }}
              >
                <Avatar sx={{ bgcolor: 'primary.main', color: 'primary.contrastText', width: 36, height: 36 }}>
                  {rev.first_name?.[0]?.toUpperCase() ?? 'U'}
                </Avatar>
                <Box flexGrow={1}>
                  <Stack direction="row" justifyContent="space-between" alignItems="center">
                    <Typography variant="subtitle2" fontWeight={700}>
                      {rev.first_name} {rev.last_name}
                    </Typography>
                    <Typography variant="caption" color="text.secondary">
                      {new Date(rev.created_at).toLocaleDateString()}
                    </Typography>
                  </Stack>
                  <Rating value={rev.rating} readOnly size="small" sx={{ my: 0.5 }} />
                  {rev.comment && (
                    <Typography variant="body2" color="text.secondary">
                      {rev.comment}
                    </Typography>
                  )}
                </Box>
                {(user?.role === 'admin' || user?.id === rev.customer_id) && (
                  <IconButton
                    size="small"
                    color="error"
                    onClick={() => deleteReview({ id: rev.id, product_id: product.id })}
                  >
                    <DeleteOutlineIcon fontSize="small" />
                  </IconButton>
                )}
              </Stack>
            ))}
          </Stack>
        )}
      </Card>

      {(relatedData?.items ?? []).filter((p) => p.id !== product.id).length > 0 && (
        <Box mt={4}>
          <Typography variant="h5" fontWeight={700} mb={2}>
            Similar Products You May Like
          </Typography>
          <Grid2 container spacing={2.5}>
            {(relatedData?.items ?? [])
              .filter((p) => p.id !== product.id)
              .slice(0, 4)
              .map((rel) => (
                <Grid2 key={rel.id} size={{ xs: 12, sm: 6, md: 3 }}>
                  <ProductCard product={rel} discount={discounts.get(rel.id) ?? 0} />
                </Grid2>
              ))}
          </Grid2>
        </Box>
      )}
    </Box>
  );
}
