import { createSlice, PayloadAction } from '@reduxjs/toolkit';

const STORAGE_KEY = 'shop_wishlist';

function loadWishlist(): number[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as number[]) : [];
  } catch {
    return [];
  }
}

const wishlistSlice = createSlice({
  name: 'wishlist',
  initialState: { ids: loadWishlist() },
  reducers: {
    toggleWishlist(state, action: PayloadAction<number>) {
      const idx = state.ids.indexOf(action.payload);
      if (idx >= 0) {
        state.ids.splice(idx, 1);
      } else {
        state.ids.push(action.payload);
      }
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state.ids));
    },
    clearWishlist(state) {
      state.ids = [];
      localStorage.removeItem(STORAGE_KEY);
    },
  },
});

export const { toggleWishlist, clearWishlist } = wishlistSlice.actions;
export default wishlistSlice.reducer;
