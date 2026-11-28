/**
 * Option A: Sovereign Oxford & Burnished Teal — Executive Recharts Theme
 * Desaturated, boardroom-grade mineral pigments anchored to UniSmart AI (#16345C & #10A6A6).
 */

export const EXECUTIVE_CHART_COLORS = {
  teal: '#10A6A6',        // Imperial Precision Teal (Primary active series)
  sapphire: '#2B5B9E',    // Oxford Sapphire (Institutional / Faculty comparison)
  gold: '#C59B27',        // Burnished Champagne Gold (Honors, Targets, Fiscal benchmarks)
  slate: '#64748B',       // Architectural Slate (Capacity / Remaining baseline)
  emerald: '#159E71',     // Botanical Emerald (Compliant, Clean, Fee Collected)
  amber: '#D4882A',       // Burnished Amber (Borderline / Probation Watch)
  crimson: '#C94A5A',     // Editorial Terracotta Crimson (Debarment / Attrition / Breach)
};

export const EXECUTIVE_CATEGORICAL = [
  EXECUTIVE_CHART_COLORS.teal,
  EXECUTIVE_CHART_COLORS.sapphire,
  EXECUTIVE_CHART_COLORS.gold,
  EXECUTIVE_CHART_COLORS.emerald,
  EXECUTIVE_CHART_COLORS.slate,
  EXECUTIVE_CHART_COLORS.crimson,
];

export const EXECUTIVE_GRID_PROPS = {
  strokeDasharray: '3 3',
  stroke: 'hsl(var(--border))',
  opacity: 0.55,
};

export const EXECUTIVE_AXIS_TICK = {
  fontSize: 11,
  fill: 'hsl(var(--muted-foreground))',
};

export const EXECUTIVE_AXIS_LINE = {
  stroke: 'hsl(var(--border))',
  opacity: 0.7,
};

export const EXECUTIVE_TOOLTIP_STYLE = {
  backgroundColor: 'hsl(var(--popover))',
  borderColor: 'hsl(var(--border))',
  borderRadius: '0.75rem',
  color: 'hsl(var(--popover-foreground))',
  fontSize: '12px',
  fontWeight: 600,
  padding: '0.6rem 0.85rem',
  boxShadow: '0 12px 30px -6px rgba(6, 10, 19, 0.32)',
};

export const EXECUTIVE_TOOLTIP_LABEL_STYLE = {
  color: 'hsl(var(--foreground))',
  fontWeight: 700,
  marginBottom: '0.25rem',
};

export const EXECUTIVE_TOOLTIP_ITEM_STYLE = {
  color: 'hsl(var(--muted-foreground))',
  fontWeight: 600,
  padding: '1px 0',
};
