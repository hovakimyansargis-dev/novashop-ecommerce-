import AddShoppingCartIcon from '@mui/icons-material/AddShoppingCart';
import InfoOutlinedIcon from '@mui/icons-material/InfoOutlined';
import LocalOfferOutlinedIcon from '@mui/icons-material/LocalOfferOutlined';
import SearchIcon from '@mui/icons-material/Search';
import TimerOutlinedIcon from '@mui/icons-material/TimerOutlined';
import {
  Alert,
  Box,
  Breadcrumbs,
  Button,
  Card,
  CardActionArea,
  CardActions,
  CardContent,
  CardMedia,
  Chip,
  CircularProgress,
  FormControl,
  Grid2,
  InputAdornment,
  InputLabel,
  Link,
  MenuItem,
  Select,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import { useMemo, useState } from 'react';
import { Link as RouterLink } from 'react-router-dom';
import { PromotionDetailDialog } from '../components/PromotionDetailDialog';
import { addToCart, setCartDrawerOpen } from '../store/cartSlice';
import { useGetPromotionsQuery } from '../store/shopApi';
import { useAppDispatch } from '../store/store';
import { showSnackbar } from '../store/uiSlice';
import { Promotion } from '../types/shop';

const FALLBACK_BANNER =
  'https://images.unsplash.com/photo-1607082348824-0a96f2a4b9da?auto=format&fit=crop&w=900&q=80';

function getDaysLeft(endsAt: string | null): number | null {
  if (!endsAt) return null;
  const diff = new Date(endsAt).getTime() - Date.now();
  return Math.max(0, Math.ceil(diff / (1000 * 60 * 60 * 24)));
}

type PromoSort = 'discount_desc' | 'savings_desc' | 'price_asc' | 'ending_asc';

export function PromosPage() {
  const dispatch = useAppDispatch();
  const { data: promotions = [], isLoading, isError } = useGetPromotionsQuery();
  const [activePromo, setActivePromo] = useState<Promotion | null>(null);

  const [search, setSearch] = useState('');
  const [minDiscount, setMinDiscount] = useState<number>(0);
  const [endingSoonOnly, setEndingSoonOnly] = useState(false);
  const [inStockOnly, setInStockOnly] = useState(false);
  const [sortBy, setSortBy] = useState<PromoSort>('discount_desc');

  const filteredPromos = useMemo(() => {
    const list = promotions.filter((pr) => {
      if (pr.discount_percent < minDiscount) return false;
      const days = getDaysLeft(pr.ends_at);
      if (endingSoonOnly && (days === null || days > 12)) return false;
      if (inStockOnly && pr.product_id && (pr.product_stock ?? 0) <= 0) return false;

      if (search.trim()) {
        const q = search.toLowerCase();
        return (
          pr.title.toLowerCase().includes(q) ||
          (pr.product_name ?? '').toLowerCase().includes(q) ||
          (pr.description ?? '').toLowerCase().includes(q)
        );
      }
      return true;
    });

    return [...list].sort((a, b) => {
      const aOrig = Number(a.product_price ?? 0);
      const bOrig = Number(b.product_price ?? 0);
      const aSave = (aOrig * a.discount_percent) / 100;
      const bSave = (bOrig * b.discount_percent) / 100;
      const aFinal = aOrig - aSave;
      const bFinal = bOrig - bSave;

      switch (sortBy) {
        case 'savings_desc':
          return bSave - aSave;
        case 'price_asc':
          return aFinal - bFinal;
        case 'ending_asc':
          return (getDaysLeft(a.ends_at) ?? 999) - (getDaysLeft(b.ends_at) ?? 999);
        default:
          return b.discount_percent - a.discount_percent;
      }
    });
  }, [promotions, minDiscount, endingSoonOnly, inStockOnly, search, sortBy]);

  return (
    <Box>
      <Breadcrumbs sx={{ mb: 2 }}>
        <Link component={RouterLink} to="/" underline="hover" color="text.secondary">
          Home
        </Link>
        <Typography color="primary.main" fontWeight={600}>
          Promotions
        </Typography>
      </Breadcrumbs>

      <Stack
        direction={{ xs: 'column', md: 'row' }}
        justifyContent="space-between"
        alignItems={{ md: 'center' }}
        spacing={2}
        mb={2.5}
      >
        <Box>
          <Stack direction="row" alignItems="center" spacing={1.25} mb={0.5}>
            <LocalOfferOutlinedIcon sx={{ color: '#ef4444', fontSize: 30 }} />
            <Typography variant="h4">
              Promotions &amp; Special Offers ({filteredPromos.length})
            </Typography>
          </Stack>
          <Typography variant="body2" color="text.secondary">
            Filter deals by discount percentage or urgency, and click any card to see why it&apos;s worth buying.
          </Typography>
        </Box>

        <FormControl size="small" sx={{ minWidth: 215 }}>
          <InputLabel>Sort Deals</InputLabel>
          <Select
            label="Sort Deals"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as PromoSort)}
          >
            <MenuItem value="discount_desc">Biggest Discount (%)</MenuItem>
            <MenuItem value="savings_desc">Highest Dollar Savings ($)</MenuItem>
            <MenuItem value="price_asc">Lowest Deal Price</MenuItem>
            <MenuItem value="ending_asc">Ending Soonest</MenuItem>
          </Select>
        </FormControl>
      </Stack>

      {/* Promotion Filter Bar */}
      <Card sx={{ p: 2, mb: 3.5 }}>
        <Stack direction={{ xs: 'column', md: 'row' }} spacing={2} alignItems={{ md: 'center' }}>
          <TextField
            size="small"
            placeholder="Search deals or product names..."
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

          <Stack direction="row" spacing={0.75} flexWrap="wrap" useFlexGap>
            {[
              { val: 0, label: 'All Discounts' },
              { val: 15, label: '15%+ Off' },
              { val: 20, label: '20%+ Off' },
              { val: 25, label: '25%+ Off' },
            ].map((opt) => (
              <Chip
                key={opt.val}
                size="small"
                label={opt.label}
                color={minDiscount === opt.val ? 'error' : 'default'}
                variant={minDiscount === opt.val ? 'filled' : 'outlined'}
                onClick={() => setMinDiscount(opt.val)}
              />
            ))}
            <Chip
              size="small"
              icon={<TimerOutlinedIcon sx={{ fontSize: 15 }} />}
              label="Ending Soon"
              color={endingSoonOnly ? 'primary' : 'default'}
              variant={endingSoonOnly ? 'filled' : 'outlined'}
              onClick={() => setEndingSoonOnly((v) => !v)}
            />
            <Chip
              size="small"
              label="In Stock Only"
              color={inStockOnly ? 'success' : 'default'}
              variant={inStockOnly ? 'filled' : 'outlined'}
              onClick={() => setInStockOnly((v) => !v)}
            />
          </Stack>
        </Stack>
      </Card>

      {isLoading && (
        <Box display="flex" justifyContent="center" py={8}>
          <CircularProgress />
        </Box>
      )}
      {isError && <Alert severity="error">Could not load promotions.</Alert>}
      {!isLoading && !isError && filteredPromos.length === 0 && (
        <Alert severity="info">No promotions matched your selected filters.</Alert>
      )}

      <Grid2 container spacing={3}>
        {filteredPromos.map((promo) => {
          const daysLeft = getDaysLeft(promo.ends_at);
          const originalPrice = promo.product_price ? Number(promo.product_price) : null;
          const discountedPrice =
            originalPrice !== null
              ? Number((originalPrice * (1 - promo.discount_percent / 100)).toFixed(2))
              : null;

          return (
            <Grid2 key={promo.id} size={{ xs: 12, sm: 6, md: 4 }}>
              <Card
                sx={{
                  height: '100%',
                  display: 'flex',
                  flexDirection: 'column',
                  '&:hover': {
                    transform: 'translateY(-4px)',
                    borderColor: 'primary.main',
                  },
                }}
              >
                <CardActionArea
                  onClick={() => setActivePromo(promo)}
                  sx={{ flexGrow: 1, display: 'flex', flexDirection: 'column', alignItems: 'stretch' }}
                >
                  <Box sx={{ position: 'relative' }}>
                    <CardMedia
                      component="img"
                      height="210"
                      image={promo.banner_url || promo.product_image || FALLBACK_BANNER}
                      alt={promo.title}
                      sx={{ objectFit: 'cover' }}
                    />
                    {promo.discount_percent > 0 && (
                      <Chip
                        label={`-${promo.discount_percent}%`}
                        color="error"
                        size="small"
                        sx={{ position: 'absolute', top: 12, left: 12, fontWeight: 800 }}
                      />
                    )}
                    {daysLeft !== null && (
                      <Chip
                        icon={<TimerOutlinedIcon sx={{ fontSize: 16 }} />}
                        label={`${daysLeft} days left`}
                        size="small"
                        sx={{
                          position: 'absolute',
                          top: 12,
                          right: 12,
                          bgcolor: 'rgba(6, 19, 31, 0.85)',
                          color: '#22d3ee',
                        }}
                      />
                    )}
                  </Box>

                  <CardContent sx={{ flexGrow: 1 }}>
                    <Typography variant="h6" gutterBottom>
                      {promo.title}
                    </Typography>
                    {promo.product_name && (
                      <Typography variant="caption" color="primary.main" fontWeight={700} display="block" mb={0.75}>
                        {promo.product_name}
                      </Typography>
                    )}
                    <Typography variant="body2" color="text.secondary" mb={2}>
                      {promo.description || 'Special discounted offer while supplies last.'}
                    </Typography>

                    {originalPrice !== null && discountedPrice !== null && (
                      <Stack direction="row" spacing={1.5} alignItems="baseline">
                        <Typography variant="h5" color="primary.main" fontWeight={800}>
                          ${discountedPrice.toFixed(2)}
                        </Typography>
                        <Typography
                          variant="body1"
                          color="text.secondary"
                          sx={{ textDecoration: 'line-through' }}
                        >
                          ${originalPrice.toFixed(2)}
                        </Typography>
                        <Chip
                          size="small"
                          color="success"
                          variant="outlined"
                          label={`Save $${(originalPrice - discountedPrice).toFixed(2)}`}
                        />
                      </Stack>
                    )}
                  </CardContent>
                </CardActionArea>

                <CardActions sx={{ px: 2, pb: 2, gap: 1 }}>
                  <Button
                    variant="outlined"
                    startIcon={<InfoOutlinedIcon />}
                    onClick={() => setActivePromo(promo)}
                  >
                    Why Buy
                  </Button>
                  {promo.product_id && promo.product_name && (
                    <Button
                      fullWidth
                      variant="contained"
                      startIcon={<AddShoppingCartIcon />}
                      disabled={(promo.product_stock ?? 0) <= 0}
                      onClick={() => {
                        dispatch(
                          addToCart({
                            id: promo.product_id!,
                            name: promo.product_name!,
                            description: promo.description,
                            image_url: promo.product_image ?? promo.banner_url,
                            price: discountedPrice ?? originalPrice ?? 0,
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
                  )}
                </CardActions>
              </Card>
            </Grid2>
          );
        })}
      </Grid2>

      <PromotionDetailDialog promo={activePromo} onClose={() => setActivePromo(null)} />
    </Box>
  );
}
