'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'motion/react';
import { ArrowUpRight, ArrowDownRight, ChevronRight, AlertTriangle } from 'lucide-react';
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
import {
  GOVERNORATE_BY_ID,
  formatCompactNumber,
  formatCurrencyCompact,
} from '@/lib/data';
import { SECTORS, SEVERITY_META, UI_COPY } from '@/lib/i18n';
import {
  EUPHRATES_PATH,
  GRATICULE_LINES,
  LEADER_LABELS,
  NEIGHBOR_LABELS,
  SYRIA_MAP_SHAPES,
  SYRIA_OUTLINE_PATH,
} from '@/components/SyriaMapData';

interface OverviewModuleProps {
  locale: Locale;
  governorates: GovernorateRecord[];
  allGovernorates: GovernorateRecord[];
  activeAlerts: AlertItem[];
  filters: FilterState;
  onSelectGovernorate: (id: GovernorateId | 'all') => void;
  onSelectSector: (sector: SectorId | 'all') => void;
  onSelectSeverity: (sev: SeverityLevel | 'all') => void;
  onNavigate: (mod: ModuleId) => void;
}

/** Smoothly counts from 0 -> target once on initial mount, honoring reduced motion. */
function useCountUpOnce(target: number, formatter: (n: number) => string) {
  const hasAnimated = useRef(false);
  const [progress, setProgress] = useState(1);

  useEffect(() => {
    if (hasAnimated.current) return;
    hasAnimated.current = true;
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    const duration = 640;
    const start = performance.now();
    let frame = 0;

    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      setProgress(eased);
      if (t < 1) {
        frame = requestAnimationFrame(tick);
      }
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, []);

  return formatter(target * progress);
}

interface NormalizedSparklineProps {
  values: number[];
  labels: string[];
  color: string;
  id: string;
  formatValue: (v: number) => string;
}

/** Sparkline strictly normalized to data [min, max] with 15% vertical padding so variation reads clearly. */
function FullWidthSparkline({
  values,
  labels,
  color,
  id,
  formatValue,
}: NormalizedSparklineProps) {
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);
  const width = 240;
  const height = 24;
  const rawMin = Math.min(...values);
  const rawMax = Math.max(...values);
  const rawSpan = rawMax - rawMin;
  const pad = rawSpan > 0 ? rawSpan * 0.15 : Math.max(Math.abs(rawMin) * 0.1, 1);
  const domainMin = rawMin - pad;
  const domainMax = rawMax + pad;
  const domainSpan = domainMax - domainMin || 1;

  const coords = values.map((v, i) => {
    const x = values.length > 1 ? 2 + (i / (values.length - 1)) * (width - 4) : width / 2;
    const y = height - 2 - ((v - domainMin) / domainSpan) * (height - 4);
    return { x, y, v, label: labels[i] ?? '' };
  });

  const line = coords
    .map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
    .join(' ');
  const last = coords[coords.length - 1];
  const first = coords[0];
  const area = `${line} L ${last.x.toFixed(1)} ${height} L ${first.x.toFixed(1)} ${height} Z`;
  const active = hoverIdx !== null ? coords[hoverIdx] : null;

  return (
    <div className="relative w-full h-[24px] shrink-0">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        preserveAspectRatio="none"
        className="w-full h-[24px] overflow-visible block"
        aria-hidden="true"
        onMouseLeave={() => setHoverIdx(null)}
      >
        <defs>
          <linearGradient id={`ov-spark-${id}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={color} stopOpacity="0.38" />
            <stop offset="100%" stopColor={color} stopOpacity="0.02" />
          </linearGradient>
        </defs>
        <path d={area} fill={`url(#ov-spark-${id})`} />
        <path
          d={line}
          fill="none"
          stroke={color}
          strokeWidth="1.9"
          strokeLinecap="round"
          strokeLinejoin="round"
          vectorEffect="non-scaling-stroke"
        />
        {active && (
          <line
            x1={active.x}
            y1={0}
            x2={active.x}
            y2={height}
            stroke="rgba(255,255,255,0.28)"
            strokeWidth="1"
            vectorEffect="non-scaling-stroke"
          />
        )}
        {coords.map((p, i) => {
          const colW = width / Math.max(coords.length, 1);
          return (
            <rect
              key={i}
              x={p.x - colW / 2}
              y={0}
              width={colW}
              height={height}
              fill="transparent"
              onMouseEnter={() => setHoverIdx(i)}
            />
          );
        })}
      </svg>

      {/* Non-distorted crisp end/hover dot */}
      <div
        className="pointer-events-none absolute w-[7px] h-[7px] rounded-full -translate-x-1/2 -translate-y-1/2 ring-2 ring-[#0B121D]"
        style={{
          left: `${((active ?? last).x / width) * 100}%`,
          top: `${((active ?? last).y / height) * 100}%`,
          backgroundColor: color,
          boxShadow: `0 0 8px ${color}`,
        }}
      />

      {active && (
        <div
          className="pointer-events-none absolute -top-7 z-30 -translate-x-1/2 px-2 py-0.5 rounded bg-[#070D17]/95 border border-white/[0.18] text-[10px] font-mono tabular-nums text-slate-100 whitespace-nowrap shadow-xl"
          style={{
            left: `${Math.min(86, Math.max(14, (active.x / width) * 100))}%`,
          }}
          dir="ltr"
        >
          <span className="text-slate-400 me-1">{active.label}</span>
          <span>{formatValue(active.v)}</span>
        </div>
      )}
    </div>
  );
}

function getSliceCount(dateRange: DateRangeId): number {
  switch (dateRange) {
    case '30d':
      return 4;
    case '90d':
      return 6;
    case 'ytd':
    case '12m':
    default:
      return 12;
  }
}

export function OverviewModule({
  locale,
  governorates,
  allGovernorates,
  activeAlerts,
  filters,
  onSelectGovernorate,
  onSelectSector,
  onSelectSeverity,
  onNavigate,
}: OverviewModuleProps) {
  const t = UI_COPY[locale];
  const [hoverMonthIdx, setHoverMonthIdx] = useState<number | null>(null);
  const [hoveredGovId, setHoveredGovId] = useState<GovernorateId | null>(null);
  const [cursor, setCursor] = useState<{ x: number; y: number }>({ x: 0, y: 0 });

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

  const pinDisplay = useCountUpOnce(aggregates.pin, formatCompactNumber);
  const reachedDisplay = useCountUpOnce(aggregates.reached, formatCompactNumber);
  const gapDisplay = useCountUpOnce(aggregates.fundingGap, formatCurrencyCompact);
  const alertsDisplay = useCountUpOnce(activeAlerts.length, (n) =>
    String(Math.round(n))
  );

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

  // Dynamic funding gap curve so sparkline slope reads authentically
  const fundingSeries = useMemo(() => {
    const factors = [0.92, 0.96, 1.03, 0.99, 1.06, 1.02, 0.97, 1.04, 1.08, 1.01, 0.98, 1.0];
    return trendSeries.map((_, i) => {
      const f = factors[i % factors.length];
      return Math.round(aggregates.fundingGap * f);
    });
  }, [trendSeries, aggregates.fundingGap]);

  const severityCounts = useMemo(() => {
    const levels: SeverityLevel[] = [1, 2, 3, 4, 5];
    return levels.map((lvl) => {
      const matches = allGovernorates.filter((g) => {
        const val = filters.sector === 'all' ? g.overallSeverity : g.sectorSeverity[filters.sector];
        return val === lvl;
      });
      return { level: lvl, count: matches.length, pin: matches.reduce((s, g) => s + g.pin, 0) };
    });
  }, [allGovernorates, filters.sector]);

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

  const rankedGovs = useMemo(() => {
    return [...governorates].sort(
      (a, b) => b.severityScore - a.severityScore || b.pin - a.pin
    );
  }, [governorates]);

  const hoveredGov = hoveredGovId ? GOVERNORATE_BY_ID[hoveredGovId] : null;
  const activeMapGov =
    filters.governorate !== 'all'
      ? GOVERNORATE_BY_ID[filters.governorate]
      : hoveredGov ?? rankedGovs[0] ?? allGovernorates[0];

  const selectedShape =
    filters.governorate !== 'all'
      ? SYRIA_MAP_SHAPES.find((s) => s.id === filters.governorate)
      : null;

  // Trend SVG dimensions (extra right padding for direct end-of-line labels)
  const chartW = 720;
  const chartH = 228;
  const padL = 52;
  const padR = 114;
  const padT = 18;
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

  const lastPoint = trendSeries[trendSeries.length - 1];
  const hoveredPoint = hoverMonthIdx !== null ? trendSeries[hoverMonthIdx] : null;

  const endLabels = useMemo(() => {
    if (!lastPoint) return [];
    const items = [
      { key: 'pin', label: t.overview.legendPin, value: lastPoint.pin, rawY: yPos(lastPoint.pin), color: '#22D3EE' },
      { key: 'targeted', label: t.overview.legendTargeted, value: lastPoint.targeted, rawY: yPos(lastPoint.targeted), color: '#38BDF8' },
      { key: 'reached', label: t.overview.legendReached, value: lastPoint.reached, rawY: yPos(lastPoint.reached), color: '#2DD4BF' },
    ].sort((a, b) => a.rawY - b.rawY);

    for (let i = 1; i < items.length; i++) {
      if (items[i].rawY - items[i - 1].rawY < 16) {
        items[i].rawY = items[i - 1].rawY + 16;
      }
    }
    return items;
  }, [lastPoint, t.overview.legendPin, t.overview.legendTargeted, t.overview.legendReached, maxTrend]); // eslint-disable-line react-hooks/exhaustive-deps

  const kpiCards = [
    {
      id: 'pin',
      label: t.kpi.pin,
      value: pinDisplay,
      sub: `${aggregates.pinPct}% ${t.kpi.ofPopulation}`,
      delta: '+3.1%',
      deltaDir: 'up' as const,
      deltaTone: 'bg-rose-500/18 text-rose-200 border-rose-400/35',
      accentTop: 'from-cyan-400/50 via-cyan-400/10 to-transparent',
      color: '#22D3EE',
      series: trendSeries.map((d) => d.pin),
      formatFn: formatCompactNumber,
    },
    {
      id: 'reached',
      label: t.kpi.reached,
      value: reachedDisplay,
      sub: `${aggregates.coveragePct}% ${t.kpi.coverage}`,
      delta: '+9.2%',
      deltaDir: 'up' as const,
      deltaTone: 'bg-teal-500/18 text-teal-200 border-teal-400/35',
      accentTop: 'from-teal-400/50 via-teal-400/10 to-transparent',
      color: '#2DD4BF',
      series: trendSeries.map((d) => d.reached),
      formatFn: formatCompactNumber,
    },
    {
      id: 'gap',
      label: t.kpi.fundingGap,
      value: gapDisplay,
      sub: `${formatCurrencyCompact(aggregates.required)} ${t.kpi.required}`,
      delta: '-2.4%',
      deltaDir: 'down' as const,
      deltaTone: 'bg-amber-500/18 text-amber-200 border-amber-400/35',
      accentTop: 'from-amber-400/50 via-amber-400/10 to-transparent',
      color: '#FBBF24',
      series: fundingSeries,
      formatFn: formatCurrencyCompact,
    },
    {
      id: 'alerts',
      label: t.kpi.activeAlerts,
      value: alertsDisplay,
      sub: `${aggregates.criticalAlerts} ${t.kpi.criticalCount}`,
      delta: `${aggregates.criticalAlerts} L4–L5`,
      deltaDir: 'up' as const,
      deltaTone: 'bg-rose-500/20 text-rose-200 border-rose-400/40',
      accentTop: 'from-rose-400/55 via-rose-400/12 to-transparent',
      color: '#F43F5E',
      series: [6, 9, 5, 8, 11, 7, activeAlerts.length],
      formatFn: (v: number) => String(Math.round(v)),
      onClick: () => onNavigate('alerts'),
    },
  ];

  const sparkLabels = trendSeries.map((d) => d.month);

  return (
    <div className="space-y-3 sm:space-y-4">
      {/* Compact auto-fit 4-across KPI row (stays 1 row down to ~740px content width, <=104px tall) */}
      <div className="grid grid-cols-[repeat(auto-fit,minmax(172px,1fr))] gap-3 xl:gap-4">
        {kpiCards.map((card, idx) => {
          const isClickable = Boolean(card.onClick);
          const cardLabels =
            card.id === 'alerts'
              ? ['Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
              : sparkLabels;
          return (
            <motion.div
              key={card.id}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.22, delay: idx * 0.04, ease: [0.16, 1, 0.3, 1] }}
              onClick={card.onClick}
              role={isClickable ? 'button' : undefined}
              tabIndex={isClickable ? 0 : undefined}
              onKeyDown={(e) => {
                if (isClickable && (e.key === 'Enter' || e.key === ' ')) {
                  e.preventDefault();
                  card.onClick?.();
                }
              }}
              className={`hud-panel hud-card-lift relative overflow-hidden px-3 py-2.5 h-[104px] flex flex-col justify-between ${
                isClickable ? 'cursor-pointer' : ''
              }`}
            >
              <div
                aria-hidden="true"
                className={`pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r ${card.accentTop}`}
              />

              {/* Top: Label + Delta Pill */}
              <div className="flex items-center justify-between gap-1.5 min-w-0">
                <span className="hud-label text-[10px] truncate">{card.label}</span>
                <span
                  className={`inline-flex items-center gap-0.5 px-1.5 py-[1px] rounded border text-[10px] font-mono font-medium tabular-nums whitespace-nowrap shrink-0 ${card.deltaTone}`}
                  dir="ltr"
                >
                  {card.deltaDir === 'up' ? (
                    <ArrowUpRight className="w-2.5 h-2.5 shrink-0" aria-hidden="true" />
                  ) : (
                    <ArrowDownRight className="w-2.5 h-2.5 shrink-0" aria-hidden="true" />
                  )}
                  {card.delta}
                </span>
              </div>

              {/* Middle: Value + Left-aligned Context directly underneath */}
              <div className="min-w-0 leading-none">
                <div className="text-[26px] xl:text-[28px] leading-none font-semibold font-mono tabular-nums text-slate-50 tracking-tight">
                  {card.value}
                </div>
                <div className="text-[12px] leading-tight text-slate-300 text-start truncate mt-0.5">
                  {card.sub}
                </div>
              </div>

              {/* Bottom: Normalized Full-Width Sparkline */}
              <FullWidthSparkline
                values={card.series}
                labels={cardLabels}
                color={card.color}
                id={card.id}
                formatValue={card.formatFn}
              />
            </motion.div>
          );
        })}
      </div>

      {/* ABOVE-THE-FOLD HERO: Syria Choropleth (~59%) + Ranked Severity List (~41%) */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.26, delay: 0.12, ease: [0.16, 1, 0.3, 1] }}
        className="grid grid-cols-1 lg:grid-cols-[minmax(0,1.45fr)_minmax(310px,1fr)] gap-4 items-stretch"
      >
        {/* Hero Choropleth Map */}
        <section className="hud-panel p-3.5 sm:p-4 flex flex-col min-h-[420px]">
          <div className="flex flex-wrap items-start justify-between gap-2 mb-2.5">
            <div>
              <h2 className="hud-section-title">{t.overview.heroMapTitle}</h2>
              <p className="text-xs text-slate-400 mt-0.5">{t.overview.heroMapSub}</p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('map')}
              className="no-print inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-medium text-cyan-200 bg-cyan-400/10 hover:bg-cyan-400/18 border border-cyan-400/28 transition-colors whitespace-nowrap shrink-0"
            >
              <span>{t.overview.viewAllMap}</span>
              <ChevronRight className="w-3.5 h-3.5 rtl:rotate-180" aria-hidden="true" />
            </button>
          </div>

          {/* Interactive Colorblind-Safe Severity Legend with Counts per Tier */}
          <div className="flex flex-wrap items-center gap-1.5 mb-2.5 text-[11px]">
            {severityCounts.map(({ level, count }) => {
              const meta = SEVERITY_META[level];
              const isSelected = filters.severity === level;
              return (
                <button
                  key={level}
                  type="button"
                  onClick={() => onSelectSeverity(isSelected ? 'all' : level)}
                  className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md transition-colors border ${
                    isSelected
                      ? `${meta.bgClass} ${meta.borderClass} ${meta.textClass}`
                      : 'border-white/[0.06] bg-white/[0.02] text-slate-300 hover:border-white/[0.16] hover:text-white'
                  }`}
                >
                  <span
                    className="w-2 h-2 rounded-[2px] shrink-0"
                    style={{ backgroundColor: meta.hex }}
                    aria-hidden="true"
                  />
                  <span className="whitespace-nowrap">
                    {locale === 'ar' ? meta.shortAr : meta.shortEn}
                  </span>
                  <span className="font-mono tabular-nums text-[10px] text-slate-400">
                    ({count})
                  </span>
                </button>
              );
            })}
          </div>

          {/* Map Viewport with Graticule, Leader Lines, Single-Node Labels, Pulse Ring */}
          <div className="relative flex-1 min-h-[310px] sm:min-h-[350px] rounded-[10px] bg-[#05090F]/85 border border-white/[0.06] overflow-hidden flex items-center justify-center">
            <svg
              viewBox="0 0 800 545"
              className="w-full h-full max-h-[420px] select-none"
              role="img"
              aria-label={t.overview.heroMapTitle}
              onMouseMove={(e) => {
                const rect = e.currentTarget.getBoundingClientRect();
                setCursor({ x: e.clientX - rect.left, y: e.clientY - rect.top });
              }}
              onMouseLeave={() => setHoveredGovId(null)}
            >
              <defs>
                <filter id="ov-selected-glow" x="-15%" y="-15%" width="130%" height="130%">
                  <feGaussianBlur stdDeviation="5" result="blur" />
                  <feMerge>
                    <feMergeNode in="blur" />
                    <feMergeNode in="SourceGraphic" />
                  </feMerge>
                </filter>
                <pattern id="ov-sea-hatch" width="12" height="12" patternUnits="userSpaceOnUse">
                  <path d="M0 6 H12" stroke="rgba(34,211,238,0.08)" strokeWidth="1" />
                </pattern>
              </defs>

              {/* Subtle Geographic Graticule */}
              <g className="pointer-events-none">
                {GRATICULE_LINES.vertical.map((g) => (
                  <g key={g.label}>
                    <line
                      x1={g.x}
                      y1={16}
                      x2={g.x}
                      y2={528}
                      stroke="rgba(34,211,238,0.06)"
                      strokeWidth="1"
                      strokeDasharray="3 5"
                    />
                    <text
                      x={g.x}
                      y={536}
                      textAnchor="middle"
                      fill="rgba(148,163,184,0.42)"
                      fontSize="9"
                      className="font-mono"
                    >
                      {g.label}
                    </text>
                  </g>
                ))}
                {GRATICULE_LINES.horizontal.map((g) => (
                  <g key={g.label}>
                    <line
                      x1={16}
                      y1={g.y}
                      x2={784}
                      y2={g.y}
                      stroke="rgba(34,211,238,0.06)"
                      strokeWidth="1"
                      strokeDasharray="3 5"
                    />
                    <text
                      x={778}
                      y={g.y - 4}
                      textAnchor="end"
                      fill="rgba(148,163,184,0.42)"
                      fontSize="9"
                      className="font-mono"
                    >
                      {g.label}
                    </text>
                  </g>
                ))}
              </g>

              <rect x="0" y="140" width="128" height="185" fill="url(#ov-sea-hatch)" />
              <text
                x="56"
                y="236"
                textAnchor="middle"
                fill="rgba(34,211,238,0.42)"
                fontSize="10"
                transform="rotate(-90 56 236)"
              >
                {t.map.seaLabel}
              </text>

              {NEIGHBOR_LABELS.map((n) => (
                <text
                  key={n.key}
                  x={n.x}
                  y={n.y}
                  textAnchor="middle"
                  fill="rgba(163,177,198,0.38)"
                  fontSize="11.5"
                  fontWeight="500"
                  letterSpacing="0.08em"
                >
                  {t.map.neighbors[n.key]}
                </text>
              ))}

              <path
                d={SYRIA_OUTLINE_PATH}
                fill="none"
                stroke="rgba(34,211,238,0.22)"
                strokeWidth="2.5"
              />

              {/* Choropleth Polygons */}
              {SYRIA_MAP_SHAPES.map((shape) => {
                const gov = GOVERNORATE_BY_ID[shape.id];
                const effectiveSev =
                  filters.sector === 'all'
                    ? gov.overallSeverity
                    : gov.sectorSeverity[filters.sector];
                const fillHex = SEVERITY_META[effectiveSev].hex;
                const isSelected = filters.governorate === shape.id;
                const isHovered = hoveredGovId === shape.id;
                const dimmed =
                  (filters.governorate !== 'all' && !isSelected) ||
                  (filters.severity !== 'all' && effectiveSev !== filters.severity);

                return (
                  <path
                    key={shape.id}
                    d={shape.path}
                    fill={fillHex}
                    fillOpacity={dimmed ? 0.2 : isSelected ? 0.94 : isHovered ? 0.88 : 0.7}
                    stroke={isSelected ? '#22D3EE' : isHovered ? '#F8FAFC' : '#070B12'}
                    strokeWidth={isSelected ? 3 : shape.isInset ? 2 : 1.4}
                    strokeLinejoin="round"
                    filter={isSelected ? 'url(#ov-selected-glow)' : undefined}
                    className="cursor-pointer transition-all duration-150 focus:outline-none"
                    role="button"
                    tabIndex={0}
                    aria-label={`${gov.name[locale]} — ${SEVERITY_META[effectiveSev][locale]}`}
                    onMouseEnter={() => setHoveredGovId(shape.id)}
                    onFocus={() => setHoveredGovId(shape.id)}
                    onBlur={() => setHoveredGovId(null)}
                    onClick={() => onSelectGovernorate(isSelected ? 'all' : shape.id)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        onSelectGovernorate(isSelected ? 'all' : shape.id);
                      }
                    }}
                  />
                );
              })}

              {/* Euphrates */}
              <path
                d={EUPHRATES_PATH}
                fill="none"
                stroke="rgba(186,230,253,0.58)"
                strokeWidth="1.6"
                strokeDasharray="4 3"
                className="pointer-events-none"
              />

              {/* Selected-state Pulse Ring */}
              {selectedShape && (
                <g className="pointer-events-none">
                  <circle
                    cx={selectedShape.labelX}
                    cy={selectedShape.labelY}
                    r="16"
                    fill="none"
                    stroke="#22D3EE"
                    strokeWidth="2"
                    className="map-pulse-ring"
                  />
                  <circle
                    cx={selectedShape.labelX}
                    cy={selectedShape.labelY}
                    r="3.5"
                    fill="#22D3EE"
                  />
                </g>
              )}

              {/* Leader-line Labels for small governorates (Damascus & Quneitra) */}
              {(['damascus', 'quneitra'] as const).map((govKey) => {
                const leader = LEADER_LABELS[govKey];
                const gov = GOVERNORATE_BY_ID[govKey];
                const isSelected = filters.governorate === govKey;
                return (
                  <g key={`leader-${govKey}`} className="pointer-events-none">
                    <circle
                      cx={leader.anchorX}
                      cy={leader.anchorY}
                      r="2.5"
                      fill={isSelected ? '#22D3EE' : '#F8FAFC'}
                    />
                    <polyline
                      points={`${leader.anchorX},${leader.anchorY} ${leader.elbowX},${leader.elbowY}`}
                      fill="none"
                      stroke={isSelected ? '#22D3EE' : 'rgba(226,232,240,0.65)'}
                      strokeWidth="1"
                    />
                    <text
                      x={leader.textX}
                      y={leader.textY + 3.5}
                      textAnchor={leader.align}
                      fill={isSelected ? '#67E8F9' : '#F1F5F9'}
                      fontSize="10"
                      fontWeight="600"
                      className="map-label-text"
                    >
                      {gov.name[locale]}
                    </text>
                  </g>
                );
              })}

              {/* Single-DOM-node Governorate Labels (skip Damascus/Quneitra handled by leaders) */}
              {SYRIA_MAP_SHAPES.filter(
                (s) => s.id !== 'damascus' && s.id !== 'quneitra'
              ).map((shape) => {
                const gov = GOVERNORATE_BY_ID[shape.id];
                const effectiveSev =
                  filters.sector === 'all'
                    ? gov.overallSeverity
                    : gov.sectorSeverity[filters.sector];
                const isSelected = filters.governorate === shape.id;
                const dimmed =
                  (filters.governorate !== 'all' && !isSelected) ||
                  (filters.severity !== 'all' && effectiveSev !== filters.severity);
                const shortText =
                  shape.id === 'rural_damascus'
                    ? locale === 'ar'
                      ? 'ريف دمشق'
                      : 'R. Damascus'
                    : shape.id === 'deir_ez_zor'
                    ? locale === 'ar'
                      ? 'دير الزور'
                      : 'Deir ez-Zor'
                    : shape.id === 'al_hasakah'
                    ? locale === 'ar'
                      ? 'الحسكة'
                      : 'Hasakah'
                    : shape.id === 'as_suwayda'
                    ? locale === 'ar'
                      ? 'السويداء'
                      : 'Suwayda'
                    : gov.name[locale];

                return (
                  <text
                    key={`ov-lbl-${shape.id}`}
                    x={shape.labelX}
                    y={shape.labelY}
                    textAnchor="middle"
                    fill={isSelected ? '#FFFFFF' : '#F8FAFC'}
                    fontSize="10"
                    fontWeight="600"
                    opacity={dimmed ? 0.35 : 1}
                    className="pointer-events-none map-label-text"
                  >
                    {shortText}
                  </text>
                );
              })}
            </svg>

            {/* Hover Tooltip */}
            {hoveredGov && (
              <div
                className="pointer-events-none absolute z-20 rounded-lg bg-[#09111E]/95 border border-cyan-400/40 px-3 py-2 shadow-2xl min-w-[164px] max-w-[calc(100%-16px)]"
                style={{
                  left: Math.min(Math.max(cursor.x + 12, 8), 320),
                  top: Math.max(cursor.y - 12, 8),
                }}
              >
                <div className="flex items-center justify-between gap-2 mb-1">
                  <span className="text-xs font-semibold text-slate-50">
                    {hoveredGov.name[locale]}
                  </span>
                  <span className="text-[10px] font-mono text-slate-400">
                    {hoveredGov.pcode}
                  </span>
                </div>
                <div className="space-y-0.5 text-[11px] font-mono tabular-nums">
                  <div className="flex justify-between gap-3">
                    <span className="text-slate-400">{t.map.pin}</span>
                    <span className="text-cyan-200">{formatCompactNumber(hoveredGov.pin)}</span>
                  </div>
                  <div className="flex justify-between gap-3">
                    <span className="text-slate-400">{t.map.coverage}</span>
                    <span className="text-teal-200">{hoveredGov.coveragePct}%</span>
                  </div>
                  <div className="flex justify-between gap-3">
                    <span className="text-slate-400">{t.severityLabel}</span>
                    <span className={SEVERITY_META[hoveredGov.overallSeverity].textClass}>
                      {hoveredGov.severityScore.toFixed(1)} · L{hoveredGov.overallSeverity}
                    </span>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Active / Focused Governorate Compact Footer Readout */}
          {activeMapGov && (
            <div className="mt-2.5 pt-2.5 border-t border-white/[0.07] flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="flex items-center gap-2 min-w-0">
                <span className="text-[11px] uppercase tracking-wider text-slate-400 rtl:normal-case rtl:tracking-normal">
                  {t.overview.selectedLabel}:
                </span>
                <span className="font-semibold text-slate-50 truncate">
                  {activeMapGov.name[locale]}
                </span>
                <span
                  className={`px-1.5 py-0.5 rounded border font-mono text-[10px] font-semibold ${
                    SEVERITY_META[activeMapGov.overallSeverity].bgClass
                  } ${SEVERITY_META[activeMapGov.overallSeverity].borderClass} ${
                    SEVERITY_META[activeMapGov.overallSeverity].textClass
                  }`}
                >
                  {locale === 'ar'
                    ? SEVERITY_META[activeMapGov.overallSeverity].shortAr
                    : SEVERITY_META[activeMapGov.overallSeverity].shortEn}
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-3 font-mono tabular-nums text-[11px]">
                <span className="text-slate-300">
                  {t.overview.colPin}{' '}
                  <strong className="text-cyan-200">{formatCompactNumber(activeMapGov.pin)}</strong>
                </span>
                <span className="text-slate-300">
                  {t.overview.colDisp}{' '}
                  <strong className="text-orange-200">{formatCompactNumber(activeMapGov.displacement)}</strong>
                </span>
                <span className="text-slate-300">
                  {t.overview.colCov}{' '}
                  <strong className="text-teal-200">{activeMapGov.coveragePct}%</strong>
                </span>
              </div>
            </div>
          )}
        </section>

        {/* Ranked Severity List with proportional row background bar + aligned tabular columns */}
        <section className="hud-panel p-3.5 sm:p-4 flex flex-col min-h-[420px]">
          <div className="flex items-start justify-between gap-2 mb-2.5">
            <div>
              <h2 className="hud-section-title">{t.overview.priorityGovs}</h2>
              <p className="text-xs text-slate-400 mt-0.5">{t.overview.priorityGovsSub}</p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('severity')}
              className="no-print text-[11px] font-mono text-cyan-300 hover:text-cyan-200 whitespace-nowrap shrink-0 mt-0.5"
            >
              {t.overview.openSeverityMatrix}
            </button>
          </div>

          {/* Laser-Aligned Column Headers */}
          <div className="grid grid-cols-[20px_minmax(0,1fr)_52px_50px_42px] gap-2 px-2.5 py-1.5 text-[10px] font-mono uppercase tracking-wider text-slate-400 border-b border-white/[0.08] rtl:normal-case rtl:tracking-normal">
            <span className="text-start">#</span>
            <span className="text-start">{t.overview.colGov}</span>
            <span className="text-end">{t.overview.colPin}</span>
            <span className="text-end">{t.overview.colScore}</span>
            <span className="text-end">{t.overview.colCov}</span>
          </div>

          {rankedGovs.length === 0 ? (
            <div className="flex-1 flex items-center justify-center text-sm text-slate-400 py-10">
              {t.overview.emptyFiltered}
            </div>
          ) : (
            <div className="flex-1 overflow-y-auto max-h-[396px] divide-y divide-white/[0.04]">
              {rankedGovs.map((g, idx) => {
                const effSev =
                  filters.sector === 'all' ? g.overallSeverity : g.sectorSeverity[filters.sector];
                const meta = SEVERITY_META[effSev];
                const isSelected = filters.governorate === g.id;
                const isHovered = hoveredGovId === g.id;
                const pctBar = (g.severityScore / 5) * 100;

                return (
                  <button
                    key={g.id}
                    type="button"
                    onMouseEnter={() => setHoveredGovId(g.id)}
                    onMouseLeave={() => setHoveredGovId(null)}
                    onClick={() => onSelectGovernorate(isSelected ? 'all' : g.id)}
                    className={`relative overflow-hidden w-full grid grid-cols-[20px_minmax(0,1fr)_52px_50px_42px] gap-2 items-center px-2.5 py-2 text-xs transition-colors ${
                      isSelected
                        ? 'ring-1 ring-inset ring-cyan-400/55 bg-cyan-400/10'
                        : isHovered
                        ? 'bg-white/[0.06]'
                        : 'hover:bg-white/[0.03]'
                    }`}
                  >
                    {/* Proportional Severity Background Bar */}
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-y-0 start-0 transition-all duration-300"
                      style={{
                        width: `${pctBar}%`,
                        backgroundColor: `${meta.hex}1A`,
                      }}
                    />
                    <span className="relative z-10 font-mono tabular-nums text-[11px] text-slate-400 text-start">
                      {idx + 1}
                    </span>
                    <span className="relative z-10 font-medium text-slate-100 text-start truncate">
                      {g.name[locale]}
                    </span>
                    <span className="relative z-10 font-mono tabular-nums text-[11px] text-slate-200 text-end">
                      {formatCompactNumber(g.pin)}
                    </span>
                    <span
                      className={`relative z-10 font-mono tabular-nums text-[11px] font-semibold text-end ${meta.textClass}`}
                    >
                      {g.severityScore.toFixed(1)}
                    </span>
                    <span className="relative z-10 font-mono tabular-nums text-[11px] text-slate-300 text-end">
                      {g.coveragePct}%
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </section>
      </motion.div>

      {/* Secondary Analytics Row: Trend Chart (full crosshair + direct labels) + Sector Bars */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.26, delay: 0.18, ease: [0.16, 1, 0.3, 1] }}
        className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch"
      >
        {/* Trend Chart with horizontal + vertical dashed crosshair & direct labels */}
        <section className="lg:col-span-7 hud-panel p-4 flex flex-col">
          <div className="flex flex-wrap items-start justify-between gap-2 mb-3">
            <div>
              <h2 className="hud-section-title">{t.overview.trendTitle}</h2>
              <p className="text-xs text-slate-400 mt-0.5">{t.overview.trendSub}</p>
            </div>
            <span className="text-[11px] font-mono text-slate-400 tabular-nums">
              {t.dateRanges[filters.dateRange]}
            </span>
          </div>

          <div className="relative flex-1 min-h-[228px] w-full">
            <svg
              viewBox={`0 0 ${chartW} ${chartH}`}
              className="w-full h-full"
              role="img"
              aria-label={t.overview.trendTitle}
              onMouseLeave={() => setHoverMonthIdx(null)}
            >
              <defs>
                <linearGradient id="ov-pin-area" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#22D3EE" stopOpacity="0.22" />
                  <stop offset="100%" stopColor="#22D3EE" stopOpacity="0" />
                </linearGradient>
                <linearGradient id="ov-reached-area" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#2DD4BF" stopOpacity="0.22" />
                  <stop offset="100%" stopColor="#2DD4BF" stopOpacity="0" />
                </linearGradient>
              </defs>

              {[0, 0.25, 0.5, 0.75, 1].map((pct) => {
                const y = padT + innerH - pct * innerH;
                return (
                  <g key={pct}>
                    <line
                      x1={padL}
                      y1={y}
                      x2={chartW - padR}
                      y2={y}
                      stroke="rgba(255,255,255,0.05)"
                      strokeWidth="1"
                    />
                    <text
                      x={padL - 8}
                      y={y + 3.5}
                      textAnchor="end"
                      fill="#A3B1C6"
                      fontSize="11"
                      className="font-mono tabular-nums"
                    >
                      {formatCompactNumber(maxTrend * pct)}
                    </text>
                  </g>
                );
              })}

              {trendSeries.length > 0 && (
                <>
                  <path d={areaPath('pin')} fill="url(#ov-pin-area)" />
                  <path d={areaPath('reached')} fill="url(#ov-reached-area)" />
                  <path
                    d={linePath('pin')}
                    fill="none"
                    stroke="#22D3EE"
                    strokeWidth="2.1"
                    strokeLinejoin="round"
                    strokeLinecap="round"
                  />
                  <path
                    d={linePath('targeted')}
                    fill="none"
                    stroke="#38BDF8"
                    strokeWidth="1.75"
                    strokeDasharray="5 4"
                    strokeLinejoin="round"
                  />
                  <path
                    d={linePath('reached')}
                    fill="none"
                    stroke="#2DD4BF"
                    strokeWidth="2.1"
                    strokeLinejoin="round"
                    strokeLinecap="round"
                  />

                  {endLabels.map((lbl) => (
                    <g key={lbl.key}>
                      <circle
                        cx={xPos(trendSeries.length - 1)}
                        cy={yPos(lbl.value)}
                        r="3.5"
                        fill={lbl.color}
                        stroke="#070B12"
                        strokeWidth="1.5"
                      />
                      <text
                        x={chartW - padR + 10}
                        y={lbl.rawY + 3.5}
                        fill={lbl.color}
                        fontSize="11"
                        fontWeight="600"
                        className="font-mono tabular-nums"
                      >
                        {lbl.label} {formatCompactNumber(lbl.value)}
                      </text>
                    </g>
                  ))}
                </>
              )}

              {/* Full Horizontal + Vertical Crosshair */}
              {hoverMonthIdx !== null && trendSeries[hoverMonthIdx] && (
                <g className="pointer-events-none">
                  <line
                    x1={xPos(hoverMonthIdx)}
                    y1={padT}
                    x2={xPos(hoverMonthIdx)}
                    y2={padT + innerH}
                    stroke="rgba(34,211,238,0.45)"
                    strokeWidth="1"
                    strokeDasharray="3 3"
                  />
                  <line
                    x1={padL}
                    y1={yPos(trendSeries[hoverMonthIdx].pin)}
                    x2={chartW - padR}
                    y2={yPos(trendSeries[hoverMonthIdx].pin)}
                    stroke="rgba(34,211,238,0.28)"
                    strokeWidth="1"
                    strokeDasharray="3 3"
                  />
                  <circle cx={xPos(hoverMonthIdx)} cy={yPos(trendSeries[hoverMonthIdx].pin)} r="4.5" fill="#22D3EE" stroke="#070B12" strokeWidth="1.5" />
                  <circle cx={xPos(hoverMonthIdx)} cy={yPos(trendSeries[hoverMonthIdx].targeted)} r="3.5" fill="#38BDF8" stroke="#070B12" strokeWidth="1.5" />
                  <circle cx={xPos(hoverMonthIdx)} cy={yPos(trendSeries[hoverMonthIdx].reached)} r="4.5" fill="#2DD4BF" stroke="#070B12" strokeWidth="1.5" />
                </g>
              )}

              {trendSeries.map((d, i) => {
                const colW = trendSeries.length > 1 ? innerW / (trendSeries.length - 1) : innerW;
                return (
                  <g key={d.month}>
                    <text
                      x={xPos(i)}
                      y={chartH - 8}
                      textAnchor="middle"
                      fill={hoverMonthIdx === i ? '#F8FAFC' : '#A3B1C6'}
                      fontSize="11"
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
                className="pointer-events-none absolute top-2 start-14 rounded-lg bg-[#09111D]/95 border border-white/[0.16] px-3 py-2 text-xs shadow-xl"
                dir="ltr"
              >
                <div className="font-mono font-semibold text-cyan-200 mb-1">
                  {hoveredPoint.month} 2026
                </div>
                <div className="grid grid-cols-2 gap-x-4 gap-y-0.5 font-mono tabular-nums text-[11px]">
                  <span className="text-slate-400">{t.overview.legendPin}:</span>
                  <span className="text-cyan-200 text-end">{formatCompactNumber(hoveredPoint.pin)}</span>
                  <span className="text-slate-400">{t.overview.legendTargeted}:</span>
                  <span className="text-sky-200 text-end">{formatCompactNumber(hoveredPoint.targeted)}</span>
                  <span className="text-slate-400">{t.overview.legendReached}:</span>
                  <span className="text-teal-200 text-end">{formatCompactNumber(hoveredPoint.reached)}</span>
                </div>
              </div>
            )}
          </div>
        </section>

        {/* Sector Bars + Compact Severity Breakdown */}
        <section className="lg:col-span-5 hud-panel p-4 flex flex-col gap-3.5">
          <div>
            <h2 className="hud-section-title">{t.overview.sectorNeeds}</h2>
            <p className="text-xs text-slate-400 mt-0.5">{t.overview.sectorNeedsSub}</p>
          </div>
          <div className="space-y-1.5 flex-1">
            {sectorBars.map((bar) => {
              const isSelected = filters.sector === bar.id;
              const widthPct = (bar.pin / maxSectorPin) * 100;
              const sevColor =
                bar.avgSev >= 4.2
                  ? SEVERITY_META[5].hex
                  : bar.avgSev >= 3.6
                  ? SEVERITY_META[4].hex
                  : bar.avgSev >= 3.0
                  ? SEVERITY_META[3].hex
                  : SEVERITY_META[2].hex;
              return (
                <button
                  key={bar.id}
                  type="button"
                  onClick={() => onSelectSector(isSelected ? 'all' : bar.id)}
                  className={`w-full text-start rounded-lg px-2.5 py-1.5 transition-colors border ${
                    isSelected
                      ? 'bg-cyan-400/12 border-cyan-400/40'
                      : 'border-transparent hover:bg-white/[0.04]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 text-xs mb-1">
                    <span className="font-medium text-slate-200 truncate">{bar.label}</span>
                    <span className="font-mono tabular-nums text-[11px] text-slate-200 shrink-0">
                      {formatCompactNumber(bar.pin)}{' '}
                      <span className="text-slate-400">· {bar.avgSev.toFixed(1)}</span>
                    </span>
                  </div>
                  <div className="h-1.5 w-full rounded-full bg-white/[0.06] overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-300"
                      style={{
                        width: `${widthPct}%`,
                        backgroundColor: isSelected ? '#22D3EE' : sevColor,
                      }}
                    />
                  </div>
                </button>
              );
            })}
          </div>

          <div className="pt-3 border-t border-white/[0.07]">
            <div className="flex items-center justify-between text-[11px] text-slate-400 mb-2">
              <span>{t.overview.severityDist}</span>
              <span className="inline-flex items-center gap-1 font-mono text-rose-200">
                <AlertTriangle className="w-3 h-3" aria-hidden="true" />
                {severityCounts
                  .filter((c) => c.level >= 4)
                  .reduce((s, c) => s + c.count, 0)}{' '}
                L4–L5
              </span>
            </div>
            <div className="flex gap-1 h-2.5 w-full rounded-md overflow-hidden bg-white/[0.04]">
              {severityCounts.map(({ level, count }) => {
                if (count === 0) return null;
                const meta = SEVERITY_META[level];
                const pct = (count / Math.max(allGovernorates.length, 1)) * 100;
                return (
                  <button
                    key={level}
                    type="button"
                    onClick={() =>
                      onSelectSeverity(filters.severity === level ? 'all' : level)
                    }
                    title={`${locale === 'ar' ? meta.shortAr : meta.shortEn}: ${count}`}
                    className="h-full transition-opacity hover:opacity-100 opacity-90"
                    style={{ width: `${pct}%`, backgroundColor: meta.hex }}
                    aria-label={`${meta[locale]}: ${count}`}
                  />
                );
              })}
            </div>
          </div>
        </section>
      </motion.div>
    </div>
  );
}
