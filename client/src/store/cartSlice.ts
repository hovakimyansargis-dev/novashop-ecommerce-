import { createSlice, PayloadAction } from '@reduxjs/toolkit';
import { Product } from '../types/shop';

export interface CartItem {
  product: Product;
  quantity: number;
}

interface CartState {
  items: CartItem[];
  drawerOpen: boolean;
}

const initialState: CartState = {
  items: [],
  drawerOpen: false,
};

const cartSlice = createSlice({
  name: 'cart',
  initialState,
  reducers: {
    addToCart(state, action: PayloadAction<Product>) {
      const existing = state.items.find((item) => item.product.id === action.payload.id);
      if (existing) {
        if (existing.quantity < action.payload.stock) {
          existing.quantity += 1;
        }
      } else if (action.payload.stock > 0) {
        state.items.push({ product: action.payload, quantity: 1 });
      }
    },
    updateQuantity(state, action: PayloadAction<{ productId: number; quantity: number }>) {
      const item = state.items.find((i) => i.product.id === action.payload.productId);
      if (!item) return;
      if (action.payload.quantity <= 0) {
        state.items = state.items.filter((i) => i.product.id !== action.payload.productId);
      } else {
        item.quantity = Math.min(action.payload.quantity, item.product.stock);
      }
    },
    removeFromCart(state, action: PayloadAction<number>) {
      state.items = state.items.filter((i) => i.product.id !== action.payload);
    },
    clearCart(state) {
      state.items = [];
    },
    setCartDrawerOpen(state, action: PayloadAction<boolean>) {
      state.drawerOpen = action.payload;
    },
  },
});

export const { addToCart, updateQuantity, removeFromCart, clearCart, setCartDrawerOpen } =
  cartSlice.actions;

export default cartSlice.reducer;
