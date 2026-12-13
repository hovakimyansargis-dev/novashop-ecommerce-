import CheckIcon from '@mui/icons-material/Check';
import PaletteOutlinedIcon from '@mui/icons-material/PaletteOutlined';
import RestartAltIcon from '@mui/icons-material/RestartAlt';
import {
  Box,
  Button,
  ButtonBase,
  Divider,
  Grid2,
  IconButton,
  Popover,
  Stack,
  Tooltip,
  Typography,
} from '@mui/material';
import { alpha } from '@mui/material/styles';
import { useState } from 'react';
import { useAppDispatch, useAppSelector } from '../store/store';
import {
  resetTheme,
  setAccentColor,
  setThemePreset,
  ThemePresetId,
} from '../store/themeSlice';
import { ACCENT_SWATCHES, THEME_PRESETS } from '../theme';

export function ThemeCustomizerPopover() {
  const [anchorEl, setAnchorEl] = useState<HTMLElement | null>(null);
  const dispatch = useAppDispatch();
  const { preset, accent } = useAppSelector((s) => s.theme);

  const activeAccent = accent || THEME_PRESETS[preset].primary;

  return (
    <>
      <Tooltip title="Customize Theme & Colors">
        <IconButton
          color="primary"
          aria-label="Customize theme and colors"
          onClick={(e) => setAnchorEl(e.currentTarget)}
          sx={{ bgcolor: (t) => alpha(t.palette.primary.main, 0.1) }}
        >
          <PaletteOutlinedIcon fontSize="small" />
        </IconButton>
      </Tooltip>

      <Popover
        open={Boolean(anchorEl)}
        anchorEl={anchorEl}
        onClose={() => setAnchorEl(null)}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
        transformOrigin={{ vertical: 'top', horizontal: 'right' }}
        slotProps={{ paper: { sx: { width: 310, p: 2.25, mt: 1 } } }}
      >
        <Stack direction="row" justifyContent="space-between" alignItems="center" mb={1.5}>
          <Typography variant="subtitle1" fontWeight={700}>
            Theme &amp; Colors
          </Typography>
          <Button
            size="small"
            startIcon={<RestartAltIcon fontSize="small" />}
            onClick={() => dispatch(resetTheme())}
          >
            Reset
          </Button>
        </Stack>

        <Typography variant="caption" color="text.secondary" fontWeight={600} display="block" mb={1}>
          THEME PRESET
        </Typography>
        <Grid2 container spacing={1} mb={2}>
          {(Object.keys(THEME_PRESETS) as ThemePresetId[]).map((id) => {
            const p = THEME_PRESETS[id];
            const selected = preset === id;
            return (
              <Grid2 key={id} size={6}>
                <ButtonBase
                  onClick={() => dispatch(setThemePreset(id))}
                  sx={{
                    width: '100%',
                    p: 1,
                    borderRadius: 2,
                    border: '1.5px solid',
                    borderColor: selected ? 'primary.main' : 'divider',
                    justifyContent: 'flex-start',
                    gap: 1,
                    bgcolor: p.bgPaper,
                    color: p.textPrimary,
                  }}
                >
                  <Box
                    sx={{
                      width: 16,
                      height: 16,
                      borderRadius: '50%',
                      bgcolor: p.primary,
                      flexShrink: 0,
                    }}
                  />
                  <Typography variant="caption" fontWeight={700} noWrap>
                    {p.label}
                  </Typography>
                </ButtonBase>
              </Grid2>
            );
          })}
        </Grid2>

        <Divider sx={{ my: 1.5 }} />

        <Typography variant="caption" color="text.secondary" fontWeight={600} display="block" mb={1}>
          ACCENT COLOR
        </Typography>
        <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
          {ACCENT_SWATCHES.map((swatch) => {
            const selected = activeAccent.toLowerCase() === swatch.toLowerCase();
            return (
              <ButtonBase
                key={swatch}
                onClick={() => dispatch(setAccentColor(swatch))}
                sx={{
                  width: 30,
                  height: 30,
                  borderRadius: '50%',
                  bgcolor: swatch,
                  color: '#06131f',
                  border: selected ? '2px solid white' : '1px solid rgba(0,0,0,0.2)',
                  boxShadow: selected ? `0 0 0 2px ${swatch}` : 'none',
                }}
              >
                {selected && <CheckIcon sx={{ fontSize: 16 }} />}
              </ButtonBase>
            );
          })}
        </Stack>
      </Popover>
    </>
  );
}
