import { translate as t } from "@/i18n/language";
import { useLanguage } from "@/i18n/useLanguage";
import { useId, useState } from "react";
import {
  CartesianGrid,
  Line,
  ComposedChart,
  Area,
  ResponsiveContainer,
  ReferenceLine,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useEquityCurve } from "@/hooks/useEquityCurve";
import { formatDate, formatR } from "@/lib/formatters";

import {chartTheme as theme} from "@/components/charts/chartTheme";
import TooltipSurface from "@/components/charts/ChartTooltip";
import "@/components/charts/charts.css";
import ChartCard from "./ChartCard";
import EmptyState from "./EmptyState";
import ErrorMessage from "./ErrorMessage";

const PERIODS = [
  { value: "weekly", label: "Weekly" },
  { value: "monthly", label: "Monthly" },
  { value: "yearly", label: "Yearly" },
];

function ChartTooltip({ active, payload, label }) {
  useLanguage();
  if (!active || !payload?.length) return null;

  return (
    <TooltipSurface title={formatDate(label)}><p className="font-medium" style={{color:payload[0].value < 0 ? theme.loss : theme.profit}}>{formatR(payload[0].value)}</p></TooltipSurface>
  );
}

export default function EquityCurveChart({ series, normalized = false }) {
  useLanguage();
  const gradientId=useId().replaceAll(":", "");
  const [period, setPeriod] = useState("weekly");
  const query = useEquityCurve(period);
  const { loading, error, refetch } = series ? {loading:false,error:null,refetch:query.refetch} : query;
  const data = series ?? query.data;
  const values=(data??[]).map(p=>p.equity_r).filter(v=>v!=null && Number.isFinite(Number(v))).map(Number);
  const max=Math.max(0,...values),min=Math.min(0,...values);
  const split=max===min ? 0 : max/(max-min);

  const periodToggle = (
    <div className="flex gap-1">
      {PERIODS.map((p) => (
        <Button
          key={p.value}
          variant={period === p.value ? "default" : "outline"}
          size="xs"
          onClick={() => setPeriod(p.value)}
        >
          {p.label}
        </Button>
      ))}
    </div>
  );

  let content;

  if (loading) {
    content = <Skeleton className="h-[260px] w-full rounded-lg" />;
  } else if (error) {
    content = <ErrorMessage message={error} onRetry={refetch} />;
  } else if (!data?.length) {
    content = (
      <EmptyState
        title={t(normalized ? "No realized R data" : "No equity data yet")}
        description={t("Close some trades to see your cumulative R curve.")}
      />
    );
  } else {
    content = (
      <div className="nx-performance-plot"><ResponsiveContainer width="100%" height="100%" initialDimension={{width:300,height:224}}>
        <ComposedChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
          <defs><linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1"><stop offset={split} stopColor={theme.profit}/><stop offset={split} stopColor={theme.loss}/></linearGradient><linearGradient id={`${gradientId}-area`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={theme.profit} stopOpacity={theme.areaOpacity}/><stop offset={split} stopColor={theme.profit} stopOpacity="0.015"/><stop offset={split} stopColor={theme.loss} stopOpacity="0.015"/><stop offset="1" stopColor={theme.loss} stopOpacity={theme.areaOpacity}/></linearGradient></defs>
          <CartesianGrid
            strokeDasharray="2 5"
            strokeWidth={0.6}
            stroke={theme.grid}
            vertical={false}
          />
          <XAxis
            dataKey="date"
            tickFormatter={(v) => formatDate(v)}
            stroke="var(--ink-muted)"
            fontSize={theme.axisSize}
            tickLine={false}
            axisLine={false}
          />
          <YAxis
            tickFormatter={(v) => `${v}R`}
            stroke="var(--ink-muted)"
            fontSize={theme.axisSize}
            tickLine={false}
            axisLine={false}
            width={48}
          />
          <ReferenceLine y={0} stroke={theme.baseline} strokeWidth={0.75}/>
          <Tooltip content={<ChartTooltip />} cursor={{stroke:theme.baseline,strokeWidth:.75}} />
          <Area type="linear" dataKey="equity_r" baseValue={0} fill={`url(#${gradientId}-area)`} stroke="none" isAnimationActive={false} connectNulls={false} tooltipType="none"/>
          <Line
            type="linear"
            dataKey="equity_r"
            stroke={`url(#${gradientId})`}
            strokeWidth={theme.line}
            dot={false}
            activeDot={{ r: theme.activeRadius, stroke: "var(--surface-card)", strokeWidth: 1 }}
            isAnimationActive={false}
            connectNulls={false}
          />
        </ComposedChart>
      </ResponsiveContainer></div>
    );
  }

  return (
    <ChartCard
      title={t(normalized ? "Normalized R performance" : "Equity Curve")}
      description={t(normalized ? "Cumulative realized R, not account equity" : "Cumulative R over time")}
      action={series ? null : periodToggle}
    >
      {content}
    </ChartCard>
  );
}
