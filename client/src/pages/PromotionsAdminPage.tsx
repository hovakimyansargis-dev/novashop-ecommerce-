import AddIcon from '@mui/icons-material/Add';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutline';
import EditOutlinedIcon from '@mui/icons-material/EditOutlined';
import SearchIcon from '@mui/icons-material/Search';
import {
  Alert,
  Box,
  Button,
  Card,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  FormControl,
  FormControlLabel,
  IconButton,
  InputAdornment,
  InputLabel,
  MenuItem,
  Select,
  Stack,
  Switch,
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
import { ConfirmDialog } from '../components/ConfirmDialog';
import {
  useCreatePromotionMutation,
  useDeletePromotionMutation,
  useGetProductsQuery,
  useGetPromotionsQuery,
  useUpdatePromotionMutation,
} from '../store/shopApi';
import { useAppDispatch } from '../store/store';
import { showSnackbar } from '../store/uiSlice';
import { Promotion } from '../types/shop';

export function PromotionsAdminPage() {
  const dispatch = useAppDispatch();
  const { data: promotions = [], isError } = useGetPromotionsQuery({ all: true });
  const { data: productsData } = useGetProductsQuery({ limit: 250 });
  const products = productsData?.items ?? [];

  const [createPromotion] = useCreatePromotionMutation();
  const [updatePromotion] = useUpdatePromotionMutation();
  const [deletePromotion] = useDeletePromotionMutation();

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<Promotion | null>(null);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [bannerUrl, setBannerUrl] = useState('');
  const [discountPercent, setDiscountPercent] = useState('20');
  const [productId, setProductId] = useState<number | ''>('');
  const [startsAt, setStartsAt] = useState('');
  const [endsAt, setEndsAt] = useState('');
  const [isActive, setIsActive] = useState(true);
  const [formError, setFormError] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Promotion | null>(null);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'inactive'>('all');
  const [minDiscount, setMinDiscount] = useState<number>(0);

  const filteredPromotions = useMemo(() => {
    return promotions.filter((pr) => {
      if (statusFilter === 'active' && !pr.is_active) return false;
      if (statusFilter === 'inactive' && pr.is_active) return false;
      if (pr.discount_percent < minDiscount) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        return (
          pr.title.toLowerCase().includes(q) ||
          (pr.product_name ?? '').toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [promotions, statusFilter, minDiscount, search]);

  const openCreate = () => {
    setEditing(null);
    setTitle('');
    setDescription('');
    setBannerUrl('');
    setDiscountPercent('20');
    setProductId('');
    setStartsAt('');
    setEndsAt('');
    setIsActive(true);
    setFormError(null);
    setDialogOpen(true);
  };

  const openEdit = (promo: Promotion) => {
    setEditing(promo);
    setTitle(promo.title);
    setDescription(promo.description ?? '');
    setBannerUrl(promo.banner_url ?? '');
    setDiscountPercent(String(promo.discount_percent));
    setProductId(promo.product_id ?? '');
    setStartsAt(promo.starts_at ?? '');
    setEndsAt(promo.ends_at ?? '');
    setIsActive(promo.is_active);
    setFormError(null);
    setDialogOpen(true);
  };

  const handleSave = async () => {
    if (!title.trim()) {
      setFormError('Promotion title is required.');
      return;
    }
    try {
      const payload = {
        title: title.trim(),
        description: description.trim() || null,
        banner_url: bannerUrl.trim() || null,
        discount_percent: Number(discountPercent) || 0,
        product_id: productId === '' ? null : Number(productId),
        starts_at: startsAt || null,
        ends_at: endsAt || null,
        is_active: isActive,
      };
      if (editing) {
        await updatePromotion({ id: editing.id, data: payload }).unwrap();
        dispatch(showSnackbar({ message: 'Promotion updated' }));
      } else {
        await createPromotion(payload).unwrap();
        dispatch(showSnackbar({ message: 'Promotion created' }));
      }
      setDialogOpen(false);
    } catch (err) {
      const apiErr = err as { data?: { error?: string } };
      setFormError(apiErr?.data?.error ?? 'Failed to save promotion.');
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    await deletePromotion(deleteTarget.id).unwrap();
    dispatch(showSnackbar({ message: `Deleted "${deleteTarget.title}"`, severity: 'info' }));
    setDeleteTarget(null);
  };

  return (
    <Box>
      <Stack direction="row" justifyContent="space-between" alignItems="center" mb={3}>
        <Box>
          <Typography variant="h4">Promotions (Ակցիաներ)</Typography>
          <Typography variant="body2" color="text.secondary">
            Create discounts, campaign banners, and limited-time deals visible to customers.
          </Typography>
        </Box>
        <Button variant="contained" startIcon={<AddIcon />} onClick={openCreate}>
          Add Promotion
        </Button>
      </Stack>

      {isError && (
        <Alert severity="error" sx={{ mb: 2 }}>
          Failed to load promotions.
        </Alert>
      )}

      <Card sx={{ p: 2, mb: 2.5 }}>
        <Stack direction={{ xs: 'column', md: 'row' }} spacing={1.5} alignItems={{ md: 'center' }}>
          <TextField
            size="small"
            placeholder="Filter promotions by title or linked product..."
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
            {(['all', 'active', 'inactive'] as const).map((st) => (
              <Chip
                key={st}
                size="small"
                label={st.toUpperCase()}
                color={statusFilter === st ? 'primary' : 'default'}
                variant={statusFilter === st ? 'filled' : 'outlined'}
                onClick={() => setStatusFilter(st)}
              />
            ))}
            {[0, 15, 20].map((d) => (
              <Chip
                key={d}
                size="small"
                label={d === 0 ? 'Any %' : `${d}%+`}
                color={minDiscount === d ? 'error' : 'default'}
                variant={minDiscount === d ? 'filled' : 'outlined'}
                onClick={() => setMinDiscount(d)}
              />
            ))}
          </Stack>
        </Stack>
      </Card>

      <Card>
        <TableContainer>
          <Table>
            <TableHead>
              <TableRow>
                <TableCell>Title</TableCell>
                <TableCell>Linked Product</TableCell>
                <TableCell align="right">Discount</TableCell>
                <TableCell>Dates</TableCell>
                <TableCell>Status</TableCell>
                <TableCell align="right">Actions</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {filteredPromotions.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} align="center" sx={{ py: 4, color: 'text.secondary' }}>
                    No promotions matched your filters.
                  </TableCell>
                </TableRow>
              ) : (
                filteredPromotions.map((promo) => (
                  <TableRow key={promo.id} hover>
                    <TableCell sx={{ fontWeight: 600 }}>{promo.title}</TableCell>
                    <TableCell>{promo.product_name ?? 'General Campaign'}</TableCell>
                    <TableCell align="right">
                      <Chip
                        size="small"
                        label={`-${promo.discount_percent}%`}
                        color={promo.discount_percent > 0 ? 'error' : 'default'}
                      />
                    </TableCell>
                    <TableCell>
                      {promo.starts_at || '—'} → {promo.ends_at || 'Ongoing'}
                    </TableCell>
                    <TableCell>
                      <Chip
                        size="small"
                        label={promo.is_active ? 'ACTIVE' : 'INACTIVE'}
                        color={promo.is_active ? 'success' : 'default'}
                        variant="outlined"
                      />
                    </TableCell>
                    <TableCell align="right">
                      <IconButton size="small" color="primary" onClick={() => openEdit(promo)}>
                        <EditOutlinedIcon fontSize="small" />
                      </IconButton>
                      <IconButton size="small" color="error" onClick={() => setDeleteTarget(promo)}>
                        <DeleteOutlineIcon fontSize="small" />
                      </IconButton>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </TableContainer>
      </Card>

      <Dialog open={dialogOpen} onClose={() => setDialogOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle>{editing ? 'Edit Promotion' : 'New Promotion'}</DialogTitle>
        <DialogContent>
          <Stack spacing={2} mt={1}>
            {formError && <Alert severity="error">{formError}</Alert>}
            <TextField
              label="Campaign Title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              fullWidth
            />
            <TextField
              label="Description"
              multiline
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              fullWidth
            />
            <TextField
              label="Banner Image URL (optional)"
              value={bannerUrl}
              onChange={(e) => setBannerUrl(e.target.value)}
              fullWidth
            />
            <Stack direction="row" spacing={2}>
              <TextField
                label="Discount %"
                type="number"
                value={discountPercent}
                onChange={(e) => setDiscountPercent(e.target.value)}
                fullWidth
              />
              <FormControl fullWidth>
                <InputLabel>Linked Product (optional)</InputLabel>
                <Select
                  label="Linked Product (optional)"
                  value={productId}
                  onChange={(e) => setProductId(e.target.value as number | '')}
                >
                  <MenuItem value="">None (General Banner)</MenuItem>
                  {products.map((p) => (
                    <MenuItem key={p.id} value={p.id}>
                      {p.name} (${Number(p.price).toFixed(2)})
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
            </Stack>
            <Stack direction="row" spacing={2}>
              <TextField
                label="Starts At"
                type="date"
                value={startsAt}
                onChange={(e) => setStartsAt(e.target.value)}
                slotProps={{ inputLabel: { shrink: true } }}
                fullWidth
              />
              <TextField
                label="Ends At"
                type="date"
                value={endsAt}
                onChange={(e) => setEndsAt(e.target.value)}
                slotProps={{ inputLabel: { shrink: true } }}
                fullWidth
              />
            </Stack>
            <FormControlLabel
              control={<Switch checked={isActive} onChange={(e) => setIsActive(e.target.checked)} />}
              label="Promotion is Active"
            />
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDialogOpen(false)}>Cancel</Button>
          <Button variant="contained" onClick={handleSave}>
            Save Promotion
          </Button>
        </DialogActions>
      </Dialog>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Promotion?"
        description={`Are you sure you want to delete "${deleteTarget?.title}"?`}
        confirmLabel="Delete"
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </Box>
  );
}
