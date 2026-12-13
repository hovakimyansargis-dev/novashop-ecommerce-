import PeopleOutlineIcon from '@mui/icons-material/PeopleOutline';
import SearchIcon from '@mui/icons-material/Search';
import ShoppingCartCheckoutIcon from '@mui/icons-material/ShoppingCartCheckout';
import TrendingUpIcon from '@mui/icons-material/TrendingUp';
import WhatshotOutlinedIcon from '@mui/icons-material/WhatshotOutlined';
import {
  Alert,
  Avatar,
  Box,
  Card,
  CardContent,
  Chip,
  CircularProgress,
  Grid2,
  InputAdornment,
  LinearProgress,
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
import { useGetDemandAnalyticsQuery } from '../store/shopApi';

type TierFilter = 'all' | 'high' | 'mid' | 'in_cart';

export function DemandAdminPage() {
  const { data, isLoading, isError } = useGetDemandAnalyticsQuery(undefined, {
    pollingInterval: 10000,
  });

  const [search, setSearch] = useState('');
  const [tier, setTier] = useState<TierFilter>('all');

  const filteredDemand = useMemo(() => {
    const list = data?.productDemand ?? [];
    return list.filter((item) => {
      if (tier === 'high' && item.demand_percent < 65) return false;
      if (tier === 'mid' && (item.demand_percent < 30 || item.demand_percent >= 65)) return false;
      if (tier === 'in_cart' && item.in_carts_qty <= 0) return false;

      if (search.trim()) {
        const q = search.toLowerCase();
        return (
          item.name.toLowerCase().includes(q) ||
          item.category_name.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [data, tier, search]);

  if (isLoading) {
    return (
      <Box display="flex" justifyContent="center" py={8}>
        <CircularProgress />
      </Box>
    );
  }

  if (isError || !data) {
    return <Alert severity="error">Failed to load demand and live cart analytics.</Alert>;
  }

  return (
    <Box>
      <Typography variant="h4" mb={0.5}>
        Demand Index (%) &amp; Live Shopper Carts
      </Typography>
      <Typography variant="body2" color="text.secondary" mb={3}>
        Real-time demand calculated from completed sales + active customer shopping carts (auto-refreshes every 10s).
      </Typography>

      {/* Live Cart Summary KPIs */}
      <Grid2 container spacing={2.5} mb={3}>
        <Grid2 size={{ xs: 12, sm: 4 }}>
          <Card>
            <CardContent>
              <Stack direction="row" justifyContent="space-between" alignItems="center" mb={0.75}>
                <Typography variant="caption" color="text.secondary" fontWeight={700}>
                  ACTIVE SHOPPERS WITH CARTS
                </Typography>
                <PeopleOutlineIcon color="primary" />
              </Stack>
              <Typography variant="h4" fontWeight={800}>
                {data.activeCartsCount}
              </Typography>
              <Typography variant="caption" color="text.secondary">
                Registered customers &amp; guest sessions
              </Typography>
            </CardContent>
          </Card>
        </Grid2>

        <Grid2 size={{ xs: 12, sm: 4 }}>
          <Card>
            <CardContent>
              <Stack direction="row" justifyContent="space-between" alignItems="center" mb={0.75}>
                <Typography variant="caption" color="text.secondary" fontWeight={700}>
                  TOTAL ITEMS IN ACTIVE CARTS
                </Typography>
                <ShoppingCartCheckoutIcon color="secondary" />
              </Stack>
              <Typography variant="h4" fontWeight={800}>
                {data.totalItemsInCarts} pcs
              </Typography>
              <Typography variant="caption" color="text.secondary">
                High-intent units awaiting checkout
              </Typography>
            </CardContent>
          </Card>
        </Grid2>

        <Grid2 size={{ xs: 12, sm: 4 }}>
          <Card>
            <CardContent>
              <Stack direction="row" justifyContent="space-between" alignItems="center" mb={0.75}>
                <Typography variant="caption" color="text.secondary" fontWeight={700}>
                  POTENTIAL CART REVENUE
                </Typography>
                <TrendingUpIcon color="success" />
              </Stack>
              <Typography variant="h4" fontWeight={800} color="success.main">
                ${data.potentialCartValue.toFixed(2)}
              </Typography>
              <Typography variant="caption" color="text.secondary">
                Retail value currently sitting in carts
              </Typography>
            </CardContent>
          </Card>
        </Grid2>
      </Grid2>

      <Grid2 container spacing={2.5} mb={3}>
        {/* Product Demand % Table */}
        <Grid2 size={{ xs: 12, lg: 8 }}>
          <Card sx={{ height: '100%' }}>
            <CardContent>
              <Stack
                direction={{ xs: 'column', sm: 'row' }}
                justifyContent="space-between"
                alignItems={{ sm: 'center' }}
                spacing={1.5}
                mb={2}
              >
                <Stack direction="row" spacing={1} alignItems="center">
                  <WhatshotOutlinedIcon color="error" />
                  <Typography variant="h6">
                    Product Demand Score ({filteredDemand.length})
                  </Typography>
                </Stack>

                <TextField
                  size="small"
                  placeholder="Filter product or category..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  sx={{ minWidth: 230 }}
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
              </Stack>

              <Stack direction="row" spacing={0.75} flexWrap="wrap" useFlexGap mb={2}>
                {[
                  { id: 'all', label: 'All Demanded Items' },
                  { id: 'high', label: 'Hot Demand (≥65%)' },
                  { id: 'mid', label: 'Growing (30–64%)' },
                  { id: 'in_cart', label: 'Currently in Carts' },
                ].map((t) => (
                  <Chip
                    key={t.id}
                    size="small"
                    label={t.label}
                    color={tier === t.id ? 'primary' : 'default'}
                    variant={tier === t.id ? 'filled' : 'outlined'}
                    onClick={() => setTier(t.id as TierFilter)}
                  />
                ))}
              </Stack>

              <TableContainer sx={{ maxHeight: 440 }}>
                <Table size="small" stickyHeader>
                  <TableHead>
                    <TableRow>
                      <TableCell>Product</TableCell>
                      <TableCell align="right">Sold</TableCell>
                      <TableCell align="right">In Carts Now</TableCell>
                      <TableCell align="right">Sell-Through</TableCell>
                      <TableCell sx={{ minWidth: 155 }}>Demand %</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {filteredDemand.map((row) => (
                      <TableRow key={row.product_id} hover>
                        <TableCell>
                          <Typography variant="body2" fontWeight={700}>
                            {row.name}
                          </Typography>
                          <Typography variant="caption" color="text.secondary">
                            {row.category_name} • Stock: {row.stock}
                          </Typography>
                        </TableCell>
                        <TableCell align="right" sx={{ fontWeight: 700 }}>
                          {row.sold_units} pcs
                        </TableCell>
                        <TableCell align="right">
                          {row.in_carts_qty > 0 ? (
                            <Chip
                              size="small"
                              color="secondary"
                              variant="outlined"
                              label={`${row.in_carts_qty} pcs (${row.in_carts_users} ppl)`}
                            />
                          ) : (
                            '0'
                          )}
                        </TableCell>
                        <TableCell align="right">{row.sell_through_percent}%</TableCell>
                        <TableCell>
                          <Stack spacing={0.5}>
                            <Stack direction="row" justifyContent="space-between">
                              <Typography
                                variant="caption"
                                fontWeight={800}
                                color={
                                  row.demand_percent >= 65
                                    ? 'error.main'
                                    : row.demand_percent >= 30
                                      ? 'primary.main'
                                      : 'text.secondary'
                                }
                              >
                                {row.demand_percent}%
                              </Typography>
                              <Typography variant="caption" color="text.secondary">
                                Conv. {row.conversion_percent}%
                              </Typography>
                            </Stack>
                            <LinearProgress
                              variant="determinate"
                              color={row.demand_percent >= 65 ? 'error' : 'primary'}
                              value={row.demand_percent}
                              sx={{ height: 6, borderRadius: 3 }}
                            />
                          </Stack>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </TableContainer>
            </CardContent>
          </Card>
        </Grid2>

        {/* Category Demand Share % */}
        <Grid2 size={{ xs: 12, lg: 4 }}>
          <Card sx={{ height: '100%' }}>
            <CardContent>
              <Typography variant="h6" mb={2}>
                Demand Share by Department (%)
              </Typography>
              <Stack spacing={1.5}>
                {data.categoryDemand.slice(0, 10).map((cat) => (
                  <Box key={cat.category_name}>
                    <Stack direction="row" justifyContent="space-between" mb={0.5}>
                      <Typography variant="body2" fontWeight={600} noWrap sx={{ maxWidth: '58%' }}>
                        {cat.category_name}
                      </Typography>
                      <Typography variant="caption" fontWeight={700}>
                        {cat.demand_share_percent}% ({cat.sold_units} sold • {cat.in_carts_qty} cart)
                      </Typography>
                    </Stack>
                    <LinearProgress
                      variant="determinate"
                      value={Math.min(100, cat.demand_share_percent * 2.5)}
                      sx={{ height: 6, borderRadius: 3 }}
                    />
                  </Box>
                ))}
              </Stack>
            </CardContent>
          </Card>
        </Grid2>
      </Grid2>

      {/* Live Feed: Who Added What & How Many to Cart */}
      <Card>
        <CardContent>
          <Typography variant="h6" mb={0.5}>
            Live Customer Cart Activity ({data.liveCartEntries.length})
          </Typography>
          <Typography variant="body2" color="text.secondary" mb={2}>
            See who currently has products in their cart, what they added, how many units, and when.
          </Typography>

          <TableContainer>
            <Table size="small">
              <TableHead>
                <TableRow>
                  <TableCell>Shopper</TableCell>
                  <TableCell>Product in Cart</TableCell>
                  <TableCell align="right">How Many</TableCell>
                  <TableCell align="right">Unit Price</TableCell>
                  <TableCell align="right">Cart Line Value</TableCell>
                  <TableCell>Updated At</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {data.liveCartEntries.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={6} align="center" sx={{ py: 4, color: 'text.secondary' }}>
                      No active shopping carts at the moment.
                    </TableCell>
                  </TableRow>
                ) : (
                  data.liveCartEntries.map((entry) => (
                    <TableRow key={entry.id} hover>
                      <TableCell>
                        <Typography variant="body2" fontWeight={700}>
                          {entry.customer_name}
                        </Typography>
                        {entry.customer_email && (
                          <Typography variant="caption" color="text.secondary">
                            {entry.customer_email}
                          </Typography>
                        )}
                      </TableCell>
                      <TableCell>
                        <Stack direction="row" spacing={1.25} alignItems="center">
                          <Avatar
                            variant="rounded"
                            src={entry.product_image ?? undefined}
                            sx={{ width: 32, height: 32 }}
                          />
                          <Typography variant="body2" fontWeight={600}>
                            {entry.product_name}
                          </Typography>
                        </Stack>
                      </TableCell>
                      <TableCell align="right" sx={{ fontWeight: 700 }}>
                        {entry.quantity} pcs
                      </TableCell>
                      <TableCell align="right">${entry.product_price.toFixed(2)}</TableCell>
                      <TableCell align="right" sx={{ fontWeight: 700, color: 'primary.main' }}>
                        ${(entry.product_price * entry.quantity).toFixed(2)}
                      </TableCell>
                      <TableCell>{new Date(entry.updated_at).toLocaleString()}</TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </TableContainer>
        </CardContent>
      </Card>
    </Box>
  );
}
