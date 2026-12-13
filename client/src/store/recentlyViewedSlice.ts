import { createSlice, PayloadAction } from '@reduxjs/toolkit';
import { Product } from '../types/shop';

const STORAGE_KEY = 'shop_recent_products';

function loadRecent(): Product[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as Product[]) : [];
  } catch {
    return [];
  }
}

const recentlyViewedSlice = createSlice({
  name: 'recentlyViewed',
  initialState: { items: loadRecent() },
  reducers: {
    recordViewedProduct(state, action: PayloadAction<Product>) {
      state.items = [
        action.payload,
        ...state.items.filter((p) => p.id !== action.payload.id),
      ].slice(0, 8);
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state.items));
    },
  },
});

export const { recordViewedProduct } = recentlyViewedSlice.actions;
export default recentlyViewedSlice.reducer;
