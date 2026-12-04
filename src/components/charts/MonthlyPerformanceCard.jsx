import {useId, useState} from 'react';
import {getLanguage} from '@/i18n/language';
import {useLanguage} from '@/i18n/useLanguage';
import {useChartWidth} from '@/hooks/useChartWidth';
import {formatAxisTick, formatValue, niceTicks} from '@/lib/analytics';
import AnalyticsCard, {CardHeading, EmptyChart} from '@/components/analytics/AnalyticsCard';
import {chartTheme as theme} from './chartTheme';

// Presentation of existing monthly aggregates only; never sum percentages or currencies here.
export default function MonthlyPerformanceCard({rows, unit='R', currency='USD', onOpenMonth, truncated=false, unavailable, detail='Closed trade results by entry month'}) {
  const {t}=useLanguage();
  const id=useId().replaceAll(':','');
  const [ref,width]=useChartWidth();
  const [year,setYear]=useState(null);
  const [active,setActive]=useState(null);
  const years=[...new Set(rows.map(row=>row.date.slice(0,4)))].sort();
  const selectedYear=years.includes(year)?year:years.at(-1);
  const data=rows.filter(row=>row.date.startsWith(selectedYear)).sort((a,b)=>a.date.localeCompare(b.date));
  const values=data.map(row=>row.value).filter(value=>value!==null && value!==undefined && Number.isFinite(Number(value))).map(Number);
  const ticks=niceTicks(Math.min(0,...values),Math.max(0,...values),4);
  const low=ticks[0],high=ticks.at(-1);
  const left=unit==='USD'?68:48;
  const valueLabel=value=>unit==='USD'&&value!=null?`${currency} ${formatValue(value,unit).replace('$','')}`:formatValue(value,unit);
  const axisLabel=value=>unit==='USD'?`${currency} ${formatAxisTick(value,unit).replace('$','')}`:formatAxisTick(value,unit);
  const plotHeight=width<500?164:196;
  const height=plotHeight+44, right=width-16;
  const y=value=>12+plotHeight-(value-low)/(high-low)*plotHeight;
  const slot=(width-left-16)/Math.max(1,data.length), barWidth=Math.min(32,slot*.58);
  const label=row=>new Intl.DateTimeFormat(getLanguage(),{month:'short',timeZone:'UTC'}).format(new Date(`${row.date.slice(0,10)}T12:00:00Z`));
  const point=data.find(row=>row.date===active);
  const readout=point?`${label(point)} ${selectedYear} · ${valueLabel(point.value)}${point.count==null?'':` · ${point.count} ${t('trades')}`}`:t('Tap a month to inspect performance');
  return <AnalyticsCard className="nx-monthly-performance">
    <CardHeading title={t('Monthly performance')} detail={t(detail)} action={years.length>1?<select aria-label={t('Monthly performance year')} value={selectedYear} onChange={event=>{setYear(event.target.value);setActive(null);}} className="rounded-md border border-hairline bg-surface-card px-2 py-1 text-[11px] text-ink-secondary">{years.map(value=><option key={value}>{value}</option>)}</select>:selectedYear?<span className="text-[11px] tabular-nums text-ink-muted">{selectedYear}</span>:null}/>
    <p className="min-h-8 px-4 pt-2 text-[12px] text-ink-muted min-[900px]:px-5" aria-live="polite">{readout}</p>
    <div ref={ref}>{unavailable?<EmptyChart className="h-[208px]">{t(unavailable)}</EmptyChart>:!values.length?<EmptyChart className="h-[208px]">{t(data.length?'No available monthly values':'No closed trades in this range.')}</EmptyChart>:<svg viewBox={`0 0 ${width} ${height}`} style={{height,touchAction:'pan-y'}} className="mb-3 block w-full" role="group" aria-label={t('Monthly performance chart')}>
      <defs>
        <linearGradient id={`${id}-profit`} x1="0" y1="0" x2="0" y2="1"><stop stopColor={theme.profit} stopOpacity="0.14"/><stop offset="1" stopColor={theme.profit} stopOpacity="0.64"/></linearGradient>
        <linearGradient id={`${id}-loss`} x1="0" y1="0" x2="0" y2="1"><stop stopColor={theme.loss} stopOpacity="0.64"/><stop offset="1" stopColor={theme.loss} stopOpacity="0.14"/></linearGradient>
      </defs>
      {ticks.map(value=><g key={value}><line x1={left} x2={right} y1={y(value)} y2={y(value)} stroke={value===0?theme.baseline:theme.grid} strokeWidth={value===0?.8:.5} strokeDasharray={value===0?undefined:'2 6'}/><text x={left-8} y={y(value)+3} textAnchor="end" fontSize={theme.axisSize} fill={theme.neutral}>{axisLabel(value)}</text></g>)}
      {data.map((row,index)=>{
        const valid=row.value!==null && row.value!==undefined && Number.isFinite(Number(row.value));
        const center=left+(index+.5)*slot;
        const inspect=()=>setActive(row.date);
        return <g key={row.date} role="button" tabIndex={0} aria-label={`${label(row)} ${selectedYear}: ${valueLabel(row.value)}`} className="outline-none" onPointerEnter={inspect} onPointerDown={inspect} onPointerLeave={event=>{if(event.pointerType!=="touch")setActive(null);}} onFocus={inspect} onBlur={()=>setActive(null)} onClick={()=>onOpenMonth?.(Number(selectedYear),Number(row.date.slice(5,7))-1)} onKeyDown={event=>{if(event.key==='Enter'||event.key===' '){event.preventDefault();onOpenMonth?.(Number(selectedYear),Number(row.date.slice(5,7))-1);}}}>
          <rect x={left+index*slot} y="8" width={slot} height={plotHeight+24} fill={point===row?'var(--surface-raised)':'transparent'}/>
          {valid&&<rect data-month={row.date} data-value={row.value} x={center-barWidth/2} y={Math.min(y(Number(row.value)),y(0))} width={barWidth} height={Math.abs(y(Number(row.value))-y(0))} rx="2" fill={`url(#${id}-${Number(row.value)<0?'loss':'profit'})`} stroke={Number(row.value)<0?theme.loss:theme.profit} strokeOpacity="0.18" strokeWidth="0.5"/>}
          {(width>=500||data.length<=8||index%2===0||index===data.length-1)&&<text x={center} y={height-9} textAnchor="middle" fontSize={theme.axisSize} fill={theme.neutral}>{label(row)}</text>}
        </g>;
      })}
    </svg>}</div>
    {truncated&&<p role="status" className="px-4 pb-4 text-xs text-ink-muted">{t('Results truncated; narrow your filters.')}</p>}
  </AnalyticsCard>;
}
