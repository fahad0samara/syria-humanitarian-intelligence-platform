'use client';

import { useMemo, useState } from 'react';
import { ArrowUpRight, ArrowDownRight, ChevronRight } from 'lucide-react';
import type {
  AlertItem,
  DateRangeId,
  FilterState,
  GovernorateId,
  GovernorateRecord,
  Locale,
  ModuleId,
  SectorId,
  SeverityLevel,
} from '@/lib/types';
import { formatCompactNumber, formatCurrencyCompact } from '@/lib/data';
import { SECTORS, SEVERITY_META, UI_COPY } from '@/lib/i18n';

interface OverviewModuleProps {
  locale: Locale;
  governorates: GovernorateRecord[];
  allGovernorates: GovernorateRecord[];
  activeAlerts: AlertItem[];
  filters: FilterState;
  onSelectGovernorate: (id: GovernorateId) => void;
  onSelectSector: (sector: SectorId | 'all') => void;
  onSelectSeverity: (sev: SeverityLevel | 'all') => void;
  onNavigate: (mod: ModuleId) => void;
}

function Sparkline({
  values,
  color,
  id,
}: {
  values: number[];
  color: string;
  id: string;
}) {
  const width = 96;
  const height = 28;
  const min = Math.min(...values);
  const max = Math.max(...values);
  const span = max - min || 1;
  const pts = values.map((v, i) => {
    const x = values.length > 1 ? (i / (values.length - 1)) * width : width / 2;
    const y = height - 4 - ((v - min) / span) * (height - 8);
    return `${x.toFixed(1)},${y.toFixed(1)}`;
  });
  const line = `M ${pts.join(' L ')}`;
  const area = `${line} L ${width},${height} L 0,${height} Z`;

  return (
    <svg
      width={width}
      height={height}
      viewBox={`0 0 ${width} ${height}`}
      className="overflow-visible shrink-0"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={`spark-${id}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity="0.28" />
          <stop offset="100%" stopColor={color} stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={area} fill={`url(#spark-${id})`} />
      <path
        d={line}
        fill="none"
        stroke={color}
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function getSliceCount(dateRange: DateRangeId): number {
  switch (dateRange) {
    case '30d':
      return 3;
    case '90d':
      return 5;
    case 'ytd':
      return 12;
    case '12m':
    default:
      return 12;
  }
}

export function OverviewModule({
  locale,
  governorates,
  activeAlerts,
  filters,
  onSelectGovernorate,
  onSelectSector,
  onSelectSeverity,
  onNavigate,
}: OverviewModuleProps) {
  const t = UI_COPY[locale];
  const [hoverMonthIdx, setHoverMonthIdx] = useState<number | null>(null);

  const aggregates = useMemo(() => {
    const population = governorates.reduce((s, g) => s + g.population, 0);
    const pin = governorates.reduce((s, g) => {
      if (filters.sector !== 'all') return s + g.sectorPin[filters.sector];
      return s + g.pin;
    }, 0);
    const targeted = governorates.reduce((s, g) => s + g.targeted, 0);
    const reached = governorates.reduce((s, g) => s + g.reached, 0);
    const required = governorates.reduce((s, g) => s + g.fundingRequiredUsd, 0);
    const received = governorates.reduce((s, g) => s + g.fundingReceivedUsd, 0);
    const fundingGap = Math.max(0, required - received);
    const criticalAlerts = activeAlerts.filter((a) => a.severity >= 4).length;

    return {
      population,
      pin,
      targeted,
      reached,
      required,
      received,
      fundingGap,
      pinPct: population ? Math.round((pin / population) * 100) : 0,
      targetPct: pin ? Math.min(100, Math.round((targeted / pin) * 100)) : 0,
      coveragePct: targeted ? Math.round((reached / targeted) * 100) : 0,
      criticalAlerts,
    };
  }, [governorates, activeAlerts, filters.sector]);

  const trendSeries = useMemo(() => {
    const slice = getSliceCount(filters.dateRange);
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const all = months.map((month, idx) => ({
      month,
      pin: governorates.reduce((s, g) => s + (g.monthlySeries[idx]?.pin ?? 0), 0),
      targeted: governorates.reduce((s, g) => s + (g.monthlySeries[idx]?.targeted ?? 0), 0),
      reached: governorates.reduce((s, g) => s + (g.monthlySeries[idx]?.reached ?? 0), 0),
      displacement: governorates.reduce((s, g) => s + (g.monthlySeries[idx]?.displacement ?? 0), 0),
    }));
    return all.slice(Math.max(0, all.length - slice));
  }, [governorates, filters.dateRange]);

  const severityCounts = useMemo(() => {
    const levels: SeverityLevel[] = [5, 4, 3, 2, 1];
    return levels.map((lvl) => {
      const matches = governorates.filter((g) => {
        const val = filters.sector === 'all' ? g.overallSeverity : g.sectorSeverity[filters.sector];
        return val === lvl;
      });
      return { level: lvl, count: matches.length, pin: matches.reduce((s, g) => s + g.pin, 0) };
    });
  }, [governorates, filters.sector]);

  const sectorBars = useMemo(() => {
    const rows = SECTORS.map((sec) => ({
      id: sec.id,
      label: locale === 'ar' ? sec.ar : sec.en,
      pin: governorates.reduce((s, g) => s + g.sectorPin[sec.id], 0),
      avgSev: governorates.length
        ? governorates.reduce((s, g) => s + g.sectorSeverity[sec.id], 0) / governorates.length
        : 0,
    }));
    return rows.sort((a, b) => b.pin - a.pin);
  }, [governorates, locale]);

  const maxSectorPin = Math.max(...sectorBars.map((s) => s.pin), 1);

  const priorityGovs = useMemo(() => {
    return [...governorates]
      .sort((a, b) => b.severityScore - a.severityScore || b.pin - a.pin)
      .slice(0, 7);
  }, [governorates]);

  // SVG Trend chart dimensions
  const chartW = 680;
  const chartH = 220;
  const padL = 52;
  const padR = 16;
  const padT = 16;
  const padB = 30;
  const innerW = chartW - padL - padR;
  const innerH = chartH - padT - padB;
  const maxTrend = Math.max(
    ...trendSeries.map((d) => Math.max(d.pin, d.targeted, d.reached)),
    100
  );

  const xPos = (i: number) =>
    padL + (trendSeries.length > 1 ? (i / (trendSeries.length - 1)) * innerW : innerW / 2);
  const yPos = (v: number) => padT + innerH - (v / maxTrend) * innerH;

  const linePath = (key: 'pin' | 'targeted' | 'reached') =>
    trendSeries
      .map((d, i) => `${i === 0 ? 'M' : 'L'} ${xPos(i).toFixed(1)} ${yPos(d[key]).toFixed(1)}`)
      .join(' ');

  const areaPath = (key: 'pin' | 'reached') => {
    const base = padT + innerH;
    return `${linePath(key)} L ${xPos(trendSeries.length - 1).toFixed(1)} ${base} L ${xPos(0).toFixed(1)} ${base} Z`;
  };

  const kpiCards = [
    {
      id: 'pin',
      label: t.kpi.pin,
      value: formatCompactNumber(aggregates.pin),
      sub: `${aggregates.pinPct}% ${t.kpi.ofPopulation}`,
      delta: '+3.1%',
      positive: false,
      color: '#22D3EE',
      series: trendSeries.map((d) => d.pin),
    },
    {
      id: 'targeted',
      label: t.kpi.targeted,
      value: formatCompactNumber(aggregates.targeted),
      sub: `${aggregates.targetPct}% ${t.kpi.targetRatio}`,
      delta: '+4.8%',
      positive: true,
      color: '#38BDF8',
      series: trendSeries.map((d) => d.targeted),
    },
    {
      id: 'reached',
      label: t.kpi.reached,
      value: formatCompactNumber(aggregates.reached),
      sub: `${aggregates.coveragePct}% ${t.kpi.coverage}`,
      delta: '+9.2%',
      positive: true,
      color: '#10B981',
      series: trendSeries.map((d) => d.reached),
    },
    {
      id: 'gap',
      label: t.kpi.fundingGap,
      value: formatCurrencyCompact(aggregates.fundingGap),
      sub: `${formatCurrencyCompact(aggregates.required)} ${t.kpi.required}`,
      delta: '-2.4%',
      positive: false,
      color: '#F59E0B',
      series: trendSeries.map((d, i) => aggregates.fundingGap * (0.94 + i * 0.01)),
    },
    {
      id: 'alerts',
      label: t.kpi.activeAlerts,
      value: String(activeAlerts.length),
      sub: `${aggregates.criticalAlerts} ${t.kpi.criticalCount}`,
      delta: t.kpi.unacknowledged,
      positive: activeAlerts.length === 0,
      color: '#EF4444',
      series: [7, 8, 6, 9, 10, 8, activeAlerts.length],
      onClick: () => onNavigate('alerts'),
    },
  ];

  const hoveredPoint = hoverMonthIdx !== null ? trendSeries[hoverMonthIdx] : null;

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-xl md:text-2xl font-semibold tracking-tight text-slate-50">
            {t.overview.title}
          </h1>
          <p className="text-xs md:text-sm text-slate-400 mt-1">
            {t.overview.subtitle}
          </p>
        </div>
        <button
          type="button"
          onClick={() => onNavigate('map')}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-cyan-200 bg-cyan-400/10 hover:bg-cyan-400/18 border border-cyan-400/30 rounded-lg transition-colors whitespace-nowrap shrink-0"
        >
          <span>{t.overview.viewAllMap}</span>
          <ChevronRight className="w-3.5 h-3.5 rtl:rotate-180" aria-hidden="true" />
        </button>
      </div>

      {/* 5 KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4">
        {kpiCards.map((card) => {
          const isClickable = Boolean(card.onClick);
          return (
            <div
              key={card.id}
              onClick={card.onClick}
              role={isClickable ? 'button' : undefined}
              tabIndex={isClickable ? 0 : undefined}
              onKeyDown={(e) => {
                if (isClickable && (e.key === 'Enter' || e.key === ' ')) {
                  e.preventDefault();
                  card.onClick?.();
                }
              }}
              className={`hud-panel rounded-xl p-4 flex flex-col justify-between gap-3 ${
                isClickable ? 'cursor-pointer hover:border-cyan-400/40 transition-colors' : ''
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-slate-400 truncate">
                  {card.label}
                </span>
                <span
                  className={`inline-flex items-center gap-0.5 text-[11px] font-mono tabular-nums whitespace-nowrap shrink-0 ${
                    card.id === 'alerts'
                      ? 'text-red-300'
                      : card.positive
                      ? 'text-emerald-300'
                      : 'text-amber-300'
                  }`}
                >
                  {card.id !== 'alerts' &&
                    (card.positive ? (
                      <ArrowUpRight className="w-3 h-3" aria-hidden="true" />
                    ) : (
                      <ArrowDownRight className="w-3 h-3" aria-hidden="true" />
                    ))}
                  {card.delta}
                </span>
              </div>

              <div className="flex items-end justify-between gap-2">
                <div className="min-w-0">
                  <div className="text-2xl font-semibold font-mono tabular-nums text-slate-50 tracking-tight">
                    {card.value}
                  </div>
                  <div className="text-[11px] text-slate-400 mt-1 truncate">
                    {card.sub}
                  </div>
                </div>
                <Sparkline values={card.series} color={card.color} id={card.id} />
              </div>
            </div>
          );
        })}
      </div>

      {/* Main Analytics Grid: Trend Chart + Severity Distribution */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        {/* Trend Area Chart */}
        <section className="lg:col-span-8 hud-panel rounded-xl p-5 flex flex-col">
          <div className="flex flex-wrap items-start justify-between gap-3 mb-4">
            <div>
              <h2 className="text-sm font-semibold text-slate-100">
                {t.overview.trendTitle}
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">
                {t.overview.trendSub}
              </p>
            </div>
            <div className="flex items-center gap-4 text-xs text-slate-300">
              <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
                <span className="w-2.5 h-0.5 bg-cyan-400 rounded-full" aria-hidden="true" />
                {t.overview.legendPin}
              </span>
              <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
                <span className="w-2.5 h-0.5 bg-sky-400 border-t border-dashed border-sky-300" aria-hidden="true" />
                {t.overview.legendTargeted}
              </span>
              <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
                <span className="w-2.5 h-0.5 bg-emerald-400 rounded-full" aria-hidden="true" />
                {t.overview.legendReached}
              </span>
            </div>
          </div>

          <div className="relative flex-1 min-h-[220px] w-full">
            <svg
              viewBox={`0 0 ${chartW} ${chartH}`}
              className="w-full h-full"
              role="img"
              aria-label={t.overview.trendTitle}
              onMouseLeave={() => setHoverMonthIdx(null)}
            >
              <defs>
                <linearGradient id="trendPinGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#22D3EE" stopOpacity="0.22" />
                  <stop offset="100%" stopColor="#22D3EE" stopOpacity="0" />
                </linearGradient>
                <linearGradient id="trendReachedGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#10B981" stopOpacity="0.22" />
                  <stop offset="100%" stopColor="#10B981" stopOpacity="0" />
                </linearGradient>
              </defs>

              {/* Horizontal Grid Lines */}
              {[0, 0.25, 0.5, 0.75, 1].map((pct) => {
                const y = padT + innerH - pct * innerH;
                const val = maxTrend * pct;
                return (
                  <g key={pct}>
                    <line
                      x1={padL}
                      y1={y}
                      x2={chartW - padR}
                      y2={y}
                      stroke="rgba(148, 163, 184, 0.12)"
                      strokeDasharray={pct === 0 ? undefined : '3 4'}
                    />
                    <text
                      x={padL - 8}
                      y={y + 4}
                      textAnchor="end"
                      fill="#94A3B8"
                      fontSize="10"
                      className="font-mono tabular-nums"
                    >
                      {formatCompactNumber(val)}
                    </text>
                  </g>
                );
              })}

              {/* Areas */}
              {trendSeries.length > 0 && (
                <>
                  <path d={areaPath('pin')} fill="url(#trendPinGrad)" />
                  <path d={areaPath('reached')} fill="url(#trendReachedGrad)" />
                  <path
                    d={linePath('pin')}
                    fill="none"
                    stroke="#22D3EE"
                    strokeWidth="2"
                    strokeLinejoin="round"
                    strokeLinecap="round"
                  />
                  <path
                    d={linePath('targeted')}
                    fill="none"
                    stroke="#38BDF8"
                    strokeWidth="1.6"
                    strokeDasharray="5 4"
                    strokeLinejoin="round"
                  />
                  <path
                    d={linePath('reached')}
                    fill="none"
                    stroke="#10B981"
                    strokeWidth="2"
                    strokeLinejoin="round"
                    strokeLinecap="round"
                  />
                </>
              )}

              {/* Hover crosshair */}
              {hoverMonthIdx !== null && trendSeries[hoverMonthIdx] && (
                <g>
                  <line
                    x1={xPos(hoverMonthIdx)}
                    y1={padT}
                    x2={xPos(hoverMonthIdx)}
                    y2={padT + innerH}
                    stroke="rgba(34,211,238,0.45)"
                    strokeWidth="1"
                  />
                  <circle cx={xPos(hoverMonthIdx)} cy={yPos(trendSeries[hoverMonthIdx].pin)} r="4" fill="#22D3EE" stroke="#070B12" strokeWidth="1.5" />
                  <circle cx={xPos(hoverMonthIdx)} cy={yPos(trendSeries[hoverMonthIdx].targeted)} r="3.5" fill="#38BDF8" stroke="#070B12" strokeWidth="1.5" />
                  <circle cx={xPos(hoverMonthIdx)} cy={yPos(trendSeries[hoverMonthIdx].reached)} r="4" fill="#10B981" stroke="#070B12" strokeWidth="1.5" />
                </g>
              )}

              {/* X-axis labels & interactive columns */}
              {trendSeries.map((d, i) => {
                const colW = trendSeries.length > 1 ? innerW / (trendSeries.length - 1) : innerW;
                return (
                  <g key={d.month}>
                    <text
                      x={xPos(i)}
                      y={chartH - 8}
                      textAnchor="middle"
                      fill={hoverMonthIdx === i ? '#E2E8F0' : '#94A3B8'}
                      fontSize="10"
                      className="font-mono"
                    >
                      {d.month}
                    </text>
                    <rect
                      x={Math.max(padL, xPos(i) - colW / 2)}
                      y={padT}
                      width={colW}
                      height={innerH + padB}
                      fill="transparent"
                      className="cursor-crosshair"
                      onMouseEnter={() => setHoverMonthIdx(i)}
                    />
                  </g>
                );
              })}
            </svg>

            {hoveredPoint && (
              <div
                className="pointer-events-none absolute top-2 end-2 rounded-lg bg-[#09111D]/95 border border-cyan-400/25 px-3 py-2 text-xs shadow-lg"
                dir="ltr"
              >
                <div className="font-mono font-semibold text-cyan-300 mb-1">
                  {hoveredPoint.month} 2026
                </div>
                <div className="grid grid-cols-2 gap-x-4 gap-y-0.5 font-mono tabular-nums text-[11px]">
                  <span className="text-slate-400">{t.overview.legendPin}:</span>
                  <span className="text-cyan-200 text-end">{formatCompactNumber(hoveredPoint.pin)}</span>
                  <span className="text-slate-400">{t.overview.legendTargeted}:</span>
                  <span className="text-sky-200 text-end">{formatCompactNumber(hoveredPoint.targeted)}</span>
                  <span className="text-slate-400">{t.overview.legendReached}:</span>
                  <span className="text-emerald-300 text-end">{formatCompactNumber(hoveredPoint.reached)}</span>
                </div>
              </div>
            )}
          </div>
        </section>

        {/* JIAF Severity Distribution */}
        <section className="lg:col-span-4 hud-panel rounded-xl p-5 flex flex-col justify-between gap-4">
          <div>
            <h2 className="text-sm font-semibold text-slate-100">
              {t.overview.severityDist}
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              {t.overview.severityDistSub}
            </p>
          </div>

          <div className="space-y-3 flex-1 flex flex-col justify-center">
            {severityCounts.map(({ level, count, pin }) => {
              const meta = SEVERITY_META[level];
              const pct = governorates.length ? (count / governorates.length) * 100 : 0;
              const isSelected = filters.severity === level;
              return (
                <button
                  key={level}
                  type="button"
                  onClick={() => onSelectSeverity(isSelected ? 'all' : level)}
                  className={`w-full text-start rounded-lg px-2.5 py-2 transition-colors border ${
                    isSelected
                      ? 'bg-cyan-400/10 border-cyan-400/40'
                      : 'border-transparent hover:bg-white/[0.03]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 text-xs mb-1.5">
                    <span className={`font-medium ${meta.textClass}`}>
                      {locale === 'ar' ? meta.shortAr : meta.shortEn}
                    </span>
                    <span className="font-mono tabular-nums text-slate-300">
                      {count} <span className="text-slate-500">· {formatCompactNumber(pin)}</span>
                    </span>
                  </div>
                  <div className="h-2 w-full rounded-full bg-slate-800/80 overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-300"
                      style={{
                        width: `${Math.max(pct, count > 0 ? 6 : 0)}%`,
                        backgroundColor: meta.hex,
                      }}
                    />
                  </div>
                </button>
              );
            })}
          </div>
        </section>
      </div>

      {/* Bottom Grid: Sector Bars + Priority Governorates */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        {/* Sector Needs */}
        <section className="lg:col-span-5 hud-panel rounded-xl p-5 flex flex-col">
          <div className="mb-4">
            <h2 className="text-sm font-semibold text-slate-100">
              {t.overview.sectorNeeds}
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              {t.overview.sectorNeedsSub}
            </p>
          </div>
          <div className="space-y-2.5 flex-1">
            {sectorBars.map((bar) => {
              const isSelected = filters.sector === bar.id;
              const widthPct = (bar.pin / maxSectorPin) * 100;
              return (
                <button
                  key={bar.id}
                  type="button"
                  onClick={() => onSelectSector(isSelected ? 'all' : bar.id)}
                  className={`w-full text-start rounded-lg px-2.5 py-2 transition-colors border ${
                    isSelected
                      ? 'bg-cyan-400/12 border-cyan-400/40'
                      : 'border-transparent hover:bg-white/[0.03]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 text-xs mb-1.5">
                    <span className="font-medium text-slate-200 truncate">
                      {bar.label}
                    </span>
                    <span className="font-mono tabular-nums text-slate-300 shrink-0">
                      {formatCompactNumber(bar.pin)}{' '}
                      <span className="text-slate-500">· JIAF {bar.avgSev.toFixed(1)}</span>
                    </span>
                  </div>
                  <div className="h-2 w-full rounded-full bg-slate-800/80 overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-300"
                      style={{
                        width: `${widthPct}%`,
                        backgroundColor: isSelected ? '#22D3EE' : 'rgba(34, 211, 238, 0.65)',
                      }}
                    />
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* Priority Governorates Table */}
        <section className="lg:col-span-7 hud-panel rounded-xl p-5 flex flex-col">
          <div className="flex items-center justify-between gap-3 mb-4">
            <div>
              <h2 className="text-sm font-semibold text-slate-100">
                {t.overview.priorityGovs}
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">
                {t.overview.priorityGovsSub}
              </p>
            </div>
            <span className="text-xs font-mono text-slate-400 tabular-nums">
              {governorates.length} / 14
            </span>
          </div>

          {priorityGovs.length === 0 ? (
            <div className="flex-1 flex items-center justify-center py-10 text-sm text-slate-400">
              {t.overview.emptyFiltered}
            </div>
          ) : (
            <div className="overflow-x-auto -mx-2 px-2">
              <table className="w-full text-xs border-collapse">
                <thead>
                  <tr className="border-b border-cyan-400/12 text-slate-400">
                    <th className="py-2 px-2 font-medium text-start">{t.overview.colGov}</th>
                    <th className="py-2 px-2 font-medium text-start">{t.overview.colSev}</th>
                    <th className="py-2 px-2 font-medium text-end">{t.overview.colPin}</th>
                    <th className="py-2 px-2 font-medium text-end">{t.overview.colDisp}</th>
                    <th className="py-2 px-2 font-medium text-end">{t.overview.colCov}</th>
                    <th className="py-2 px-2 font-medium text-end">{t.overview.colGap}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/70">
                  {priorityGovs.map((g) => {
                    const sev = filters.sector === 'all' ? g.overallSeverity : g.sectorSeverity[filters.sector];
                    const meta = SEVERITY_META[sev];
                    const gap = Math.max(0, g.fundingRequiredUsd - g.fundingReceivedUsd);
                    return (
                      <tr
                        key={g.id}
                        onClick={() => {
                          onSelectGovernorate(g.id);
                          onNavigate('map');
                        }}
                        className="hover:bg-cyan-400/[0.05] cursor-pointer transition-colors"
                      >
                        <td className="py-2.5 px-2 font-medium text-slate-100 whitespace-nowrap">
                          <span>{g.name[locale]}</span>
                          <span className="ms-2 font-mono text-[10px] text-slate-500">
                            {g.pcode}
                          </span>
                        </td>
                        <td className="py-2.5 px-2 whitespace-nowrap">
                          <span className={`font-mono font-medium tabular-nums ${meta.textClass}`}>
                            {locale === 'ar' ? meta.shortAr : meta.shortEn}
                          </span>
                        </td>
                        <td className="py-2.5 px-2 text-end font-mono tabular-nums text-slate-200 whitespace-nowrap">
                          {formatCompactNumber(g.pin)}
                        </td>
                        <td className="py-2.5 px-2 text-end font-mono tabular-nums text-slate-300 whitespace-nowrap">
                          {formatCompactNumber(g.displacement)}
                        </td>
                        <td className="py-2.5 px-2 text-end font-mono tabular-nums text-emerald-300 whitespace-nowrap">
                          {g.coveragePct}%
                        </td>
                        <td className="py-2.5 px-2 text-end font-mono tabular-nums text-amber-300 whitespace-nowrap">
                          {formatCurrencyCompact(gap)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
