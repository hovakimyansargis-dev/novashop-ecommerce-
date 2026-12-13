import ArrowForwardIcon from '@mui/icons-material/ArrowForward';
import BoltOutlinedIcon from '@mui/icons-material/BoltOutlined';
import ChevronRightIcon from '@mui/icons-material/ChevronRight';
import FiberNewOutlinedIcon from '@mui/icons-material/FiberNewOutlined';
import LocalOfferOutlinedIcon from '@mui/icons-material/LocalOfferOutlined';
import StarRoundedIcon from '@mui/icons-material/StarRounded';
import TimerOutlinedIcon from '@mui/icons-material/TimerOutlined';
import WhatshotOutlinedIcon from '@mui/icons-material/WhatshotOutlined';
import {
  Alert,
  Box,
  Button,
  ButtonBase,
  Card,
  CardActionArea,
  Chip,
  CircularProgress,
  Grid2,
  Stack,
  Tab,
  Tabs,
  Typography,
} from '@mui/material';
import { alpha } from '@mui/material/styles';
import { useMemo, useState } from 'react';
import { Link as RouterLink, useNavigate } from 'react-router-dom';
import { ProductCard } from '../components/ProductCard';
import { PromotionDetailDialog } from '../components/PromotionDetailDialog';
import { usePromoDiscounts } from '../hooks/usePromoDiscounts';
import { addToCart, setCartDrawerOpen } from '../store/cartSlice';
import {
  useGetCategoriesQuery,
  useGetProductsQuery,
  useGetPromotionsQuery,
} from '../store/shopApi';
import { useAppDispatch, useAppSelector } from '../store/store';
import { showSnackbar } from '../store/uiSlice';
import { Promotion } from '../types/shop';

const FALLBACK_IMG =
  'https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=600&q=80';

type FeedTab = 'popular' | 'rated' | 'deals' | 'under75' | 'new';

function getDaysLeft(endsAt: string | null): number | null {
  if (!endsAt) return null;
  const diff = new Date(endsAt).getTime() - Date.now();
  return Math.max(0, Math.ceil(diff / (1000 * 60 * 60 * 24)));
}

export function StorefrontPage() {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();

  const { data: categories = [] } = useGetCategoriesQuery();
  const { data: promotions = [] } = useGetPromotionsQuery();
  const { data, isLoading, isError } = useGetProductsQuery({ limit: 250 });
  const discounts = usePromoDiscounts();
  const recentProducts = useAppSelector((s) => s.recentlyViewed.items);

  const [activePromo, setActivePromo] = useState<Promotion | null>(null);
  const [feedTab, setFeedTab] = useState<FeedTab>('popular');
  const [visibleCount, setVisibleCount] = useState(12);

  const allProducts = data?.items ?? [];

  const feedProducts = useMemo(() => {
    const list = [...allProducts];
    switch (feedTab) {
      case 'popular':
        return list.sort((a, b) => Number(b.sold_count ?? 0) - Number(a.sold_count ?? 0));
      case 'rated':
        return list
          .filter((p) => Number(p.review_count ?? 0) > 0)
          .sort(
            (a, b) =>
              Number(b.avg_rating ?? 0) - Number(a.avg_rating ?? 0) ||
              Number(b.review_count ?? 0) - Number(a.review_count ?? 0),
          );
      case 'deals':
        return list.filter((p) => (discounts.get(p.id) ?? 0) > 0);
      case 'under75':
        return list
          .filter((p) => Number(p.price) <= 75)
          .sort((a, b) => Number(b.sold_count ?? 0) - Number(a.sold_count ?? 0));
      case 'new':
      default:
        return list.sort((a, b) => b.id - a.id);
    }
  }, [allProducts, feedTab, discounts]);

  const displayedProducts = feedProducts.slice(0, visibleCount);

  return (
    <Box>
      {/* Hero Banner (clean, no top category chips cluttering above it) */}
      <Box
        sx={{
          borderRadius: 3.5,
          p: { xs: 3, sm: 5 },
          mb: 5,
          border: '1px solid',
          borderColor: 'divider',
          background: (t) =>
            t.palette.mode === 'dark'
              ? `linear-gradient(145deg, ${t.palette.background.paper} 0%, ${alpha(t.palette.primary.main, 0.16)} 100%)`
              : `linear-gradient(135deg, ${alpha(t.palette.primary.main, 0.12)} 0%, ${t.palette.background.paper} 100%)`,
          boxShadow: (t) =>
            t.palette.mode === 'dark'
              ? '0 20px 50px rgba(0, 0, 0, 0.35)'
              : '0 14px 34px rgba(15, 23, 42, 0.08)',
        }}
      >
        <Grid2 container spacing={3} alignItems="center">
          <Grid2 size={{ xs: 12, md: 7 }}>
            <Chip
              icon={<LocalOfferOutlinedIcon sx={{ fontSize: 16 }} />}
              label="FREE EXPRESS SHIPPING OVER $75 • PROMO CODE: WELCOME10"
              size="small"
              color="primary"
              variant="outlined"
              sx={{ mb: 2 }}
            />
            <Typography variant="h2" sx={{ fontSize: { xs: '1.9rem', md: '2.75rem' }, mb: 1.5 }}>
              Smart Shopping Across {categories.length || 15} Departments
            </Typography>
            <Typography variant="body1" color="text.secondary" mb={3} maxWidth={540}>
              Explore {allProducts.length || 150}+ curated electronics, laptops, smartphones, watches,
              fashion, kitchen and home products — with verified reviews, side-by-side comparison,
              and limited-time deals.
            </Typography>
            <Stack direction="row" spacing={1.5} flexWrap="wrap" useFlexGap>
              <Button
                variant="contained"
                color="primary"
                size="large"
                component={RouterLink}
                to="/catalog"
                sx={{ px: 3 }}
              >
                Explore Full Catalog
              </Button>
              <Button
                variant="outlined"
                color="error"
                size="large"
                component={RouterLink}
                to="/promos"
              >
                Special Deals ({promotions.length})
              </Button>
            </Stack>
          </Grid2>
          <Grid2 size={{ xs: 12, md: 5 }} sx={{ display: { xs: 'none', md: 'block' } }}>
            <Box
              component="img"
              src={
                promotions[0]?.banner_url ||
                'https://images.unsplash.com/photo-1517336714731-489689fd1ca8?auto=format&fit=crop&w=700&q=80'
              }
              alt="Featured"
              sx={{
                width: '100%',
                height: 245,
                objectFit: 'cover',
                borderRadius: 3,
                border: '1px solid',
                borderColor: 'divider',
              }}
            />
          </Grid2>
        </Grid2>
      </Box>

      {/* Clickable Flash Promotions Section */}
      {promotions.length > 0 && (
        <Box mb={5.5}>
          <Stack direction="row" justifyContent="space-between" alignItems="center" mb={2}>
            <Stack direction="row" spacing={1} alignItems="center">
              <LocalOfferOutlinedIcon color="error" />
              <Box>
                <Typography variant="h5" fontWeight={800}>
                  Limited-Time Flash Deals
                </Typography>
                <Typography variant="caption" color="text.secondary">
                  Click any deal card to see full product details, ratings, and why it&apos;s on sale
                </Typography>
              </Box>
            </Stack>
            <Button component={RouterLink} to="/promos" endIcon={<ChevronRightIcon />}>
              All Deals
            </Button>
          </Stack>

          <Grid2 container spacing={2.5}>
            {promotions.slice(0, 3).map((promo) => {
              const daysLeft = getDaysLeft(promo.ends_at);
              const originalPrice = promo.product_price ? Number(promo.product_price) : null;
              const discountedPrice =
                originalPrice !== null
                  ? Number((originalPrice * (1 - promo.discount_percent / 100)).toFixed(2))
                  : null;

              return (
                <Grid2 key={promo.id} size={{ xs: 12, md: 4 }}>
                  <Card
                    sx={{
                      height: '100%',
                      display: 'flex',
                      flexDirection: 'column',
                      '&:hover': {
                        transform: 'translateY(-3px)',
                        borderColor: 'primary.main',
                      },
                    }}
                  >
                    <CardActionArea
                      onClick={() => setActivePromo(promo)}
                      sx={{ p: 2, flexGrow: 1, display: 'flex', flexDirection: 'column', alignItems: 'stretch' }}
                    >
                      <Stack direction="row" spacing={2} alignItems="center" mb={1.5}>
                        <Box
                          component="img"
                          src={promo.banner_url || promo.product_image || FALLBACK_IMG}
                          alt={promo.title}
                          sx={{ width: 88, height: 88, borderRadius: 2, objectFit: 'cover', flexShrink: 0 }}
                        />
                        <Box flexGrow={1}>
                          <Stack direction="row" spacing={0.75} mb={0.75} flexWrap="wrap" useFlexGap>
                            {promo.discount_percent > 0 && (
                              <Chip
                                label={`-${promo.discount_percent}%`}
                                color="error"
                                size="small"
                                sx={{ height: 22 }}
                              />
                            )}
                            {daysLeft !== null && (
                              <Chip
                                icon={<TimerOutlinedIcon sx={{ fontSize: 13 }} />}
                                label={`${daysLeft}d left`}
                                size="small"
                                variant="outlined"
                                color="primary"
                                sx={{ height: 22 }}
                              />
                            )}
                          </Stack>
                          <Typography variant="subtitle1" fontWeight={700} lineHeight={1.25}>
                            {promo.title}
                          </Typography>
                        </Box>
                      </Stack>

                      <Typography variant="body2" color="text.secondary" flexGrow={1}>
                        {promo.description}
                      </Typography>
                    </CardActionArea>

                    {originalPrice !== null && discountedPrice !== null && promo.product_id && (
                      <Stack
                        direction="row"
                        justifyContent="space-between"
                        alignItems="center"
                        sx={{ px: 2, pb: 2, pt: 0.5 }}
                      >
                        <Stack direction="row" spacing={1} alignItems="baseline">
                          <Typography variant="h6" color="primary.main" fontWeight={800}>
                            ${discountedPrice.toFixed(2)}
                          </Typography>
                          <Typography
                            variant="body2"
                            color="text.secondary"
                            sx={{ textDecoration: 'line-through' }}
                          >
                            ${originalPrice.toFixed(2)}
                          </Typography>
                        </Stack>
                        <Stack direction="row" spacing={1}>
                          <Button size="small" variant="outlined" onClick={() => setActivePromo(promo)}>
                            Details
                          </Button>
                          <Button
                            size="small"
                            variant="contained"
                            color="primary"
                            disabled={(promo.product_stock ?? 0) <= 0}
                            onClick={() => {
                              dispatch(
                                addToCart({
                                  id: promo.product_id!,
                                  name: promo.product_name!,
                                  description: promo.description,
                                  image_url: promo.product_image ?? promo.banner_url,
                                  price: discountedPrice,
                                  stock: promo.product_stock ?? 0,
                                  category_id: null,
                                }),
                              );
                              dispatch(setCartDrawerOpen(true));
                              dispatch(showSnackbar({ message: `Added "${promo.product_name}" to cart` }));
                            }}
                          >
                            Add Deal
                          </Button>
                        </Stack>
                      </Stack>
                    )}
                  </Card>
                </Grid2>
              );
            })}
          </Grid2>
        </Box>
      )}

      {/* Visual Department Showcase (Photo Cards — No Horizontal Scroll Clutter) */}
      {categories.length > 0 && (
        <Box mb={5.5}>
          <Stack direction="row" justifyContent="space-between" alignItems="center" mb={2}>
            <Typography variant="h5" fontWeight={800}>
              Shop by Department
            </Typography>
            <Button component={RouterLink} to="/catalog" endIcon={<ChevronRightIcon />}>
              All Filters
            </Button>
          </Stack>

          <Grid2 container spacing={1.75}>
            {categories.slice(0, 10).map((cat) => (
              <Grid2 key={cat.id} size={{ xs: 6, sm: 4, md: 2.4 }}>
                <ButtonBase
                  onClick={() => navigate(`/catalog?category=${cat.id}`)}
                  sx={{
                    width: '100%',
                    p: 1.25,
                    borderRadius: 2.5,
                    bgcolor: 'background.paper',
                    border: '1px solid',
                    borderColor: 'divider',
                    display: 'flex',
                    alignItems: 'center',
                    gap: 1.5,
                    textAlign: 'left',
                    transition: 'transform 0.18s ease, border-color 0.18s ease',
                    '&:hover': {
                      transform: 'translateY(-2px)',
                      borderColor: 'primary.main',
                    },
                  }}
                >
                  <Box
                    component="img"
                    src={cat.sample_image || FALLBACK_IMG}
                    alt={cat.name}
                    sx={{ width: 48, height: 48, borderRadius: 2, objectFit: 'cover', flexShrink: 0 }}
                  />
                  <Box sx={{ minWidth: 0 }}>
                    <Typography variant="body2" fontWeight={700} noWrap>
                      {cat.name}
                    </Typography>
                    <Typography variant="caption" color="text.secondary" display="block">
                      {cat.min_price ? `From $${Number(cat.min_price).toFixed(0)}` : 'Explore'}
                    </Typography>
                  </Box>
                </ButtonBase>
              </Grid2>
            ))}
          </Grid2>
        </Box>
      )}

      {/* Curated Marketplace Discovery Tabs + Clean Product Grid */}
      <Box mb={6}>
        <Stack
          direction={{ xs: 'column', md: 'row' }}
          justifyContent="space-between"
          alignItems={{ md: 'center' }}
          spacing={1.5}
          mb={2.5}
        >
          <Typography variant="h5" fontWeight={800}>
            Discover Products
          </Typography>

          <Tabs
            value={feedTab}
            onChange={(_e, val: FeedTab) => {
              setFeedTab(val);
              setVisibleCount(12);
            }}
            variant="scrollable"
            scrollButtons="auto"
          >
            <Tab
              value="popular"
              icon={<WhatshotOutlinedIcon fontSize="small" />}
              iconPosition="start"
              label="Best Sellers"
            />
            <Tab
              value="rated"
              icon={<StarRoundedIcon fontSize="small" />}
              iconPosition="start"
              label="Top Rated"
            />
            <Tab
              value="deals"
              icon={<LocalOfferOutlinedIcon fontSize="small" />}
              iconPosition="start"
              label="On Sale"
            />
            <Tab
              value="under75"
              icon={<BoltOutlinedIcon fontSize="small" />}
              iconPosition="start"
              label="Under $75"
            />
            <Tab
              value="new"
              icon={<FiberNewOutlinedIcon fontSize="small" />}
              iconPosition="start"
              label="New Arrivals"
            />
          </Tabs>
        </Stack>

        {isLoading && (
          <Box display="flex" justifyContent="center" py={8}>
            <CircularProgress />
          </Box>
        )}
        {isError && <Alert severity="error">Could not load products. Is the backend running?</Alert>}

        <Grid2 container spacing={2.5}>
          {displayedProducts.map((product) => (
            <Grid2 key={product.id} size={{ xs: 12, sm: 6, md: 4, lg: 3 }}>
              <ProductCard product={product} discount={discounts.get(product.id) ?? 0} />
            </Grid2>
          ))}
        </Grid2>

        <Stack direction="row" justifyContent="center" spacing={2} mt={4}>
          {visibleCount < feedProducts.length && (
            <Button
              variant="outlined"
              size="large"
              onClick={() => setVisibleCount((prev) => prev + 12)}
            >
              Show More ({feedProducts.length - visibleCount} remaining)
            </Button>
          )}
          <Button
            variant="contained"
            size="large"
            endIcon={<ArrowForwardIcon />}
            component={RouterLink}
            to="/catalog"
          >
            Filter All Products
          </Button>
        </Stack>
      </Box>

      {/* Calm 4-Item Recently Viewed Grid */}
      {recentProducts.length > 0 && (
        <Box>
          <Typography variant="h6" fontWeight={800} mb={2}>
            Recently Viewed
          </Typography>
          <Grid2 container spacing={2.5}>
            {recentProducts.slice(0, 4).map((product) => (
              <Grid2 key={product.id} size={{ xs: 12, sm: 6, md: 3 }}>
                <ProductCard product={product} discount={discounts.get(product.id) ?? 0} />
              </Grid2>
            ))}
          </Grid2>
        </Box>
      )}

      <PromotionDetailDialog promo={activePromo} onClose={() => setActivePromo(null)} />
    </Box>
  );
}
