import { createSlice, PayloadAction } from '@reduxjs/toolkit';

export type ThemePresetId = 'midnight' | 'light' | 'ocean' | 'forest' | 'royal' | 'sunset';

export interface ThemeState {
  preset: ThemePresetId;
  accent: string | null;
  adminStorePreview: boolean;
}

const STORAGE_KEY = 'shop_theme_prefs';

function loadThemePrefs(): ThemeState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { preset: 'midnight', accent: null, adminStorePreview: false };
    const parsed = JSON.parse(raw) as Partial<ThemeState>;
    return {
      preset: parsed.preset ?? 'midnight',
      accent: parsed.accent ?? null,
      adminStorePreview: false,
    };
  } catch {
    return { preset: 'midnight', accent: null, adminStorePreview: false };
  }
}

function persist(state: ThemeState) {
  localStorage.setItem(
    STORAGE_KEY,
    JSON.stringify({ preset: state.preset, accent: state.accent }),
  );
}

const themeSlice = createSlice({
  name: 'theme',
  initialState: loadThemePrefs(),
  reducers: {
    setThemePreset(state, action: PayloadAction<ThemePresetId>) {
      state.preset = action.payload;
      persist(state);
    },
    setAccentColor(state, action: PayloadAction<string | null>) {
      state.accent = action.payload;
      persist(state);
    },
    resetTheme(state) {
      state.preset = 'midnight';
      state.accent = null;
      persist(state);
    },
    setAdminStorePreview(state, action: PayloadAction<boolean>) {
      state.adminStorePreview = action.payload;
    },
  },
});

export const { setThemePreset, setAccentColor, resetTheme, setAdminStorePreview } =
  themeSlice.actions;
export default themeSlice.reducer;
