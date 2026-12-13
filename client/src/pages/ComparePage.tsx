import AddShoppingCartIcon from '@mui/icons-material/AddShoppingCart';
import CompareArrowsIcon from '@mui/icons-material/CompareArrows';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutline';
import DeleteSweepOutlinedIcon from '@mui/icons-material/DeleteSweepOutlined';
import {
  Alert,
  Box,
  Button,
  Card,
  Chip,
  CircularProgress,
  IconButton,
  Rating,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Typography,
} from '@mui/material';
import { Link as RouterLink } from 'react-router-dom';
import { usePromoDiscounts } from '../hooks/usePromoDiscounts';
import { addToCart, setCartDrawerOpen } from '../store/cartSlice';
import { clearCompare, toggleCompare } from '../store/compareSlice';
import { useGetProductsQuery } from '../store/shopApi';
import { useAppDispatch, useAppSelector } from '../store/store';
import { showSnackbar } from '../store/uiSlice';

const FALLBACK_IMG =
  'https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=600&q=80';

export function ComparePage() {
  const dispatch = useAppDispatch();
  const ids = useAppSelector((s) => s.compare.ids);
  const { data, isLoading } = useGetProductsQuery({ limit: 250 });
  const discounts = usePromoDiscounts();

  const items = (data?.items ?? []).filter((p) => ids.includes(p.id));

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
          <Typography variant="h4">Compare Products ({items.length}/4)</Typography>
          <Typography variant="body2" color="text.secondary">
            Side-by-side comparison of price, discounts, ratings, variants, and availability.
          </Typography>
        </Box>

        {items.length > 0 && (
          <Button
            variant="outlined"
            color="error"
            startIcon={<DeleteSweepOutlinedIcon />}
            onClick={() => dispatch(clearCompare())}
          >
            Clear Comparison
          </Button>
        )}
      </Stack>

      {isLoading && (
        <Box display="flex" justifyContent="center" py={8}>
          <CircularProgress />
        </Box>
      )}

      {!isLoading && items.length === 0 && (
        <Alert
          severity="info"
          icon={<CompareArrowsIcon />}
          action={
            <Button color="inherit" size="small" component={RouterLink} to="/catalog">
              Browse Catalog
            </Button>
          }
        >
          No products selected for comparison. Click the compare icon on up to 4 product cards.
        </Alert>
      )}

      {items.length > 0 && (
        <Card>
          <TableContainer>
            <Table>
              <TableHead>
                <TableRow>
                  <TableCell sx={{ width: 150, fontWeight: 700 }}>Feature</TableCell>
                  {items.map((p) => (
                    <TableCell key={p.id} sx={{ minWidth: 220 }}>
                      <Stack spacing={1}>
                        <Stack direction="row" justifyContent="space-between" alignItems="flex-start">
                          <Typography
                            variant="subtitle1"
                            fontWeight={700}
                            component={RouterLink}
                            to={`/products/${p.id}`}
                            sx={{ color: 'text.primary', textDecoration: 'none' }}
                          >
                            {p.name}
                          </Typography>
                          <IconButton
                            size="small"
                            color="error"
                            onClick={() => dispatch(toggleCompare(p.id))}
                          >
                            <DeleteOutlineIcon fontSize="small" />
                          </IconButton>
                        </Stack>
                        <Box
                          component="img"
                          src={p.image_url || FALLBACK_IMG}
                          alt={p.name}
                          sx={{ width: '100%', height: 140, objectFit: 'cover', borderRadius: 2 }}
                        />
                      </Stack>
                    </TableCell>
                  ))}
                </TableRow>
              </TableHead>
              <TableBody>
                <TableRow>
                  <TableCell sx={{ fontWeight: 700 }}>Price</TableCell>
                  {items.map((p) => {
                    const disc = discounts.get(p.id) ?? 0;
                    const orig = Number(p.price);
                    const fin = disc > 0 ? Number((orig * (1 - disc / 100)).toFixed(2)) : orig;
                    return (
                      <TableCell key={p.id}>
                        <Stack direction="row" spacing={1} alignItems="baseline">
                          <Typography variant="h6" color="primary.main" fontWeight={800}>
                            ${fin.toFixed(2)}
                          </Typography>
                          {disc > 0 && (
                            <Typography
                              variant="body2"
                              color="text.secondary"
                              sx={{ textDecoration: 'line-through' }}
                            >
                              ${orig.toFixed(2)}
                            </Typography>
                          )}
                        </Stack>
                      </TableCell>
                    );
                  })}
                </TableRow>

                <TableRow>
                  <TableCell sx={{ fontWeight: 700 }}>Category</TableCell>
                  {items.map((p) => (
                    <TableCell key={p.id}>{p.category_name ?? 'Uncategorized'}</TableCell>
                  ))}
                </TableRow>

                <TableRow>
                  <TableCell sx={{ fontWeight: 700 }}>Rating</TableCell>
                  {items.map((p) => (
                    <TableCell key={p.id}>
                      <Stack direction="row" spacing={0.75} alignItems="center">
                        <Rating value={Number(p.avg_rating ?? 0)} precision={0.5} readOnly size="small" />
                        <Typography variant="caption" color="text.secondary">
                          ({p.review_count ?? 0})
                        </Typography>
                      </Stack>
                    </TableCell>
                  ))}
                </TableRow>

                <TableRow>
                  <TableCell sx={{ fontWeight: 700 }}>Availability</TableCell>
                  {items.map((p) => (
                    <TableCell key={p.id}>
                      {p.stock === 0 ? (
                        <Chip size="small" label="Out of Stock" color="error" />
                      ) : p.stock < 5 ? (
                        <Chip
                          size="small"
                          label={`Only ${p.stock} left!`}
                          sx={{ bgcolor: 'rgba(245, 158, 11, 0.18)', color: '#f59e0b', fontWeight: 700 }}
                        />
                      ) : (
                        <Chip size="small" label="In Stock" color="success" variant="outlined" />
                      )}
                    </TableCell>
                  ))}
                </TableRow>

                <TableRow>
                  <TableCell sx={{ fontWeight: 700 }}>Color / Size</TableCell>
                  {items.map((p) => (
                    <TableCell key={p.id}>
                      {[p.color, p.size ? `Size ${p.size}` : null].filter(Boolean).join(' • ') || 'Standard'}
                    </TableCell>
                  ))}
                </TableRow>

                <TableRow>
                  <TableCell sx={{ fontWeight: 700 }}>Description</TableCell>
                  {items.map((p) => (
                    <TableCell key={p.id}>
                      <Typography variant="body2" color="text.secondary">
                        {p.description || '—'}
                      </Typography>
                    </TableCell>
                  ))}
                </TableRow>

                <TableRow>
                  <TableCell sx={{ fontWeight: 700 }}>Action</TableCell>
                  {items.map((p) => {
                    const disc = discounts.get(p.id) ?? 0;
                    const fin =
                      disc > 0
                        ? Number((Number(p.price) * (1 - disc / 100)).toFixed(2))
                        : Number(p.price);
                    return (
                      <TableCell key={p.id}>
                        <Button
                          variant="contained"
                          fullWidth
                          startIcon={<AddShoppingCartIcon />}
                          disabled={p.stock <= 0}
                          onClick={() => {
                            dispatch(addToCart({ ...p, price: fin }));
                            dispatch(setCartDrawerOpen(true));
                            dispatch(showSnackbar({ message: `Added "${p.name}" to cart` }));
                          }}
                        >
                          Add to cart
                        </Button>
                      </TableCell>
                    );
                  })}
                </TableRow>
              </TableBody>
            </Table>
          </TableContainer>
        </Card>
      )}
    </Box>
  );
}
