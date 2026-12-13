import { alpha, createTheme, Theme } from '@mui/material/styles';
import { ThemePresetId } from './store/themeSlice';

export interface PresetConfig {
  id: ThemePresetId;
  label: string;
  mode: 'dark' | 'light';
  bgDefault: string;
  bgPaper: string;
  primary: string;
  secondary: string;
  textPrimary: string;
  textSecondary: string;
  divider: string;
}

export const THEME_PRESETS: Record<ThemePresetId, PresetConfig> = {
  midnight: {
    id: 'midnight',
    label: 'Midnight Cyan',
    mode: 'dark',
    bgDefault: '#06131f',
    bgPaper: '#0b1d2c',
    primary: '#22d3ee',
    secondary: '#38bdf8',
    textPrimary: '#f0f9ff',
    textSecondary: '#9fb9ca',
    divider: '#21445a',
  },
  light: {
    id: 'light',
    label: 'Daylight Clean',
    mode: 'light',
    bgDefault: '#f4f7fb',
    bgPaper: '#ffffff',
    primary: '#0284c7',
    secondary: '#0ea5e9',
    textPrimary: '#0f172a',
    textSecondary: '#475569',
    divider: '#e2e8f0',
  },
  ocean: {
    id: 'ocean',
    label: 'Deep Ocean',
    mode: 'dark',
    bgDefault: '#07192e',
    bgPaper: '#0d2542',
    primary: '#38bdf8',
    secondary: '#60a5fa',
    textPrimary: '#f0f9ff',
    textSecondary: '#94a3b8',
    divider: '#1e3a5f',
  },
  forest: {
    id: 'forest',
    label: 'Forest Emerald',
    mode: 'dark',
    bgDefault: '#051914',
    bgPaper: '#0b2922',
    primary: '#10b981',
    secondary: '#34d399',
    textPrimary: '#ecfdf5',
    textSecondary: '#9ca3af',
    divider: '#1a473a',
  },
  royal: {
    id: 'royal',
    label: 'Royal Amethyst',
    mode: 'dark',
    bgDefault: '#0f0a21',
    bgPaper: '#181134',
    primary: '#a78bfa',
    secondary: '#c084fc',
    textPrimary: '#f5f3ff',
    textSecondary: '#a5b4fc',
    divider: '#2e2257',
  },
  sunset: {
    id: 'sunset',
    label: 'Sunset Amber',
    mode: 'dark',
    bgDefault: '#180d10',
    bgPaper: '#261419',
    primary: '#fb923c',
    secondary: '#f472b6',
    textPrimary: '#fff7ed',
    textSecondary: '#d6bcab',
    divider: '#46252d',
  },
};

export const ACCENT_SWATCHES = [
  '#22d3ee',
  '#3b82f6',
  '#a78bfa',
  '#ec4899',
  '#10b981',
  '#f59e0b',
  '#fb7185',
  '#84cc16',
];

export function buildAppTheme(presetId: ThemePresetId, customAccent: string | null): Theme {
  const preset = THEME_PRESETS[presetId] ?? THEME_PRESETS.midnight;
  const primaryMain = customAccent || preset.primary;

  return createTheme({
    palette: {
      mode: preset.mode,
      primary: {
        main: primaryMain,
        contrastText: preset.mode === 'dark' ? '#06131f' : '#ffffff',
      },
      secondary: {
        main: preset.secondary,
      },
      success: {
        main: '#16a34a',
        light: '#22c55e',
      },
      error: {
        main: '#dc2626',
        light: '#ef4444',
      },
      warning: {
        main: '#f59e0b',
      },
      background: {
        default: preset.bgDefault,
        paper: preset.bgPaper,
      },
      text: {
        primary: preset.textPrimary,
        secondary: preset.textSecondary,
      },
      divider: preset.divider,
    },
    typography: {
      fontFamily: '"Inter", "Roboto", "Helvetica", "Arial", sans-serif',
      h2: { fontWeight: 800, letterSpacing: '-0.03em' },
      h4: { fontWeight: 700, letterSpacing: '-0.02em' },
      h6: { fontWeight: 600 },
    },
    shape: { borderRadius: 12 },
    components: {
      MuiCssBaseline: {
        styleOverrides: {
          html: {
            scrollbarWidth: 'none',
            msOverflowStyle: 'none',
          },
          'html::-webkit-scrollbar': {
            display: 'none',
            width: 0,
            height: 0,
          },
          body: {
            scrollbarWidth: 'none',
            msOverflowStyle: 'none',
          },
          'body::-webkit-scrollbar': {
            display: 'none',
            width: 0,
            height: 0,
          },
          '*': {
            scrollbarWidth: 'thin',
            scrollbarColor: `${alpha(primaryMain, 0.55)} transparent`,
          },
          '*::-webkit-scrollbar': {
            width: 10,
            height: 10,
          },
          '*::-webkit-scrollbar-track': {
            background: alpha(preset.divider, 0.35),
            borderRadius: 10,
          },
          '*::-webkit-scrollbar-thumb': {
            background: `linear-gradient(180deg, ${alpha(primaryMain, 0.85)}, ${alpha(preset.secondary, 0.75)})`,
            borderRadius: 10,
            border: `2px solid ${preset.bgDefault}`,
            backgroundClip: 'padding-box',
          },
          '*::-webkit-scrollbar-thumb:hover': {
            background: primaryMain,
            backgroundClip: 'padding-box',
          },
          '*::-webkit-scrollbar-corner': {
            background: 'transparent',
          },
        },
      },
      MuiCard: {
        defaultProps: { elevation: 0 },
        styleOverrides: {
          root: {
            backgroundColor: preset.bgPaper,
            border: `1px solid ${preset.divider}`,
            transition: 'transform 0.2s ease, box-shadow 0.2s ease, border-color 0.2s ease',
          },
        },
      },
      MuiPaper: {
        styleOverrides: {
          root: { backgroundImage: 'none' },
        },
      },
      MuiButton: {
        styleOverrides: {
          root: {
            textTransform: 'none',
            fontWeight: 600,
            borderRadius: 10,
          },
          containedPrimary: {
            boxShadow: `0 4px 14px ${alpha(primaryMain, 0.28)}`,
          },
        },
      },
      MuiChip: {
        styleOverrides: {
          root: { fontWeight: 600 },
        },
      },
    },
  });
}
