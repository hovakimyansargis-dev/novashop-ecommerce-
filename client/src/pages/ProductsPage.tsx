import AddIcon from '@mui/icons-material/Add';
import ContentCopyOutlinedIcon from '@mui/icons-material/ContentCopyOutlined';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutline';
import EditOutlinedIcon from '@mui/icons-material/EditOutlined';
import FileDownloadOutlinedIcon from '@mui/icons-material/FileDownloadOutlined';
import RemoveIcon from '@mui/icons-material/Remove';
import SearchIcon from '@mui/icons-material/Search';
import {
  Alert,
  Box,
  Button,
  Card,
  Checkbox,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  FormControl,
  IconButton,
  InputAdornment,
  InputLabel,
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
import { ConfirmDialog } from '../components/ConfirmDialog';
import {
  useCreateProductMutation,
  useDeleteProductMutation,
  useGetCategoriesQuery,
  useGetProductsQuery,
  useUpdateProductMutation,
} from '../store/shopApi';
import { useAppDispatch } from '../store/store';
import { showSnackbar } from '../store/uiSlice';
import { Product } from '../types/shop';
import { downloadCsv } from '../utils/exportCsv';

function landedCostOf(p: Product): number {
  return Number(p.cost_price ?? 0) + Number(p.shipping_cost ?? 0) + Number(p.customs_cost ?? 0);
}

function unitProfitOf(p: Product): number {
  return Number(p.price) - landedCostOf(p);
}

function marginPercentOf(p: Product): number {
  const sell = Number(p.price);
  if (sell <= 0) return 0;
  return ((sell - landedCostOf(p)) / sell) * 100;
}

type SortKey = 'id' | 'price_desc' | 'price_asc' | 'profit_desc' | 'margin_desc' | 'stock_asc' | 'sold_desc';

export function ProductsPage() {
  const dispatch = useAppDispatch();
  const { data, isError } = useGetProductsQuery({ limit: 250 });
  const products = data?.items ?? [];
  const { data: categories = [] } = useGetCategoriesQuery();
  const [createProduct] = useCreateProductMutation();
  const [updateProduct] = useUpdateProductMutation();
  const [deleteProduct] = useDeleteProductMutation();

  const [searchQuery, setSearchQuery] = useState('');
  const [filterCategory, setFilterCategory] = useState<number | ''>('');
  const [stockFilter, setStockFilter] = useState<'all' | 'in' | 'low' | 'out'>('all');
  const [marginFilter, setMarginFilter] = useState<'all' | 'high' | 'mid' | 'low'>('all');
  const [sortKey, setSortKey] = useState<SortKey>('id');
  const [selectedIds, setSelectedIds] = useState<number[]>([]);

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<Product | null>(null);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [color, setColor] = useState('');
  const [size, setSize] = useState('');
  const [costPrice, setCostPrice] = useState('0');
  const [shippingCost, setShippingCost] = useState('0');
  const [customsCost, setCustomsCost] = useState('0');
  const [price, setPrice] = useState('');
  const [stock, setStock] = useState('0');
  const [categoryId, setCategoryId] = useState<number | ''>('');
  const [formError, setFormError] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Product | null>(null);

  const filteredProducts = useMemo(() => {
    const list = products.filter((p) => {
      if (filterCategory !== '' && p.category_id !== filterCategory) return false;
      if (stockFilter === 'in' && p.stock <= 0) return false;
      if (stockFilter === 'low' && (p.stock >= 5 || p.stock === 0)) return false;
      if (stockFilter === 'out' && p.stock > 0) return false;

      const margin = marginPercentOf(p);
      if (marginFilter === 'high' && margin < 35) return false;
      if (marginFilter === 'mid' && (margin < 15 || margin >= 35)) return false;
      if (marginFilter === 'low' && margin >= 15) return false;

      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        return (
          p.name.toLowerCase().includes(q) ||
          (p.color ?? '').toLowerCase().includes(q) ||
          (p.size ?? '').toLowerCase().includes(q) ||
          (p.category_name ?? '').toLowerCase().includes(q)
        );
      }
      return true;
    });

    return [...list].sort((a, b) => {
      switch (sortKey) {
        case 'price_desc':
          return Number(b.price) - Number(a.price);
        case 'price_asc':
          return Number(a.price) - Number(b.price);
        case 'profit_desc':
          return unitProfitOf(b) - unitProfitOf(a);
        case 'margin_desc':
          return marginPercentOf(b) - marginPercentOf(a);
        case 'stock_asc':
          return a.stock - b.stock;
        case 'sold_desc':
          return Number(b.sold_count ?? 0) - Number(a.sold_count ?? 0);
        default:
          return b.id - a.id;
      }
    });
  }, [products, filterCategory, stockFilter, marginFilter, searchQuery, sortKey]);

  const openCreate = () => {
    setEditing(null);
    setName('');
    setDescription('');
    setImageUrl('');
    setColor('');
    setSize('');
    setCostPrice('0');
    setShippingCost('0');
    setCustomsCost('0');
    setPrice('');
    setStock('10');
    setCategoryId('');
    setFormError(null);
    setDialogOpen(true);
  };

  const openEdit = (p: Product) => {
    setEditing(p);
    setName(p.name);
    setDescription(p.description ?? '');
    setImageUrl(p.image_url ?? '');
    setColor(p.color ?? '');
    setSize(p.size ?? '');
    setCostPrice(String(p.cost_price ?? 0));
    setShippingCost(String(p.shipping_cost ?? 0));
    setCustomsCost(String(p.customs_cost ?? 0));
    setPrice(String(p.price));
    setStock(String(p.stock));
    setCategoryId(p.category_id ?? '');
    setFormError(null);
    setDialogOpen(true);
  };

  const handleDuplicate = async (p: Product) => {
    await createProduct({
      name: `${p.name} (Copy)`,
      description: p.description,
      image_url: p.image_url,
      color: p.color,
      size: p.size,
      cost_price: Number(p.cost_price ?? 0),
      shipping_cost: Number(p.shipping_cost ?? 0),
      customs_cost: Number(p.customs_cost ?? 0),
      price: Number(p.price),
      stock: p.stock,
      category_id: p.category_id,
    }).unwrap();
    dispatch(showSnackbar({ message: `Duplicated "${p.name}"` }));
  };

  const handleAdjustStock = async (p: Product, delta: number) => {
    const next = Math.max(0, p.stock + delta);
    if (next === p.stock) return;
    await updateProduct({ id: p.id, data: { stock: next } }).unwrap();
  };

  const handleBulkRestock = async (delta: number) => {
    const targets = products.filter((p) => selectedIds.includes(p.id));
    await Promise.all(
      targets.map((p) =>
        updateProduct({ id: p.id, data: { stock: Math.max(0, p.stock + delta) } }).unwrap(),
      ),
    );
    dispatch(showSnackbar({ message: `Updated stock on ${targets.length} products` }));
    setSelectedIds([]);
  };

  const handleBulkPriceFactor = async (factor: number) => {
    const targets = products.filter((p) => selectedIds.includes(p.id));
    await Promise.all(
      targets.map((p) =>
        updateProduct({
          id: p.id,
          data: { price: Number((Number(p.price) * factor).toFixed(2)) },
        }).unwrap(),
      ),
    );
    dispatch(showSnackbar({ message: `Adjusted prices on ${targets.length} products` }));
    setSelectedIds([]);
  };

  const handleExportCsv = () => {
    downloadCsv(
      'inventory_costs_and_profits.csv',
      [
        'ID',
        'Name',
        'Category',
        'Color',
        'Size',
        'Buy Cost ($)',
        'Road/Shipping ($)',
        'Customs/Import ($)',
        'Landed Cost ($)',
        'Sell Price ($)',
        'Net Profit ($)',
        'Margin (%)',
        'Stock',
        'Sold Units',
      ],
      filteredProducts.map((p) => [
        p.id,
        p.name,
        p.category_name ?? '',
        p.color ?? '',
        p.size ?? '',
        Number(p.cost_price ?? 0).toFixed(2),
        Number(p.shipping_cost ?? 0).toFixed(2),
        Number(p.customs_cost ?? 0).toFixed(2),
        landedCostOf(p).toFixed(2),
        Number(p.price).toFixed(2),
        unitProfitOf(p).toFixed(2),
        marginPercentOf(p).toFixed(1),
        p.stock,
        p.sold_count ?? 0,
      ]),
    );
  };

  const handleSave = async () => {
    if (!name.trim() || price === '') {
      setFormError('Name and selling price are required.');
      return;
    }
    try {
      const payload = {
        name: name.trim(),
        description: description.trim() || null,
        image_url: imageUrl.trim() || null,
        color: color.trim() || null,
        size: size.trim() || null,
        cost_price: Number(costPrice) || 0,
        shipping_cost: Number(shippingCost) || 0,
        customs_cost: Number(customsCost) || 0,
        price: Number(price),
        stock: Number(stock),
        category_id: categoryId === '' ? null : Number(categoryId),
      };
      if (editing) {
        await updateProduct({ id: editing.id, data: payload }).unwrap();
        dispatch(showSnackbar({ message: 'Product & unit costs updated' }));
      } else {
        await createProduct(payload).unwrap();
        dispatch(showSnackbar({ message: 'Product created' }));
      }
      setDialogOpen(false);
    } catch (err) {
      const apiErr = err as { data?: { error?: string } };
      setFormError(apiErr?.data?.error ?? 'Failed to save product.');
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await deleteProduct(deleteTarget.id).unwrap();
      dispatch(showSnackbar({ message: `Deleted "${deleteTarget.name}"`, severity: 'info' }));
    } catch (err) {
      const apiErr = err as { data?: { error?: string } };
      dispatch(
        showSnackbar({
          message: apiErr?.data?.error ?? 'Cannot delete product (referenced by orders).',
          severity: 'error',
        }),
      );
    } finally {
      setDeleteTarget(null);
    }
  };

  // Live modal calculator
  const draftLanded =
    (Number(costPrice) || 0) + (Number(shippingCost) || 0) + (Number(customsCost) || 0);
  const draftSell = Number(price) || 0;
  const draftProfit = draftSell - draftLanded;
  const draftMargin = draftSell > 0 ? (draftProfit / draftSell) * 100 : 0;

  const allSelected =
    filteredProducts.length > 0 && filteredProducts.every((p) => selectedIds.includes(p.id));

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
          <Typography variant="h4">Inventory &amp; Unit Economics ({filteredProducts.length})</Typography>
          <Typography variant="body2" color="text.secondary">
            Track supplier purchase cost, road/international freight, customs fees, selling price, and net margin.
          </Typography>
        </Box>
        <Stack direction="row" spacing={1.5}>
          <Button variant="outlined" startIcon={<FileDownloadOutlinedIcon />} onClick={handleExportCsv}>
            Export CSV
          </Button>
          <Button variant="contained" startIcon={<AddIcon />} onClick={openCreate}>
            Add Product
          </Button>
        </Stack>
      </Stack>

      {/* Rich Admin Filter & Optimization Bar */}
      <Card sx={{ p: 2, mb: 2.5 }}>
        <Stack spacing={1.75}>
          <Stack direction={{ xs: 'column', md: 'row' }} spacing={1.5}>
            <TextField
              size="small"
              placeholder="Search by product name, category, color, or size..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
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

            <FormControl size="small" sx={{ minWidth: 195 }}>
              <InputLabel>Category</InputLabel>
              <Select
                label="Category"
                value={filterCategory}
                onChange={(e) => setFilterCategory(e.target.value as number | '')}
              >
                <MenuItem value="">All Categories ({categories.length})</MenuItem>
                {categories.map((c) => (
                  <MenuItem key={c.id} value={c.id}>
                    {c.name} ({c.product_count ?? 0})
                  </MenuItem>
                ))}
              </Select>
            </FormControl>

            <FormControl size="small" sx={{ minWidth: 195 }}>
              <InputLabel>Sort By</InputLabel>
              <Select
                label="Sort By"
                value={sortKey}
                onChange={(e) => setSortKey(e.target.value as SortKey)}
              >
                <MenuItem value="id">Newest First</MenuItem>
                <MenuItem value="sold_desc">Best Selling (Units)</MenuItem>
                <MenuItem value="profit_desc">Highest Unit Profit ($)</MenuItem>
                <MenuItem value="margin_desc">Highest Margin (%)</MenuItem>
                <MenuItem value="price_desc">Sell Price: High → Low</MenuItem>
                <MenuItem value="price_asc">Sell Price: Low → High</MenuItem>
                <MenuItem value="stock_asc">Lowest Stock First</MenuItem>
              </Select>
            </FormControl>
          </Stack>

          <Stack
            direction={{ xs: 'column', md: 'row' }}
            justifyContent="space-between"
            alignItems={{ md: 'center' }}
            spacing={1.5}
          >
            <Stack direction="row" spacing={0.75} flexWrap="wrap" useFlexGap alignItems="center">
              <Typography variant="caption" color="text.secondary" fontWeight={700} mr={0.5}>
                STOCK:
              </Typography>
              {[
                { id: 'all', label: 'All' },
                { id: 'in', label: 'In Stock' },
                { id: 'low', label: 'Low (<5)' },
                { id: 'out', label: 'Sold Out' },
              ].map((f) => (
                <Chip
                  key={f.id}
                  size="small"
                  label={f.label}
                  color={stockFilter === f.id ? 'primary' : 'default'}
                  variant={stockFilter === f.id ? 'filled' : 'outlined'}
                  onClick={() => setStockFilter(f.id as typeof stockFilter)}
                />
              ))}

              <Typography variant="caption" color="text.secondary" fontWeight={700} ml={1.5} mr={0.5}>
                MARGIN:
              </Typography>
              {[
                { id: 'all', label: 'All Margins' },
                { id: 'high', label: 'High (≥35%)' },
                { id: 'mid', label: 'Healthy (15–35%)' },
                { id: 'low', label: 'Low (<15%)' },
              ].map((f) => (
                <Chip
                  key={f.id}
                  size="small"
                  label={f.label}
                  color={marginFilter === f.id ? 'secondary' : 'default'}
                  variant={marginFilter === f.id ? 'filled' : 'outlined'}
                  onClick={() => setMarginFilter(f.id as typeof marginFilter)}
                />
              ))}
            </Stack>

            {selectedIds.length > 0 && (
              <Stack direction="row" spacing={1} alignItems="center">
                <Chip size="small" color="primary" label={`${selectedIds.length} selected`} />
                <Button size="small" variant="outlined" onClick={() => handleBulkRestock(10)}>
                  +10 Stock
                </Button>
                <Button size="small" variant="outlined" onClick={() => handleBulkPriceFactor(1.05)}>
                  +5% Price
                </Button>
                <Button size="small" variant="outlined" onClick={() => handleBulkPriceFactor(0.95)}>
                  -5% Price
                </Button>
              </Stack>
            )}
          </Stack>
        </Stack>
      </Card>

      {isError && (
        <Alert severity="error" sx={{ mb: 2 }}>
          Could not load products.
        </Alert>
      )}

      <Card>
        <TableContainer>
          <Table size="small">
            <TableHead>
              <TableRow>
                <TableCell padding="checkbox">
                  <Checkbox
                    size="small"
                    checked={allSelected}
                    onChange={(e) =>
                      setSelectedIds(e.target.checked ? filteredProducts.map((p) => p.id) : [])
                    }
                  />
                </TableCell>
                <TableCell>Product</TableCell>
                <TableCell align="right">Buy Cost</TableCell>
                <TableCell align="right">Road + Customs</TableCell>
                <TableCell align="right">Landed Cost</TableCell>
                <TableCell align="right">Sell Price</TableCell>
                <TableCell align="right">Net Profit</TableCell>
                <TableCell align="right">Sold / Carts</TableCell>
                <TableCell align="center">Stock</TableCell>
                <TableCell align="right">Actions</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {filteredProducts.map((p) => {
                const buy = Number(p.cost_price ?? 0);
                const logistics = Number(p.shipping_cost ?? 0) + Number(p.customs_cost ?? 0);
                const landed = buy + logistics;
                const sell = Number(p.price);
                const profit = sell - landed;
                const margin = marginPercentOf(p);
                const checked = selectedIds.includes(p.id);

                return (
                  <TableRow key={p.id} hover selected={checked}>
                    <TableCell padding="checkbox">
                      <Checkbox
                        size="small"
                        checked={checked}
                        onChange={() =>
                          setSelectedIds((prev) =>
                            checked ? prev.filter((id) => id !== p.id) : [...prev, p.id],
                          )
                        }
                      />
                    </TableCell>
                    <TableCell>
                      <Typography variant="body2" fontWeight={700}>
                        {p.name}
                      </Typography>
                      <Typography variant="caption" color="text.secondary">
                        #{p.id} • {p.category_name ?? 'Uncategorized'}
                        {p.color ? ` • ${p.color}` : ''}
                        {p.size ? ` (${p.size})` : ''}
                      </Typography>
                    </TableCell>
                    <TableCell align="right">${buy.toFixed(2)}</TableCell>
                    <TableCell align="right">
                      <Tooltip
                        title={`Road/Freight: $${Number(p.shipping_cost ?? 0).toFixed(2)} + Customs/Import: $${Number(p.customs_cost ?? 0).toFixed(2)}`}
                      >
                        <span>${logistics.toFixed(2)}</span>
                      </Tooltip>
                    </TableCell>
                    <TableCell align="right" sx={{ fontWeight: 600 }}>
                      ${landed.toFixed(2)}
                    </TableCell>
                    <TableCell align="right" sx={{ fontWeight: 800, color: 'primary.main' }}>
                      ${sell.toFixed(2)}
                    </TableCell>
                    <TableCell align="right">
                      <Chip
                        size="small"
                        color={profit < 0 ? 'error' : margin >= 30 ? 'success' : 'warning'}
                        variant="outlined"
                        label={`${profit >= 0 ? '+' : ''}$${profit.toFixed(2)} (${margin.toFixed(0)}%)`}
                      />
                    </TableCell>
                    <TableCell align="right">
                      <Typography variant="body2" fontWeight={700}>
                        {p.sold_count ?? 0} sold
                      </Typography>
                      {Number(p.in_carts_qty ?? 0) > 0 && (
                        <Typography variant="caption" color="secondary.main" fontWeight={700}>
                          {p.in_carts_qty} in carts ({p.in_carts_users})
                        </Typography>
                      )}
                    </TableCell>
                    <TableCell align="center">
                      <Stack direction="row" spacing={0.25} alignItems="center" justifyContent="center">
                        <IconButton
                          size="small"
                          disabled={p.stock <= 0}
                          onClick={() => handleAdjustStock(p, -1)}
                        >
                          <RemoveIcon fontSize="small" />
                        </IconButton>
                        <Chip
                          size="small"
                          label={p.stock}
                          color={p.stock === 0 ? 'error' : p.stock < 5 ? 'warning' : 'default'}
                          sx={{ minWidth: 38 }}
                        />
                        <IconButton size="small" onClick={() => handleAdjustStock(p, 5)}>
                          <AddIcon fontSize="small" />
                        </IconButton>
                      </Stack>
                    </TableCell>
                    <TableCell align="right" sx={{ whiteSpace: 'nowrap' }}>
                      <Tooltip title="Edit Costs & Details">
                        <IconButton size="small" color="primary" onClick={() => openEdit(p)}>
                          <EditOutlinedIcon fontSize="small" />
                        </IconButton>
                      </Tooltip>
                      <Tooltip title="Duplicate">
                        <IconButton size="small" onClick={() => handleDuplicate(p)}>
                          <ContentCopyOutlinedIcon fontSize="small" />
                        </IconButton>
                      </Tooltip>
                      <Tooltip title="Delete">
                        <IconButton size="small" color="error" onClick={() => setDeleteTarget(p)}>
                          <DeleteOutlineIcon fontSize="small" />
                        </IconButton>
                      </Tooltip>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </TableContainer>
      </Card>

      {/* Product & Procurement Cost Modal */}
      <Dialog open={dialogOpen} onClose={() => setDialogOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle>{editing ? 'Edit Product & Procurement Costs' : 'New Product & Costs'}</DialogTitle>
        <DialogContent dividers>
          <Stack spacing={2}>
            {formError && <Alert severity="error">{formError}</Alert>}
            <TextField
              label="Product Name"
              value={name}
              onChange={(e) => setName(e.target.value)}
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
              label="Image URL (optional)"
              value={imageUrl}
              onChange={(e) => setImageUrl(e.target.value)}
              fullWidth
            />

            <Stack direction="row" spacing={1.5}>
              <FormControl fullWidth>
                <InputLabel>Category</InputLabel>
                <Select
                  label="Category"
                  value={categoryId}
                  onChange={(e) => setCategoryId(e.target.value as number | '')}
                >
                  <MenuItem value="">None</MenuItem>
                  {categories.map((c) => (
                    <MenuItem key={c.id} value={c.id}>
                      {c.name}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
              <TextField
                label="Color"
                value={color}
                onChange={(e) => setColor(e.target.value)}
                sx={{ maxWidth: 135 }}
              />
              <TextField
                label="Size"
                value={size}
                onChange={(e) => setSize(e.target.value)}
                sx={{ maxWidth: 110 }}
              />
            </Stack>

            <Divider />

            <Typography variant="subtitle2" fontWeight={700}>
              Procurement, International Freight &amp; Pricing
            </Typography>
            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5}>
              <TextField
                label="Bought For / Supplier ($)"
                type="number"
                value={costPrice}
                onChange={(e) => setCostPrice(e.target.value)}
                fullWidth
              />
              <TextField
                label="Road / Int'l Shipping ($)"
                type="number"
                value={shippingCost}
                onChange={(e) => setShippingCost(e.target.value)}
                fullWidth
              />
              <TextField
                label="Customs & Other Fees ($)"
                type="number"
                value={customsCost}
                onChange={(e) => setCustomsCost(e.target.value)}
                fullWidth
              />
            </Stack>

            <Stack direction="row" spacing={1.5}>
              <TextField
                label="Selling Price ($)"
                type="number"
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                fullWidth
              />
              <TextField
                label="Warehouse Stock"
                type="number"
                value={stock}
                onChange={(e) => setStock(e.target.value)}
                fullWidth
              />
            </Stack>

            <Card sx={{ p: 1.75, bgcolor: 'background.default' }}>
              <Stack direction="row" justifyContent="space-between" flexWrap="wrap" gap={1}>
                <Typography variant="body2">
                  Total Landed Cost: <strong>${draftLanded.toFixed(2)}</strong>
                </Typography>
                <Typography
                  variant="body2"
                  color={draftProfit >= 0 ? 'success.main' : 'error.main'}
                  fontWeight={700}
                >
                  Unit Profit: {draftProfit >= 0 ? '+' : ''}${draftProfit.toFixed(2)} (
                  {draftMargin.toFixed(1)}%)
                </Typography>
              </Stack>
            </Card>
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDialogOpen(false)}>Cancel</Button>
          <Button variant="contained" onClick={handleSave}>
            Save Product
          </Button>
        </DialogActions>
      </Dialog>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Product?"
        description={`Are you sure you want to delete "${deleteTarget?.name}"?`}
        confirmLabel="Delete"
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </Box>
  );
}
