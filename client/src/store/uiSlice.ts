import { AlertColor } from '@mui/material';
import { createSlice, PayloadAction } from '@reduxjs/toolkit';

interface UiState {
  snackbar: {
    open: boolean;
    message: string;
    severity: AlertColor;
  };
  authDialogOpen: boolean;
}

const initialState: UiState = {
  snackbar: {
    open: false,
    message: '',
    severity: 'success',
  },
  authDialogOpen: false,
};

const uiSlice = createSlice({
  name: 'ui',
  initialState,
  reducers: {
    showSnackbar(
      state,
      action: PayloadAction<{ message: string; severity?: AlertColor }>,
    ) {
      state.snackbar = {
        open: true,
        message: action.payload.message,
        severity: action.payload.severity ?? 'success',
      };
    },
    hideSnackbar(state) {
      state.snackbar.open = false;
    },
    openAuthDialog(state) {
      state.authDialogOpen = true;
    },
    closeAuthDialog(state) {
      state.authDialogOpen = false;
    },
  },
});

export const { showSnackbar, hideSnackbar, openAuthDialog, closeAuthDialog } = uiSlice.actions;
export default uiSlice.reducer;
