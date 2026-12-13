import { Box, Stack, Tooltip, Typography } from '@mui/material';
import { useTheme } from '@mui/material/styles';

export interface DonutSegment {
  label: string;
  value: number;
  color: string;
}

export function SvgDonutChart({
  segments,
  centerLabel,
  centerValue,
  size = 164,
}: {
  segments: DonutSegment[];
  centerLabel: string;
  centerValue: string;
  size?: number;
}) {
  const total = Math.max(
    0.0001,
    segments.reduce((s, seg) => s + Math.max(0, seg.value), 0),
  );
  const strokeWidth = 22;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;

  let cumulative = 0;

  return (
    <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2.5} alignItems="center">
      <Box sx={{ position: 'relative', width: size, height: size, flexShrink: 0 }}>
        <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke="rgba(148, 163, 184, 0.16)"
            strokeWidth={strokeWidth}
          />
          {segments.map((seg) => {
            const val = Math.max(0, seg.value);
            const dash = (val / total) * circumference;
            const offset = circumference - (cumulative / total) * circumference;
            cumulative += val;
            if (val <= 0) return null;
            return (
              <circle
                key={seg.label}
                cx={size / 2}
                cy={size / 2}
                r={radius}
                fill="none"
                stroke={seg.color}
                strokeWidth={strokeWidth}
                strokeDasharray={`${dash} ${circumference - dash}`}
                strokeDashoffset={offset}
                transform={`rotate(-90 ${size / 2} ${size / 2})`}
              />
            );
          })}
        </svg>
        <Stack
          alignItems="center"
          justifyContent="center"
          sx={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}
        >
          <Typography variant="caption" color="text.secondary" fontWeight={700}>
            {centerLabel}
          </Typography>
          <Typography variant="subtitle1" fontWeight={800}>
            {centerValue}
          </Typography>
        </Stack>
      </Box>

      <Stack spacing={1} flexGrow={1} width="100%">
        {segments.map((seg) => {
          const pct = total > 0 ? ((Math.max(0, seg.value) / total) * 100).toFixed(1) : '0.0';
          return (
            <Stack key={seg.label} direction="row" justifyContent="space-between" alignItems="center">
              <Stack direction="row" spacing={1} alignItems="center">
                <Box sx={{ width: 11, height: 11, borderRadius: '50%', bgcolor: seg.color }} />
                <Typography variant="body2" fontWeight={600}>
                  {seg.label}
                </Typography>
              </Stack>
              <Typography variant="caption" color="text.secondary" fontWeight={700}>
                {pct}% (${seg.value.toLocaleString('en-US', { maximumFractionDigits: 0 })})
              </Typography>
            </Stack>
          );
        })}
      </Stack>
    </Stack>
  );
}

export function SvgAreaTrendChart({
  data,
}: {
  data: Array<{ day: string; revenue: number; cost: number; profit: number; orders: number }>;
}) {
  const theme = useTheme();
  if (data.length === 0) {
    return (
      <Typography variant="body2" color="text.secondary" py={4}>
        No daily trend points available yet.
      </Typography>
    );
  }

  const width = 680;
  const height = 210;
  const padX = 32;
  const padTop = 18;
  const padBottom = 28;
  const plotW = width - padX * 2;
  const plotH = height - padTop - padBottom;

  const maxVal = Math.max(1, ...data.map((d) => Math.max(d.revenue, d.profit)));
  const stepX = data.length > 1 ? plotW / (data.length - 1) : 0;

  const pointsRev = data.map((d, idx) => ({
    x: padX + idx * stepX,
    y: padTop + plotH - (d.revenue / maxVal) * plotH,
    d,
  }));
  const pointsProf = data.map((d, idx) => ({
    x: padX + idx * stepX,
    y: padTop + plotH - (Math.max(0, d.profit) / maxVal) * plotH,
    d,
  }));

  const linePath = (pts: Array<{ x: number; y: number }>) =>
    pts.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ');

  const areaPath = (pts: Array<{ x: number; y: number }>) =>
    `${linePath(pts)} L ${pts[pts.length - 1].x.toFixed(1)} ${padTop + plotH} L ${pts[0].x.toFixed(1)} ${padTop + plotH} Z`;

  return (
    <Box sx={{ width: '100%', overflowX: 'auto' }}>
      <svg viewBox={`0 0 ${width} ${height}`} style={{ width: '100%', minWidth: 480, height: 215 }}>
        <defs>
          <linearGradient id="revAreaGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={theme.palette.primary.main} stopOpacity="0.38" />
            <stop offset="100%" stopColor={theme.palette.primary.main} stopOpacity="0.02" />
          </linearGradient>
          <linearGradient id="profAreaGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={theme.palette.success.main} stopOpacity="0.42" />
            <stop offset="100%" stopColor={theme.palette.success.main} stopOpacity="0.03" />
          </linearGradient>
        </defs>

        {[0.25, 0.5, 0.75, 1].map((g) => {
          const y = padTop + plotH - g * plotH;
          return (
            <line
              key={g}
              x1={padX}
              y1={y}
              x2={width - padX}
              y2={y}
              stroke={theme.palette.divider}
              strokeDasharray="4 4"
            />
          );
        })}

        <path d={areaPath(pointsRev)} fill="url(#revAreaGrad)" />
        <path
          d={linePath(pointsRev)}
          fill="none"
          stroke={theme.palette.primary.main}
          strokeWidth={2.75}
        />

        <path d={areaPath(pointsProf)} fill="url(#profAreaGrad)" />
        <path
          d={linePath(pointsProf)}
          fill="none"
          stroke={theme.palette.success.main}
          strokeWidth={2.5}
        />

        {pointsRev.map((pt) => (
          <g key={pt.d.day}>
            <Tooltip
              title={`${pt.d.day}: Sales $${pt.d.revenue.toFixed(2)} • Cost $${pt.d.cost.toFixed(2)} • Net Profit +$${pt.d.profit.toFixed(2)} (${pt.d.orders} orders)`}
            >
              <circle
                cx={pt.x}
                cy={pt.y}
                r={5}
                fill={theme.palette.primary.main}
                style={{ cursor: 'pointer' }}
              />
            </Tooltip>
            <text
              x={pt.x}
              y={height - 8}
              textAnchor="middle"
              fontSize="11"
              fill={theme.palette.text.secondary}
            >
              {pt.d.day}
            </text>
          </g>
        ))}
      </svg>
    </Box>
  );
}
