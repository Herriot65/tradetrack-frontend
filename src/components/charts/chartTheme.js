// Paint conventions only. Financial values and eligibility stay in existing services.
export const chartTheme = Object.freeze({
  profit: 'var(--profit)', loss: 'var(--loss)', neutral: 'var(--ink-muted)',
  grid: 'var(--hairline)', baseline: 'var(--hairline-strong)',
  line: 1, drawdownLine: 1.1, drawdownOpacity: 0.065,
  equityProfit: 'var(--equity-profit)', equityLoss: 'var(--equity-loss)',
  areaOpacity: 'var(--equity-area-opacity)', areaMidOpacity: 'var(--equity-area-mid-opacity)',
  areaBaseOpacity: 0.035, outlineOpacity: 0.4,
  axisSize: 10, activeRadius: 2.5, barOpacity: 0.65,
});
// Preserve the existing heatmap scaling; constrain paint to a quiet, readable tint.
export function chartHeatmapTone(tone, token) {
  if (tone.intensity === 0) return tone;
  if (tone.background.includes("--ink-muted")) token = "ink-muted";
  return {background:`color-mix(in srgb, var(--${token}) ${8 + tone.intensity * 20}%, var(--surface-card))`,color:'var(--ink)'};
}
