import AddIcon from '@mui/icons-material/Add';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutline';
import FileDownloadOutlinedIcon from '@mui/icons-material/FileDownloadOutlined';
import HistoryOutlinedIcon from '@mui/icons-material/HistoryOutlined';
import OpenInNewIcon from '@mui/icons-material/OpenInNew';
import SearchIcon from '@mui/icons-material/Search';
import {
  Alert,
  Box,
  Button,
  Card,
  Chip,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  FormControl,
  IconButton,
  InputAdornment,
  InputLabel,
  Link,
  MenuItem,
  Select,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TextField,
  Tooltip,
  Typography,
} from '@mui/material';
import { useMemo, useState } from 'react';
import { Link as RouterLink, useNavigate } from 'react-router-dom';
import { ConfirmDialog } from '../components/ConfirmDialog';
import {
  useCreateCustomerMutation,
  useDeleteCustomerMutation,
  useGetCustomerPurchasesQuery,
  useGetCustomersQuery,
  useUpdateCustomerRoleMutation,
} from '../store/shopApi';
import { useAppDispatch, useAppSelector } from '../store/store';
import { showSnackbar } from '../store/uiSlice';
import { Customer, UserRole } from '../types/shop';
import { downloadCsv } from '../utils/exportCsv';

type BuyerFilter = 'all' | 'vip' | 'buyers' | 'none';
type SortKey = 'spent_desc' | 'units_desc' | 'orders_desc' | 'recent_buy' | 'joined_desc';

export function CustomersPage() {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const currentUser = useAppSelector((s) => s.auth.user);
  const { data: customers = [] } = useGetCustomersQuery();
  const [createCustomer] = useCreateCustomerMutation();
  const [deleteCustomer] = useDeleteCustomerMutation();
  const [updateRole] = useUpdateCustomerRoleMutation();

  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState<'all' | UserRole>('all');
  const [buyerFilter, setBuyerFilter] = useState<BuyerFilter>('all');
  const [sortKey, setSortKey] = useState<SortKey>('spent_desc');

  const [open, setOpen] = useState(false);
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Customer | null>(null);
  const [historyCustomerId, setHistoryCustomerId] = useState<number | null>(null);

  const filtered = useMemo(() => {
    const list = customers.filter((c) => {
      if (roleFilter !== 'all' && c.role !== roleFilter) return false;
      const ordered = Number(c.total_ordered ?? 0);
      const count = Number(c.orders_count ?? 0);
      if (buyerFilter === 'vip' && ordered < 500) return false;
      if (buyerFilter === 'buyers' && count === 0) return false;
      if (buyerFilter === 'none' && count > 0) return false;

      if (search.trim()) {
        const raw = search.trim().toLowerCase();
        const idMatch = raw.startsWith('#') ? raw.slice(1) : raw;
        return (
          String(c.id) === idMatch ||
          `#${c.id}`.includes(raw) ||
          `${c.first_name} ${c.last_name}`.toLowerCase().includes(raw) ||
          (c.email ?? '').toLowerCase().includes(raw) ||
          (c.phone ?? '').toLowerCase().includes(raw) ||
          (c.product_keywords ?? '').toLowerCase().includes(raw)
        );
      }
      return true;
    });

    return [...list].sort((a, b) => {
      switch (sortKey) {
        case 'units_desc':
          return Number(b.units_bought ?? 0) - Number(a.units_bought ?? 0);
        case 'orders_desc':
          return Number(b.orders_count ?? 0) - Number(a.orders_count ?? 0);
        case 'recent_buy':
          return (
            (b.last_order_date ? new Date(b.last_order_date).getTime() : 0) -
            (a.last_order_date ? new Date(a.last_order_date).getTime() : 0)
          );
        case 'joined_desc':
          return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
        default:
          return Number(b.total_ordered ?? 0) - Number(a.total_ordered ?? 0);
      }
    });
  }, [customers, roleFilter, buyerFilter, search, sortKey]);

  const handleCreate = async () => {
    if (!firstName.trim() || !lastName.trim()) {
      setError('First and last name are required.');
      return;
    }
    setError(null);
    try {
      await createCustomer({
        first_name: firstName.trim(),
        last_name: lastName.trim(),
        email: email.trim() || null,
        phone: phone.trim() || null,
      }).unwrap();
      setFirstName('');
      setLastName('');
      setEmail('');
      setPhone('');
      setOpen(false);
      dispatch(showSnackbar({ message: 'Customer created' }));
    } catch (err) {
      const apiErr = err as { data?: { error?: string } };
      setError(apiErr?.data?.error ?? 'Failed to create customer.');
    }
  };

  const handleRoleChange = async (customer: Customer, role: UserRole) => {
    await updateRole({ id: customer.id, role }).unwrap();
    dispatch(
      showSnackbar({
        message: `${customer.first_name} is now ${role.toUpperCase()}`,
      }),
    );
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await deleteCustomer(deleteTarget.id).unwrap();
      dispatch(
        showSnackbar({
          message: `Removed ${deleteTarget.first_name} ${deleteTarget.last_name}`,
          severity: 'info',
        }),
      );
    } catch (err) {
      const apiErr = err as { data?: { error?: string } };
      dispatch(
        showSnackbar({
          message: apiErr?.data?.error ?? 'Cannot delete customer with existing orders.',
          severity: 'error',
        }),
      );
    } finally {
      setDeleteTarget(null);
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
          <Typography variant="h4">Customers &amp; Purchase Logs ({filtered.length})</Typography>
          <Typography variant="body2" color="text.secondary">
            See exactly when each customer bought, how many items, how much they spent, and manage roles.
          </Typography>
        </Box>
        <Stack direction="row" spacing={1.5}>
          <Button
            variant="outlined"
            startIcon={<FileDownloadOutlinedIcon />}
            onClick={() =>
              downloadCsv(
                'customers_purchase_summary.csv',
                [
                  'ID',
                  'First Name',
                  'Last Name',
                  'Email',
                  'Phone',
                  'Role',
                  'Orders',
                  'Units Bought',
                  'Total Ordered ($)',
                  'Paid ($)',
                  'Last Purchase',
                ],
                filtered.map((c) => [
                  c.id,
                  c.first_name,
                  c.last_name,
                  c.email,
                  c.phone,
                  c.role,
                  c.orders_count ?? 0,
                  c.units_bought ?? 0,
                  Number(c.total_ordered ?? 0).toFixed(2),
                  Number(c.total_spent ?? 0).toFixed(2),
                  c.last_order_date ?? '',
                ]),
              )
            }
          >
            Export CSV
          </Button>
          <Button variant="contained" startIcon={<AddIcon />} onClick={() => setOpen(true)}>
            Add Customer
          </Button>
        </Stack>
      </Stack>

      <Card sx={{ p: 2, mb: 2.5 }}>
        <Stack spacing={1.5}>
          <Stack direction={{ xs: 'column', md: 'row' }} spacing={1.5}>
            <TextField
              size="small"
              fullWidth
              placeholder="Track customer by #ID, Name, Email, Phone, OR Product Name bought/in-cart..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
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

            <FormControl size="small" sx={{ minWidth: 160 }}>
              <InputLabel>Role</InputLabel>
              <Select
                label="Role"
                value={roleFilter}
                onChange={(e) => setRoleFilter(e.target.value as 'all' | UserRole)}
              >
                <MenuItem value="all">All Roles</MenuItem>
                <MenuItem value="customer">Customers</MenuItem>
                <MenuItem value="admin">Admins</MenuItem>
              </Select>
            </FormControl>

            <FormControl size="small" sx={{ minWidth: 205 }}>
              <InputLabel>Sort By</InputLabel>
              <Select
                label="Sort By"
                value={sortKey}
                onChange={(e) => setSortKey(e.target.value as SortKey)}
              >
                <MenuItem value="spent_desc">Highest Total Spent ($)</MenuItem>
                <MenuItem value="units_desc">Most Units Bought</MenuItem>
                <MenuItem value="orders_desc">Most Orders</MenuItem>
                <MenuItem value="recent_buy">Most Recent Purchase</MenuItem>
                <MenuItem value="joined_desc">Newest Registered</MenuItem>
              </Select>
            </FormControl>
          </Stack>

          <Stack direction="row" spacing={0.75} flexWrap="wrap" useFlexGap>
            {[
              { id: 'all', label: 'All Accounts' },
              { id: 'vip', label: 'VIP Buyers (≥ $500)' },
              { id: 'buyers', label: 'Active Buyers' },
              { id: 'none', label: 'No Purchases Yet' },
            ].map((f) => (
              <Chip
                key={f.id}
                size="small"
                label={f.label}
                color={buyerFilter === f.id ? 'primary' : 'default'}
                variant={buyerFilter === f.id ? 'filled' : 'outlined'}
                onClick={() => setBuyerFilter(f.id as BuyerFilter)}
              />
            ))}
          </Stack>
        </Stack>
      </Card>

      <Card>
        <TableContainer>
          <Table size="small">
            <TableHead>
              <TableRow>
                <TableCell>Customer</TableCell>
                <TableCell align="right">Orders</TableCell>
                <TableCell align="right">Items Bought</TableCell>
                <TableCell align="right">Total Ordered</TableCell>
                <TableCell align="right">Paid</TableCell>
                <TableCell>Last Bought (When)</TableCell>
                <TableCell>Role</TableCell>
                <TableCell align="right">Actions</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {filtered.map((c) => {
                const ordered = Number(c.total_ordered ?? 0);
                return (
                  <TableRow key={c.id} hover>
                    <TableCell>
                      <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap" useFlexGap>
                        <Box>
                          <Link
                            component={RouterLink}
                            to={`/customers/${c.id}`}
                            underline="hover"
                            variant="body2"
                            fontWeight={800}
                            color="primary.main"
                          >
                            #{c.id} • {c.first_name} {c.last_name}
                          </Link>
                          <Typography variant="caption" color="text.secondary" display="block">
                            {c.email ?? '—'} {c.phone ? `• ${c.phone}` : ''}
                          </Typography>
                        </Box>
                        {ordered >= 500 && <Chip size="small" label="VIP" color="warning" />}
                        {Number(c.active_cart_units ?? 0) > 0 && (
                          <Chip
                            size="small"
                            color="secondary"
                            variant="outlined"
                            label={`${c.active_cart_units} in cart`}
                          />
                        )}
                        {Number(c.in_transit_orders ?? 0) > 0 && (
                          <Chip
                            size="small"
                            color="info"
                            variant="outlined"
                            label={`${c.in_transit_orders} tracking`}
                          />
                        )}
                      </Stack>
                    </TableCell>
                    <TableCell align="right">{c.orders_count ?? 0}</TableCell>
                    <TableCell align="right" sx={{ fontWeight: 700 }}>
                      {c.units_bought ?? 0} pcs
                    </TableCell>
                    <TableCell align="right" sx={{ fontWeight: 700, color: 'primary.main' }}>
                      ${ordered.toFixed(2)}
                    </TableCell>
                    <TableCell align="right">${Number(c.total_spent ?? 0).toFixed(2)}</TableCell>
                    <TableCell>
                      {c.last_order_date ? new Date(c.last_order_date).toLocaleString() : 'Never'}
                    </TableCell>
                    <TableCell>
                      <Select
                        size="small"
                        value={c.role}
                        disabled={c.id === currentUser?.id}
                        onChange={(e) => handleRoleChange(c, e.target.value as UserRole)}
                        sx={{ fontSize: '0.78rem', minWidth: 112 }}
                      >
                        <MenuItem value="customer">CUSTOMER</MenuItem>
                        <MenuItem value="admin">ADMIN</MenuItem>
                      </Select>
                    </TableCell>
                    <TableCell align="right" sx={{ whiteSpace: 'nowrap' }}>
                      <Button
                        size="small"
                        variant="contained"
                        endIcon={<OpenInNewIcon fontSize="small" />}
                        onClick={() => navigate(`/customers/${c.id}`)}
                        sx={{ mr: 0.5 }}
                      >
                        360° Page
                      </Button>
                      <Button
                        size="small"
                        variant="outlined"
                        startIcon={<HistoryOutlinedIcon />}
                        onClick={() => setHistoryCustomerId(c.id)}
                        sx={{ mr: 0.5 }}
                      >
                        Quick Log
                      </Button>
                      <Tooltip title="Delete">
                        <span>
                          <IconButton
                            size="small"
                            color="error"
                            disabled={c.id === currentUser?.id}
                            onClick={() => setDeleteTarget(c)}
                          >
                            <DeleteOutlineIcon fontSize="small" />
                          </IconButton>
                        </span>
                      </Tooltip>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </TableContainer>
      </Card>

      {/* Customer Detailed Purchase History Dialog */}
      {historyCustomerId !== null && (
        <CustomerPurchasesDialog
          customerId={historyCustomerId}
          onClose={() => setHistoryCustomerId(null)}
        />
      )}

      <Dialog open={open} onClose={() => setOpen(false)} maxWidth="xs" fullWidth>
        <DialogTitle>New Customer</DialogTitle>
        <DialogContent>
          <Stack spacing={2} mt={1}>
            {error && <Alert severity="error">{error}</Alert>}
            <TextField
              label="First Name"
              value={firstName}
              onChange={(e) => setFirstName(e.target.value)}
              fullWidth
            />
            <TextField
              label="Last Name"
              value={lastName}
              onChange={(e) => setLastName(e.target.value)}
              fullWidth
            />
            <TextField
              label="Email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              fullWidth
            />
            <TextField
              label="Phone"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              fullWidth
            />
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setOpen(false)}>Cancel</Button>
          <Button variant="contained" onClick={handleCreate}>
            Create
          </Button>
        </DialogActions>
      </Dialog>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Customer?"
        description={`Delete customer "${deleteTarget?.first_name} ${deleteTarget?.last_name}"?`}
        confirmLabel="Delete"
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </Box>
  );
}

function CustomerPurchasesDialog({
  customerId,
  onClose,
}: {
  customerId: number;
  onClose: () => void;
}) {
  const { data, isLoading } = useGetCustomerPurchasesQuery(customerId);

  return (
    <Dialog open onClose={onClose} maxWidth="md" fullWidth>
      <DialogTitle>
        {data
          ? `Purchase History — ${data.customer.first_name} ${data.customer.last_name}`
          : 'Loading Purchase History...'}
      </DialogTitle>
      <DialogContent dividers>
        {isLoading || !data ? (
          <Box display="flex" justifyContent="center" py={5}>
            <CircularProgress />
          </Box>
        ) : (
          <Stack spacing={2.5}>
            <Stack direction="row" spacing={1.5} flexWrap="wrap" useFlexGap>
              <Chip label={`Orders: ${data.summary.ordersCount}`} variant="outlined" />
              <Chip
                label={`Total Units Bought: ${data.summary.totalUnits} pcs`}
                color="primary"
                variant="outlined"
              />
              <Chip
                label={`Total Ordered: $${data.summary.totalOrdered.toFixed(2)}`}
                color="primary"
              />
              <Chip
                label={`Total Paid: $${data.summary.totalPaid.toFixed(2)}`}
                color="secondary"
                variant="outlined"
              />
              <Chip
                label={`Net Profit Earned: +$${data.summary.totalProfit.toFixed(2)}`}
                color="success"
              />
            </Stack>

            {data.purchases.length === 0 ? (
              <Alert severity="info">This customer has not placed any orders yet.</Alert>
            ) : (
              <Table size="small">
                <TableHead>
                  <TableRow>
                    <TableCell>When (Date &amp; Time)</TableCell>
                    <TableCell>Order</TableCell>
                    <TableCell>Product Bought</TableCell>
                    <TableCell align="right">How Many</TableCell>
                    <TableCell align="right">Unit Price</TableCell>
                    <TableCell align="right">How Much</TableCell>
                    <TableCell align="right">Net Profit</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {data.purchases.map((row, idx) => (
                    <TableRow key={`${row.order_id}-${row.product_id}-${idx}`} hover>
                      <TableCell sx={{ whiteSpace: 'nowrap' }}>
                        {new Date(row.order_date).toLocaleString()}
                      </TableCell>
                      <TableCell>
                        <Stack direction="row" spacing={0.75} alignItems="center">
                          <Typography variant="body2" fontWeight={700}>
                            #{row.order_id}
                          </Typography>
                          <Chip size="small" label={row.status.toUpperCase()} variant="outlined" />
                        </Stack>
                      </TableCell>
                      <TableCell sx={{ fontWeight: 600 }}>{row.product_name}</TableCell>
                      <TableCell align="right">{row.quantity} pcs</TableCell>
                      <TableCell align="right">${row.unit_price.toFixed(2)}</TableCell>
                      <TableCell align="right" sx={{ fontWeight: 700 }}>
                        ${row.line_total.toFixed(2)}
                      </TableCell>
                      <TableCell
                        align="right"
                        sx={{ color: row.line_profit >= 0 ? 'success.main' : 'error.main', fontWeight: 700 }}
                      >
                        {row.status === 'cancelled'
                          ? 'Cancelled'
                          : `${row.line_profit >= 0 ? '+' : ''}$${row.line_profit.toFixed(2)}`}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </Stack>
        )}
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>Close</Button>
      </DialogActions>
    </Dialog>
  );
}
