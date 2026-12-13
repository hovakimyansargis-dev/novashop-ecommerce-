import LocalOfferOutlinedIcon from '@mui/icons-material/LocalOfferOutlined';
import SearchIcon from '@mui/icons-material/Search';
import StarRoundedIcon from '@mui/icons-material/StarRounded';
import {
  Alert,
  Box,
  Button,
  Card,
  Chip,
  CircularProgress,
  Divider,
  FormControl,
  FormControlLabel,
  Grid2,
  InputAdornment,
  InputLabel,
  MenuItem,
  Pagination,
  Select,
  Slider,
  Stack,
  Switch,
  TextField,
  Typography,
} from '@mui/material';
import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { ProductCard } from '../components/ProductCard';
import { usePromoDiscounts } from '../hooks/usePromoDiscounts';
import {
  useGetCategoriesQuery,
  useGetProductFacetsQuery,
  useGetProductsQuery,
} from '../store/shopApi';

const PAGE_SIZE = 12;

type SortKey =
  | 'popular:desc'
  | 'rating:desc'
  | 'id:desc'
  | 'price:asc'
  | 'price:desc'
  | 'name:asc';

export function CatalogPage() {
  const [params, setParams] = useSearchParams();

  const categoryId = params.get('category') ? Number(params.get('category')) : undefined;
  const q = params.get('q') ?? '';
  const colors = params.getAll('color');
  const sizes = params.getAll('size');
  const minParam = params.get('min');
  const maxParam = params.get('max');
  const minRating = params.get('rating') ? Number(params.get('rating')) : undefined;
  const onSale = params.get('sale') === '1';
  const inStock = params.get('stock') === '1';
  const sort = (params.get('sort') as SortKey) ?? 'popular:desc';
  const page = Math.max(1, Number(params.get('page') ?? 1));
  const [sortBy, sortOrder] = sort.split(':') as [
    'id' | 'price' | 'name' | 'popular' | 'rating',
    'asc' | 'desc',
  ];

  const { data: categories = [] } = useGetCategoriesQuery();
  const { data: facets } = useGetProductFacetsQuery({ categoryId });
  const discounts = usePromoDiscounts();

  const { data, isLoading, isError } = useGetProductsQuery({
    categoryId,
    search: q || undefined,
    minPrice: minParam ? Number(minParam) : undefined,
    maxPrice: maxParam ? Number(maxParam) : undefined,
    colors,
    sizes,
    minRating,
    onSale,
    inStock,
    page,
    limit: PAGE_SIZE,
    sortBy,
    sortOrder,
  });

  const priceFloor = facets?.minPrice ?? 0;
  const priceCeil = Math.max(facets?.maxPrice ?? 0, priceFloor + 1);
  const [range, setRange] = useState<[number, number]>([priceFloor, priceCeil]);
  const [searchDraft, setSearchDraft] = useState(q);

  useEffect(() => {
    setRange([
      minParam ? Number(minParam) : priceFloor,
      maxParam ? Number(maxParam) : priceCeil,
    ]);
  }, [minParam, maxParam, priceFloor, priceCeil]);

  useEffect(() => setSearchDraft(q), [q]);

  const update = (mutate: (next: URLSearchParams) => void, keepPage = false) => {
    const next = new URLSearchParams(params);
    mutate(next);
    if (!keepPage) next.delete('page');
    setParams(next);
  };

  const toggleMulti = (key: 'color' | 'size', value: string) => {
    update((next) => {
      const current = next.getAll(key);
      next.delete(key);
      const updated = current.includes(value)
        ? current.filter((v) => v !== value)
        : [...current, value];
      updated.forEach((v) => next.append(key, v));
    });
  };

  const commitPrice = (value: [number, number]) => {
    update((next) => {
      if (value[0] <= priceFloor) next.delete('min');
      else next.set('min', String(value[0]));
      if (value[1] >= priceCeil) next.delete('max');
      else next.set('max', String(value[1]));
    });
  };

  const applyQuickPrice = (min: number | null, max: number | null) => {
    update((next) => {
      if (min === null) next.delete('min');
      else next.set('min', String(min));
      if (max === null) next.delete('max');
      else next.set('max', String(max));
    });
  };

  const hasFilters =
    Boolean(q) ||
    colors.length > 0 ||
    sizes.length > 0 ||
    Boolean(minParam) ||
    Boolean(maxParam) ||
    Boolean(minRating) ||
    onSale ||
    inStock;

  const activeCategory = categories.find((c) => c.id === categoryId);
  const products = data?.items ?? [];

  return (
    <Box>
      <Stack
        direction={{ xs: 'column', md: 'row' }}
        justifyContent="space-between"
        alignItems={{ md: 'center' }}
        spacing={2}
        mb={2.5}
      >
        <Box>
          <Typography variant="h4">{activeCategory?.name ?? 'All Products'}</Typography>
          <Typography variant="body2" color="text.secondary">
            {data ? `${data.total} products matched` : 'Loading products...'}
          </Typography>
        </Box>

        <FormControl size="small" sx={{ minWidth: 225 }}>
          <InputLabel>Sort by</InputLabel>
          <Select
            label="Sort by"
            value={sort}
            onChange={(e) => update((next) => next.set('sort', e.target.value))}
          >
            <MenuItem value="popular:desc">Best Selling (Popular)</MenuItem>
            <MenuItem value="rating:desc">Customer Rating (High → Low)</MenuItem>
            <MenuItem value="id:desc">Newest Arrivals</MenuItem>
            <MenuItem value="price:asc">Price: Low to High</MenuItem>
            <MenuItem value="price:desc">Price: High to Low</MenuItem>
            <MenuItem value="name:asc">Name: A to Z</MenuItem>
          </Select>
        </FormControl>
      </Stack>

      {/* Active Filter Chips Bar */}
      {hasFilters && (
        <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap mb={2.5} alignItems="center">
          <Typography variant="caption" color="text.secondary" fontWeight={700}>
            ACTIVE FILTERS:
          </Typography>
          {q && (
            <Chip
              size="small"
              label={`Search: "${q}"`}
              onDelete={() => update((n) => n.delete('q'))}
            />
          )}
          {onSale && (
            <Chip
              size="small"
              color="error"
              label="% On Sale"
              onDelete={() => update((n) => n.delete('sale'))}
            />
          )}
          {minRating && (
            <Chip
              size="small"
              color="primary"
              label={`${minRating}★ & Up`}
              onDelete={() => update((n) => n.delete('rating'))}
            />
          )}
          {(minParam || maxParam) && (
            <Chip
              size="small"
              label={`Price: $${minParam ?? priceFloor} – $${maxParam ?? priceCeil}`}
              onDelete={() =>
                update((n) => {
                  n.delete('min');
                  n.delete('max');
                })
              }
            />
          )}
          {colors.map((c) => (
            <Chip
              key={c}
              size="small"
              label={`Color: ${c}`}
              onDelete={() => toggleMulti('color', c)}
            />
          ))}
          {sizes.map((s) => (
            <Chip
              key={s}
              size="small"
              label={`Size: ${s}`}
              onDelete={() => toggleMulti('size', s)}
            />
          ))}
          {inStock && (
            <Chip
              size="small"
              label="In Stock Only"
              onDelete={() => update((n) => n.delete('stock'))}
            />
          )}
          <Button
            size="small"
            onClick={() =>
              update((next) => {
                ['q', 'color', 'size', 'min', 'max', 'rating', 'sale', 'stock'].forEach((k) =>
                  next.delete(k),
                );
              })
            }
          >
            Reset All
          </Button>
        </Stack>
      )}

      <Grid2 container spacing={3}>
        {/* Marketplace Filter Sidebar */}
        <Grid2 size={{ xs: 12, md: 3 }}>
          <Card sx={{ p: 2.5, position: { md: 'sticky' }, top: { md: 90 } }}>
            <Stack spacing={2.25}>
              <Box
                component="form"
                onSubmit={(e) => {
                  e.preventDefault();
                  update((next) => {
                    if (searchDraft.trim()) next.set('q', searchDraft.trim());
                    else next.delete('q');
                  });
                }}
              >
                <TextField
                  size="small"
                  fullWidth
                  placeholder="Filter by keyword..."
                  value={searchDraft}
                  onChange={(e) => setSearchDraft(e.target.value)}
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
              </Box>

              <FormControl size="small" fullWidth>
                <InputLabel>Department</InputLabel>
                <Select
                  label="Department"
                  value={categoryId ?? ''}
                  onChange={(e) =>
                    update((next) => {
                      next.delete('color');
                      next.delete('size');
                      next.delete('min');
                      next.delete('max');
                      if (e.target.value === '') next.delete('category');
                      else next.set('category', String(e.target.value));
                    })
                  }
                >
                  <MenuItem value="">All Departments ({categories.length})</MenuItem>
                  {categories.map((c) => (
                    <MenuItem key={c.id} value={c.id}>
                      {c.name} ({c.product_count ?? 0})
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>

              <Stack spacing={0.25}>
                <FormControlLabel
                  control={
                    <Switch
                      size="small"
                      color="error"
                      checked={onSale}
                      onChange={(e) =>
                        update((next) => {
                          if (e.target.checked) next.set('sale', '1');
                          else next.delete('sale');
                        })
                      }
                    />
                  }
                  label={
                    <Stack direction="row" spacing={0.5} alignItems="center">
                      <LocalOfferOutlinedIcon fontSize="small" color="error" />
                      <Typography variant="body2" fontWeight={600}>
                        Special Deals Only
                      </Typography>
                    </Stack>
                  }
                />

                <FormControlLabel
                  control={
                    <Switch
                      size="small"
                      checked={inStock}
                      onChange={(e) =>
                        update((next) => {
                          if (e.target.checked) next.set('stock', '1');
                          else next.delete('stock');
                        })
                      }
                    />
                  }
                  label={<Typography variant="body2">In Stock Only</Typography>}
                />
              </Stack>

              <Divider />

              {/* Price Slider + Quick Price Brackets */}
              <Box>
                <Typography variant="subtitle2" fontWeight={700} mb={0.5}>
                  Price Range
                </Typography>
                <Typography variant="body2" color="primary.main" fontWeight={700} mb={1}>
                  ${range[0]} — ${range[1]}
                </Typography>
                <Slider
                  value={range}
                  min={priceFloor}
                  max={priceCeil}
                  onChange={(_e, v) => setRange(v as [number, number])}
                  onChangeCommitted={(_e, v) => commitPrice(v as [number, number])}
                  valueLabelDisplay="auto"
                  disableSwap
                />
                <Stack direction="row" spacing={0.5} flexWrap="wrap" useFlexGap mt={0.5}>
                  {[
                    { label: 'Under $50', min: null, max: 50 },
                    { label: '$50–$150', min: 50, max: 150 },
                    { label: '$150–$400', min: 150, max: 400 },
                    { label: '$400+', min: 400, max: null },
                  ].map((b) => (
                    <Chip
                      key={b.label}
                      size="small"
                      variant="outlined"
                      label={b.label}
                      clickable
                      onClick={() => applyQuickPrice(b.min, b.max)}
                    />
                  ))}
                </Stack>
              </Box>

              {/* Customer Rating Filter */}
              <Box>
                <Typography variant="subtitle2" fontWeight={700} mb={1}>
                  Customer Rating
                </Typography>
                <Stack direction="row" spacing={0.75} flexWrap="wrap" useFlexGap>
                  {[
                    { val: undefined, label: 'Any' },
                    { val: 4, label: '4★ & Up' },
                    { val: 3, label: '3★ & Up' },
                  ].map((opt) => (
                    <Chip
                      key={opt.label}
                      size="small"
                      icon={opt.val ? <StarRoundedIcon sx={{ fontSize: 15 }} /> : undefined}
                      label={opt.label}
                      color={minRating === opt.val ? 'primary' : 'default'}
                      variant={minRating === opt.val ? 'filled' : 'outlined'}
                      onClick={() =>
                        update((next) => {
                          if (opt.val === undefined) next.delete('rating');
                          else next.set('rating', String(opt.val));
                        })
                      }
                    />
                  ))}
                </Stack>
              </Box>

              {facets && facets.colors.length > 0 && (
                <Box>
                  <Typography variant="subtitle2" fontWeight={700} mb={1}>
                    Color
                  </Typography>
                  <Stack direction="row" flexWrap="wrap" useFlexGap gap={0.75}>
                    {facets.colors.map((c) => (
                      <Chip
                        key={c}
                        label={c}
                        size="small"
                        color={colors.includes(c) ? 'primary' : 'default'}
                        variant={colors.includes(c) ? 'filled' : 'outlined'}
                        onClick={() => toggleMulti('color', c)}
                      />
                    ))}
                  </Stack>
                </Box>
              )}

              {facets && facets.sizes.length > 0 && (
                <Box>
                  <Typography variant="subtitle2" fontWeight={700} mb={1}>
                    Size
                  </Typography>
                  <Stack direction="row" flexWrap="wrap" useFlexGap gap={0.75}>
                    {facets.sizes.map((s) => (
                      <Chip
                        key={s}
                        label={s}
                        size="small"
                        color={sizes.includes(s) ? 'primary' : 'default'}
                        variant={sizes.includes(s) ? 'filled' : 'outlined'}
                        onClick={() => toggleMulti('size', s)}
                      />
                    ))}
                  </Stack>
                </Box>
              )}
            </Stack>
          </Card>
        </Grid2>

        {/* Product Results */}
        <Grid2 size={{ xs: 12, md: 9 }}>
          {isLoading && (
            <Box display="flex" justifyContent="center" py={8}>
              <CircularProgress />
            </Box>
          )}
          {isError && <Alert severity="error">Could not load products. Is the backend running?</Alert>}
          {!isLoading && !isError && products.length === 0 && (
            <Alert severity="info">No products match the selected filters.</Alert>
          )}

          <Grid2 container spacing={2.5}>
            {products.map((product) => (
              <Grid2 key={product.id} size={{ xs: 12, sm: 6, lg: 4 }}>
                <ProductCard product={product} discount={discounts.get(product.id) ?? 0} />
              </Grid2>
            ))}
          </Grid2>

          {(data?.totalPages ?? 1) > 1 && (
            <Box display="flex" justifyContent="center" mt={5}>
              <Pagination
                count={data?.totalPages ?? 1}
                page={page}
                color="primary"
                onChange={(_e, val) => {
                  update((next) => next.set('page', String(val)), true);
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
              />
            </Box>
          )}
        </Grid2>
      </Grid2>
    </Box>
  );
}
