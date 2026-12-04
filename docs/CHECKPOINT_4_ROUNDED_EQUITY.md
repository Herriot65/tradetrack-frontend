# Equity rendering from the supplied component

The user's SVG snippet is now the basis for the equity connector and gradient. Original page layouts remain: Trade status beside Dashboard equity; Win/loss and Profit/loss beside individual Analytics equity/drawdown; global performance full width. No monthly bar chart is added.

## What was adopted

- The exact midpoint cubic construction: `C(midX, y0, midX, y1, x1, y1)`, with horizontal tangents at each observed point. Individual SVG charts use a shared geometry helper; global Recharts charts use the equivalent built-in `bumpX` curve.
- Fixed-frame `gradientUnits="userSpaceOnUse"` shading, rather than stretching a transparent gradient over the path's bounding box. Dark mode uses the supplied `#2d6a45` → `#121d17` palette. The gradient starts at the same proportional height as y=139 within the snippet's 57..389 plot frame. Light mode has its own theme-aware palette.
- Filled area without a visible outline, with a clear zero baseline. Existing tooltip and touch/keyboard inspection are retained.

## Safe adaptations

Auto-scaling and unit-aware labels remain instead of forcing the sample's `max=40`, fixed pixel dimensions or title on every journal. Responsive plot sizing preserves readable mobile labels. The fill closes at zero and negative regions use loss colors, avoiding green negative performance. Missing observations split paths rather than becoming zero. Existing drawdown uses its original linear path; it is not recalculated or rounded.

This changes displayed connectors between observations, not recorded observations or financial calculations. Each cubic segment stays inside the rectangle defined by its endpoints: its vertical derivative is `6t(1-t)(y1-y0)` and cannot reverse sign between them. Hence it introduces no overshoot or new peaks/troughs. Every endpoint is preserved. Tooltip values remain recorded values; no financial metric is calculated from interpolated positions.

Global normalized R remains distinct from financial account equity. Existing exact trade-level drawdown scalar, bucketed series, unavailable global percentage returns, separated currencies, scope/date/type/sample filters and truncation labels retain their contracts.

## Review and validation

[Current rendered screenshots and results](review/equity-rounded/README.md)

Five new geometry checks cover the supplied cubic commands, equality with Recharts `bumpX`, dense monotonic/bounded sampling of rising/falling/flat/sign-crossing segments, gaps versus real zero, and the reference gradient frame. The configured frontend suite now includes ten test files. Current browser results, numerical comparison, lint/build and real Django/PostgreSQL acceptance are linked in the review directory.

No backend runtime, model, migration, API or financial-definition changes. Existing Coach/cloud-draft/theme-fixture debt remains documented; the full backend suite is not rerun for this paint/interpolation change. The supplied code supersedes the earlier linear-only rendering guidance; product visual acceptance remains open. Existing Phase A branches/draft PRs remain unmerged and undeployed.

Executed results: ten frontend test files pass, including all five new geometry checks; lint and production build pass. The 32 scope/page/theme/viewport browser views pass, and all KPI/status/table values match the previous delivery. Positive/negative/mixed/missing/empty/truncated scenarios and the final built frontend → Django → isolated PostgreSQL workflow pass. Source implementation: `5331424`.
