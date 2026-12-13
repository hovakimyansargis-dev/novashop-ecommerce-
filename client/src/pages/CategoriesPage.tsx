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
  IconButton,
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
import { FormEvent, useState } from 'react';
import { ConfirmDialog } from '../components/ConfirmDialog';
import {
  useCreateCategoryMutation,
  useDeleteCategoryMutation,
  useGetCategoriesQuery,
  useUpdateCategoryMutation,
} from '../store/shopApi';
import { useAppDispatch } from '../store/store';
import { showSnackbar } from '../store/uiSlice';
import { Category } from '../types/shop';

export function CategoriesPage() {
  const dispatch = useAppDispatch();
  const { data: categories = [] } = useGetCategoriesQuery();
  const [createCategory, { isLoading }] = useCreateCategoryMutation();
  const [updateCategory] = useUpdateCategoryMutation();
  const [deleteCategory] = useDeleteCategoryMutation();

  const [name, setName] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [editTarget, setEditTarget] = useState<Category | null>(null);
  const [editName, setEditName] = useState('');
  const [deleteTarget, setDeleteTarget] = useState<Category | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    setError(null);
    try {
      await createCategory({ name: name.trim() }).unwrap();
      setName('');
      dispatch(showSnackbar({ message: 'Category added' }));
    } catch (err) {
      const apiErr = err as { data?: { error?: string } };
      setError(apiErr?.data?.error ?? 'Failed to add category.');
    }
  };

  const handleRename = async () => {
    if (!editTarget || !editName.trim()) return;
    try {
      await updateCategory({ id: editTarget.id, name: editName.trim() }).unwrap();
      dispatch(showSnackbar({ message: 'Category renamed' }));
      setEditTarget(null);
    } catch (err) {
      const apiErr = err as { data?: { error?: string } };
      dispatch(showSnackbar({ message: apiErr?.data?.error ?? 'Rename failed', severity: 'error' }));
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await deleteCategory(deleteTarget.id).unwrap();
      dispatch(showSnackbar({ message: `Deleted "${deleteTarget.name}"`, severity: 'info' }));
    } catch (err) {
      const apiErr = err as { data?: { error?: string } };
      dispatch(
        showSnackbar({
          message: apiErr?.data?.error ?? 'Failed to delete category.',
          severity: 'error',
        }),
      );
    } finally {
      setDeleteTarget(null);
    }
  };

  return (
    <Box maxWidth={780}>
      <Typography variant="h4" mb={0.5}>
        Categories ({categories.length})
      </Typography>
      <Typography variant="body2" color="text.secondary" mb={3}>
        Create, rename, or remove product categories.
      </Typography>

      <Card sx={{ p: 2.5, mb: 3 }}>
        <Box component="form" onSubmit={handleSubmit}>
          {error && (
            <Alert severity="error" sx={{ mb: 2 }}>
              {error}
            </Alert>
          )}
          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5}>
            <TextField
              size="small"
              label="New Category Name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              fullWidth
            />
            <Button
              type="submit"
              variant="contained"
              startIcon={<AddIcon />}
              disabled={isLoading || !name.trim()}
              sx={{ minWidth: 150 }}
            >
              Add Category
            </Button>
          </Stack>
        </Box>
      </Card>

      <Card>
        <TableContainer>
          <Table>
            <TableHead>
              <TableRow>
                <TableCell>ID</TableCell>
                <TableCell>Name</TableCell>
                <TableCell align="right">Products</TableCell>
                <TableCell align="right">Actions</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {categories.map((cat) => (
                <TableRow key={cat.id} hover>
                  <TableCell>#{cat.id}</TableCell>
                  <TableCell sx={{ fontWeight: 600 }}>{cat.name}</TableCell>
                  <TableCell align="right">
                    <Chip size="small" label={`${cat.product_count ?? 0} items`} variant="outlined" />
                  </TableCell>
                  <TableCell align="right">
                    <IconButton
                      size="small"
                      color="primary"
                      onClick={() => {
                        setEditTarget(cat);
                        setEditName(cat.name);
                      }}
                    >
                      <EditOutlinedIcon fontSize="small" />
                    </IconButton>
                    <IconButton
                      size="small"
                      color="error"
                      onClick={() => setDeleteTarget(cat)}
                    >
                      <DeleteOutlineIcon fontSize="small" />
                    </IconButton>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      </Card>

      <Dialog open={Boolean(editTarget)} onClose={() => setEditTarget(null)} maxWidth="xs" fullWidth>
        <DialogTitle>Rename Category</DialogTitle>
        <DialogContent>
          <TextField
            sx={{ mt: 1 }}
            label="Category Name"
            value={editName}
            onChange={(e) => setEditName(e.target.value)}
            fullWidth
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setEditTarget(null)}>Cancel</Button>
          <Button variant="contained" onClick={handleRename}>
            Save
          </Button>
        </DialogActions>
      </Dialog>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Category?"
        description={`Delete category "${deleteTarget?.name}"? Products in this category will become uncategorized.`}
        confirmLabel="Delete"
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </Box>
  );
}
