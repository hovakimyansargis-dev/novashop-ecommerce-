import AddIcon from '@mui/icons-material/Add';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutline';
import EditOutlinedIcon from '@mui/icons-material/EditOutlined';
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
  FormControlLabel,
  IconButton,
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
import { useState } from 'react';
import { ConfirmDialog } from '../components/ConfirmDialog';
import {
  useCreateCouponMutation,
  useDeleteCouponMutation,
  useGetCouponsQuery,
  useUpdateCouponMutation,
} from '../store/shopApi';
import { useAppDispatch } from '../store/store';
import { showSnackbar } from '../store/uiSlice';
import { Coupon } from '../types/shop';

export function CouponsAdminPage() {
  const dispatch = useAppDispatch();
  const { data: coupons = [], isError } = useGetCouponsQuery();
  const [createCoupon] = useCreateCouponMutation();
  const [updateCoupon] = useUpdateCouponMutation();
  const [deleteCoupon] = useDeleteCouponMutation();

  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Coupon | null>(null);
  const [code, setCode] = useState('');
  const [discountPercent, setDiscountPercent] = useState('10');
  const [minOrderAmount, setMinOrderAmount] = useState('0');
  const [maxUses, setMaxUses] = useState('');
  const [expiresAt, setExpiresAt] = useState('');
  const [isActive, setIsActive] = useState(true);
  const [formError, setFormError] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Coupon | null>(null);

  const openCreate = () => {
    setEditing(null);
    setCode('');
    setDiscountPercent('15');
    setMinOrderAmount('0');
    setMaxUses('');
    setExpiresAt('');
    setIsActive(true);
    setFormError(null);
    setOpen(true);
  };

  const openEdit = (cp: Coupon) => {
    setEditing(cp);
    setCode(cp.code);
    setDiscountPercent(String(cp.discount_percent));
    setMinOrderAmount(String(cp.min_order_amount));
    setMaxUses(cp.max_uses !== null ? String(cp.max_uses) : '');
    setExpiresAt(cp.expires_at ?? '');
    setIsActive(cp.is_active);
    setFormError(null);
    setOpen(true);
  };

  const handleSave = async () => {
    if (!code.trim()) {
      setFormError('Coupon code is required.');
      return;
    }
    try {
      const payload = {
        code: code.trim().toUpperCase(),
        discount_percent: Number(discountPercent) || 10,
        min_order_amount: Number(minOrderAmount) || 0,
        max_uses: maxUses.trim() ? Number(maxUses) : null,
        expires_at: expiresAt || null,
        is_active: isActive,
      };
      if (editing) {
        await updateCoupon({ id: editing.id, data: payload }).unwrap();
        dispatch(showSnackbar({ message: 'Coupon updated' }));
      } else {
        await createCoupon(payload).unwrap();
        dispatch(showSnackbar({ message: 'Coupon created' }));
      }
      setOpen(false);
    } catch (err) {
      const apiErr = err as { data?: { error?: string } };
      setFormError(apiErr?.data?.error ?? 'Failed to save coupon.');
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    await deleteCoupon(deleteTarget.id).unwrap();
    dispatch(showSnackbar({ message: `Deleted coupon ${deleteTarget.code}`, severity: 'info' }));
    setDeleteTarget(null);
  };

  return (
    <Box>
      <Stack direction="row" justifyContent="space-between" alignItems="center" mb={3}>
        <Box>
          <Typography variant="h4">Promo Coupons ({coupons.length})</Typography>
          <Typography variant="body2" color="text.secondary">
            Manage checkout discount codes, minimum order rules, usage limits, and expiry dates.
          </Typography>
        </Box>
        <Button variant="contained" startIcon={<AddIcon />} onClick={openCreate}>
          Add Coupon
        </Button>
      </Stack>

      {isError && (
        <Alert severity="error" sx={{ mb: 2 }}>
          Could not load coupons.
        </Alert>
      )}

      <Card>
        <TableContainer>
          <Table>
            <TableHead>
              <TableRow>
                <TableCell>Code</TableCell>
                <TableCell align="right">Discount</TableCell>
                <TableCell align="right">Min Order</TableCell>
                <TableCell align="right">Usage</TableCell>
                <TableCell>Expires</TableCell>
                <TableCell>Status</TableCell>
                <TableCell align="right">Actions</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {coupons.map((cp) => (
                <TableRow key={cp.id} hover>
                  <TableCell sx={{ fontWeight: 800, fontFamily: 'monospace' }}>{cp.code}</TableCell>
                  <TableCell align="right">
                    <Chip size="small" label={`-${cp.discount_percent}%`} color="primary" />
                  </TableCell>
                  <TableCell align="right">${cp.min_order_amount.toFixed(2)}</TableCell>
                  <TableCell align="right">
                    {cp.used_count} / {cp.max_uses ?? '∞'}
                  </TableCell>
                  <TableCell>{cp.expires_at || 'Never'}</TableCell>
                  <TableCell>
                    <Switch
                      size="small"
                      checked={cp.is_active}
                      onChange={(e) =>
                        updateCoupon({ id: cp.id, data: { is_active: e.target.checked } })
                      }
                    />
                  </TableCell>
                  <TableCell align="right">
                    <IconButton size="small" color="primary" onClick={() => openEdit(cp)}>
                      <EditOutlinedIcon fontSize="small" />
                    </IconButton>
                    <IconButton size="small" color="error" onClick={() => setDeleteTarget(cp)}>
                      <DeleteOutlineIcon fontSize="small" />
                    </IconButton>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      </Card>

      <Dialog open={open} onClose={() => setOpen(false)} maxWidth="xs" fullWidth>
        <DialogTitle>{editing ? 'Edit Coupon' : 'New Coupon'}</DialogTitle>
        <DialogContent>
          <Stack spacing={2} mt={1}>
            {formError && <Alert severity="error">{formError}</Alert>}
            <TextField
              label="Coupon Code (e.g. SUMMER25)"
              value={code}
              onChange={(e) => setCode(e.target.value.toUpperCase())}
              fullWidth
            />
            <Stack direction="row" spacing={1.5}>
              <TextField
                label="Discount %"
                type="number"
                value={discountPercent}
                onChange={(e) => setDiscountPercent(e.target.value)}
                fullWidth
              />
              <TextField
                label="Min Order ($)"
                type="number"
                value={minOrderAmount}
                onChange={(e) => setMinOrderAmount(e.target.value)}
                fullWidth
              />
            </Stack>
            <Stack direction="row" spacing={1.5}>
              <TextField
                label="Max Uses (blank = ∞)"
                type="number"
                value={maxUses}
                onChange={(e) => setMaxUses(e.target.value)}
                fullWidth
              />
              <TextField
                label="Expires At"
                type="date"
                value={expiresAt}
                onChange={(e) => setExpiresAt(e.target.value)}
                slotProps={{ inputLabel: { shrink: true } }}
                fullWidth
              />
            </Stack>
            <FormControlLabel
              control={<Switch checked={isActive} onChange={(e) => setIsActive(e.target.checked)} />}
              label="Coupon is Active"
            />
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setOpen(false)}>Cancel</Button>
          <Button variant="contained" onClick={handleSave}>
            Save
          </Button>
        </DialogActions>
      </Dialog>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Coupon?"
        description={`Delete coupon code "${deleteTarget?.code}"?`}
        confirmLabel="Delete"
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </Box>
  );
}
