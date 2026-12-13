import { Alert, Snackbar } from '@mui/material';
import { useAppDispatch, useAppSelector } from '../store/store';
import { hideSnackbar } from '../store/uiSlice';

export function AppSnackbar() {
  const dispatch = useAppDispatch();
  const { open, message, severity } = useAppSelector((state) => state.ui.snackbar);

  return (
    <Snackbar
      open={open}
      autoHideDuration={3500}
      onClose={() => dispatch(hideSnackbar())}
      anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
    >
      <Alert
        onClose={() => dispatch(hideSnackbar())}
        severity={severity}
        variant="filled"
        sx={{ width: '100%' }}
      >
        {message}
      </Alert>
    </Snackbar>
  );
}
