import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import ContentCopyIcon from '@mui/icons-material/ContentCopy';
import Inventory2OutlinedIcon from '@mui/icons-material/Inventory2Outlined';
import LocalShippingOutlinedIcon from '@mui/icons-material/LocalShippingOutlined';
import LocationOnOutlinedIcon from '@mui/icons-material/LocationOnOutlined';
import ScheduleOutlinedIcon from '@mui/icons-material/ScheduleOutlined';
import VerifiedOutlinedIcon from '@mui/icons-material/VerifiedOutlined';
import {
  Alert,
  Box,
  Card,
  Chip,
  IconButton,
  LinearProgress,
  Stack,
  Tooltip,
  Typography,
} from '@mui/material';
import { alpha } from '@mui/material/styles';
import { useAppDispatch } from '../store/store';
import { showSnackbar } from '../store/uiSlice';
import { OrderStatus, OrderTrackingEvent } from '../types/shop';

const STAGES: Array<{ key: OrderStatus; label: string }> = [
  { key: 'new', label: 'Order Placed' },
  { key: 'processing', label: 'Packed' },
  { key: 'paid', label: 'Ready / Verified' },
  { key: 'shipped', label: 'In Transit' },
  { key: 'completed', label: 'Delivered' },
];

export function ShipmentTimeline({
  status,
  trackingNumber,
  carrier,
  shippingAddress,
  estimatedDelivery,
  events = [],
}: {
  status: OrderStatus;
  trackingNumber?: string | null;
  carrier?: string | null;
  shippingAddress?: string | null;
  estimatedDelivery?: string | null;
  events?: OrderTrackingEvent[];
}) {
  const dispatch = useAppDispatch();
  const stageIdx = STAGES.findIndex((s) => s.key === status);
  const progressPct =
    status === 'cancelled'
      ? 0
      : stageIdx < 0
        ? 15
        : Math.round(((stageIdx + 1) / STAGES.length) * 100);

  const orderedEvents = [...events].reverse();

  return (
    <Card sx={{ p: 2.25, bgcolor: 'background.default' }}>
      {/* Courier Metadata Strip */}
      <Stack
        direction={{ xs: 'column', sm: 'row' }}
        justifyContent="space-between"
        alignItems={{ sm: 'center' }}
        spacing={1.5}
        mb={2}
      >
        <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap" useFlexGap>
          <LocalShippingOutlinedIcon color="primary" fontSize="small" />
          <Typography variant="subtitle2" fontWeight={800}>
            {carrier || 'NovaExpress Courier'}
          </Typography>
          {trackingNumber && (
            <Chip
              size="small"
              color="primary"
              variant="outlined"
              label={trackingNumber}
              sx={{ fontFamily: 'monospace', fontWeight: 700 }}
            />
          )}
          {trackingNumber && (
            <Tooltip title="Copy tracking number">
              <IconButton
                size="small"
                onClick={() => {
                  navigator.clipboard?.writeText(trackingNumber);
                  dispatch(showSnackbar({ message: `Copied ${trackingNumber}` }));
                }}
              >
                <ContentCopyIcon sx={{ fontSize: 15 }} />
              </IconButton>
            </Tooltip>
          )}
        </Stack>

        {estimatedDelivery && status !== 'cancelled' && (
          <Chip
            size="small"
            icon={
              status === 'completed' ? (
                <VerifiedOutlinedIcon sx={{ fontSize: 15 }} />
              ) : (
                <ScheduleOutlinedIcon sx={{ fontSize: 15 }} />
              )
            }
            color={status === 'completed' ? 'success' : 'info'}
            label={
              status === 'completed'
                ? 'Delivered'
                : `Est. Arrival: ${estimatedDelivery}`
            }
          />
        )}
      </Stack>

      {shippingAddress && (
        <Stack direction="row" spacing={0.75} alignItems="center" mb={2} color="text.secondary">
          <LocationOnOutlinedIcon sx={{ fontSize: 16 }} color="primary" />
          <Typography variant="caption" fontWeight={600}>
            Destination: {shippingAddress}
          </Typography>
        </Stack>
      )}

      {status === 'cancelled' ? (
        <Alert severity="error" sx={{ mb: orderedEvents.length ? 2 : 0 }}>
          Shipment cancelled — reserved inventory returned to warehouse stock.
        </Alert>
      ) : (
        <Box mb={2.5}>
          <LinearProgress
            variant="determinate"
            color={status === 'completed' ? 'success' : 'primary'}
            value={progressPct}
            sx={{ height: 8, borderRadius: 4, mb: 1.5 }}
          />
          <Stack direction="row" justifyContent="space-between" flexWrap="wrap" gap={0.5}>
            {STAGES.map((st, idx) => {
              const reached = idx <= stageIdx;
              const current = idx === stageIdx;
              return (
                <Stack key={st.key} direction="row" spacing={0.5} alignItems="center">
                  <CheckCircleIcon
                    sx={{
                      fontSize: 16,
                      color: reached
                        ? status === 'completed'
                          ? 'success.main'
                          : 'primary.main'
                        : 'text.disabled',
                    }}
                  />
                  <Typography
                    variant="caption"
                    fontWeight={current ? 800 : reached ? 600 : 400}
                    color={reached ? 'text.primary' : 'text.secondary'}
                  >
                    {st.label}
                  </Typography>
                </Stack>
              );
            })}
          </Stack>
        </Box>
      )}

      {/* Vertical Checkpoint Feed */}
      {orderedEvents.length > 0 && (
        <Stack spacing={0} sx={{ pl: 1, pt: 0.5 }}>
          {orderedEvents.map((ev, index) => {
            const isLatest = index === 0;
            return (
              <Stack key={ev.id} direction="row" spacing={1.75} sx={{ position: 'relative', pb: index === orderedEvents.length - 1 ? 0 : 2 }}>
                {index < orderedEvents.length - 1 && (
                  <Box
                    sx={{
                      position: 'absolute',
                      left: 6,
                      top: 16,
                      bottom: 0,
                      width: 2,
                      bgcolor: 'divider',
                    }}
                  />
                )}
                <Box
                  sx={{
                    width: 14,
                    height: 14,
                    borderRadius: '50%',
                    mt: 0.4,
                    flexShrink: 0,
                    bgcolor: isLatest ? 'primary.main' : 'divider',
                    boxShadow: (t) =>
                      isLatest ? `0 0 0 4px ${alpha(t.palette.primary.main, 0.22)}` : 'none',
                  }}
                />
                <Box flexGrow={1}>
                  <Stack
                    direction={{ xs: 'column', sm: 'row' }}
                    justifyContent="space-between"
                    alignItems={{ sm: 'center' }}
                  >
                    <Typography variant="body2" fontWeight={isLatest ? 800 : 600}>
                      {ev.title}
                    </Typography>
                    <Typography variant="caption" color="text.secondary">
                      {new Date(ev.created_at).toLocaleString()}
                    </Typography>
                  </Stack>
                  {(ev.location || ev.note) && (
                    <Typography variant="caption" color="text.secondary" display="block">
                      {ev.location ? `📍 ${ev.location}` : ''}
                      {ev.location && ev.note ? ' — ' : ''}
                      {ev.note ?? ''}
                    </Typography>
                  )}
                </Box>
              </Stack>
            );
          })}
        </Stack>
      )}

      {orderedEvents.length === 0 && status !== 'cancelled' && (
        <Stack direction="row" spacing={1} alignItems="center" color="text.secondary">
          <Inventory2OutlinedIcon fontSize="small" />
          <Typography variant="caption">
            Preparing shipment details at fulfillment center...
          </Typography>
        </Stack>
      )}
    </Card>
  );
}
