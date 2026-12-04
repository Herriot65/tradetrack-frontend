// Paint conventions only. Financial values and eligibility stay in existing services.
export const chartTheme = Object.freeze({
  profit: 'var(--profit)', loss: 'var(--loss)', neutral: 'var(--ink-muted)',
  grid: 'var(--hairline)', baseline: 'var(--hairline-strong)',
  line: 1.35, drawdownLine: 1.1, areaOpacity: 0.11, drawdownOpacity: 0.065,
  axisSize: 10, activeRadius: 2.5, barOpacity: 0.65,
});
// Preserve the existing heatmap scaling; constrain paint to a quiet, readable tint.
export function chartHeatmapTone(tone, token) {
  if (tone.intensity === 0) return tone;
  if (tone.background.includes("--ink-muted")) token = "ink-muted";
  return {background:`color-mix(in srgb, var(--${token}) ${8 + tone.intensity * 20}%, var(--surface-card))`,color:'var(--ink)'};
}
