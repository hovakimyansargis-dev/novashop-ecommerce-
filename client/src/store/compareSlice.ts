import { createSlice, PayloadAction } from '@reduxjs/toolkit';

const STORAGE_KEY = 'shop_compare_ids';

function loadCompare(): number[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as number[]) : [];
  } catch {
    return [];
  }
}

const compareSlice = createSlice({
  name: 'compare',
  initialState: { ids: loadCompare() },
  reducers: {
    toggleCompare(state, action: PayloadAction<number>) {
      const idx = state.ids.indexOf(action.payload);
      if (idx >= 0) {
        state.ids.splice(idx, 1);
      } else if (state.ids.length < 4) {
        state.ids.push(action.payload);
      }
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state.ids));
    },
    clearCompare(state) {
      state.ids = [];
      localStorage.removeItem(STORAGE_KEY);
    },
  },
});

export const { toggleCompare, clearCompare } = compareSlice.actions;
export default compareSlice.reducer;
