'use client';

import { useMemo, useState } from 'react';
import { Filter, X, AlertTriangle, Users, ShieldAlert, Layers } from 'lucide-react';
import type {
  AlertItem,
  FilterState,
  GovernorateId,
  GovernorateRecord,
  Locale,
  MapLayerId,
  SectorId,
  SeverityLevel,
} from '@/lib/types';
import { GOVERNORATE_BY_ID, formatCompactNumber, formatCurrencyCompact } from '@/lib/data';
import { SECTORS, SEVERITY_META, UI_COPY } from '@/lib/i18n';
import {
  EUPHRATES_PATH,
  GRATICULE_LINES,
  LEADER_LABELS,
  NEIGHBOR_LABELS,
  SYRIA_MAP_SHAPES,
  SYRIA_OUTLINE_PATH,
} from '@/components/SyriaMapData';

interface MapObservatoryModuleProps {
  locale: Locale;
  allGovernorates: GovernorateRecord[];
  activeAlerts: AlertItem[];
  filters: FilterState;
  onSelectGovernorate: (id: GovernorateId | 'all') => void;
  onSelectSector: (sector: SectorId | 'all') => void;
}

function getLayerFill(
  gov: GovernorateRecord,
  layer: MapLayerId,
  sectorFilter: SectorId | 'all'
): string {
  if (layer === 'severity') {
    const lvl = sectorFilter === 'all' ? gov.overallSeverity : gov.sectorSeverity[sectorFilter];
    return SEVERITY_META[lvl].hex;
  }
  if (layer === 'pin') {
    const val = sectorFilter === 'all' ? gov.pin : gov.sectorPin[sectorFilter];
    const maxVal = sectorFilter === 'all' ? 3300000 : 2800000;
    const ratio = Math.min(1, val / maxVal);
    if (ratio > 0.72) return '#06B6D4';
    if (ratio > 0.48) return '#0891B2';
    if (ratio > 0.28) return '#0E7490';
    if (ratio > 0.14) return '#155E75';
    return '#164E63';
  }
  if (layer === 'displacement') {
    const ratio = Math.min(1, gov.displacement / 1800000);
    if (ratio > 0.65) return '#EF4444';
    if (ratio > 0.38) return '#F97316';
    if (ratio > 0.2) return '#F59E0B';
    if (ratio > 0.1) return '#D97706';
    return '#334155';
  }
  // Coverage (higher = greener)
  if (gov.coveragePct >= 75) return '#10B981';
  if (gov.coveragePct >= 64) return '#34D399';
  if (gov.coveragePct >= 58) return '#F59E0B';
  return '#F97316';
}

export function MapObservatoryModule({
  locale,
  allGovernorates,
  activeAlerts,
  filters,
  onSelectGovernorate,
  onSelectSector,
}: MapObservatoryModuleProps) {
  const t = UI_COPY[locale];
  const [layer, setLayer] = useState<MapLayerId>('severity');
  const [hoveredId, setHoveredId] = useState<GovernorateId | null>(null);
  const [cursor, setCursor] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [focusedGovId, setFocusedGovId] = useState<GovernorateId | null>(
    filters.governorate !== 'all' ? filters.governorate : 'idlib'
  );

  const selectedGovId =
    filters.governorate !== 'all' ? filters.governorate : focusedGovId;
  const selectedGov = selectedGovId ? GOVERNORATE_BY_ID[selectedGovId] : null;
  const hoveredGov = hoveredId ? GOVERNORATE_BY_ID[hoveredId] : null;

  const alertsForSelected = useMemo(() => {
    if (!selectedGov) return [];
    return activeAlerts.filter((a) => a.governorate === selectedGov.id);
  }, [activeAlerts, selectedGov]);

  const layers: MapLayerId[] = ['severity', 'pin', 'displacement', 'coverage'];

  const legendItems = useMemo(() => {
    if (layer === 'severity') {
      return ([1, 2, 3, 4, 5] as SeverityLevel[]).map((lvl) => {
        const count = allGovernorates.filter((g) => {
          const eff =
            filters.sector === 'all' ? g.overallSeverity : g.sectorSeverity[filters.sector];
          return eff === lvl;
        }).length;
        return {
          color: SEVERITY_META[lvl].hex,
          label: `${locale === 'ar' ? SEVERITY_META[lvl].shortAr : SEVERITY_META[lvl].shortEn} (${count})`,
        };
      });
    }
    if (layer === 'pin') {
      return [
        { color: '#164E63', label: '< 450K' },
        { color: '#155E75', label: '450K–900K' },
        { color: '#0E7490', label: '900K–1.6M' },
        { color: '#0891B2', label: '1.6M–2.4M' },
        { color: '#06B6D4', label: '> 2.4M' },
      ];
    }
    if (layer === 'displacement') {
      return [
        { color: '#334155', label: '< 180K' },
        { color: '#D97706', label: '180K–360K' },
        { color: '#F59E0B', label: '360K–680K' },
        { color: '#F97316', label: '680K–1.2M' },
        { color: '#EF4444', label: '> 1.2M' },
      ];
    }
    return [
      { color: '#F97316', label: '< 58%' },
      { color: '#F59E0B', label: '58–63%' },
      { color: '#34D399', label: '64–74%' },
      { color: '#10B981', label: '≥ 75%' },
    ];
  }, [layer, locale, allGovernorates, filters.sector]);

  const selectedShape = selectedGovId
    ? SYRIA_MAP_SHAPES.find((s) => s.id === selectedGovId)
    : null;

  const handleMouseMove = (e: React.MouseEvent<SVGSVGElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    setCursor({
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
    });
  };

  return (
    <div className="space-y-4">
      {/* Sticky Module Subheader & Layer Toggles */}
      <div className="sticky top-[78px] z-20 -mx-3 sm:-mx-4 px-3 sm:px-4 py-2 bg-[#070C14]/88 backdrop-blur-md border-b border-white/[0.06] flex flex-wrap items-center justify-between gap-2.5">
        <div className="min-w-0">
          <h1 className="hud-section-title">{t.map.title}</h1>
          <p className="text-xs text-slate-400 mt-0.5 truncate max-w-xl">{t.map.subtitle}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div
            className="inline-flex items-center gap-1 p-1 rounded-lg bg-[#0A111D] border border-cyan-400/18"
            role="group"
            aria-label={t.map.layerLabel}
          >
            <Layers className="w-3.5 h-3.5 text-slate-400 ms-1.5 me-0.5 shrink-0" aria-hidden="true" />
            {layers.map((id) => {
              const active = layer === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => setLayer(id)}
                  className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'bg-cyan-400/18 text-cyan-200 border border-cyan-400/35'
                      : 'text-slate-400 hover:text-slate-200 border border-transparent'
                  }`}
                >
                  {t.mapLayers[id]}
                </button>
              );
            })}
          </div>
          {filters.governorate !== 'all' && (
            <button
              type="button"
              onClick={() => onSelectGovernorate('all')}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-300 hover:text-white bg-white/5 hover:bg-white/10 border border-slate-700/80 rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              <X className="w-3.5 h-3.5" aria-hidden="true" />
              {t.map.resetView}
            </button>
          )}
        </div>
      </div>

      {/* Main Split: Stylized SVG Choropleth + Detail Drawer */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-stretch">
        {/* Map Canvas */}
        <section className="xl:col-span-8 hud-panel p-4 flex flex-col relative overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
            <span className="text-xs text-slate-400">{t.map.hoverHint}</span>
            <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-300">
              {legendItems.map((item) => (
                <span key={item.label} className="inline-flex items-center gap-1.5 whitespace-nowrap">
                  <span
                    className="w-2.5 h-2.5 rounded-sm shrink-0"
                    style={{ backgroundColor: item.color }}
                    aria-hidden="true"
                  />
                  <span className="font-mono tabular-nums">{item.label}</span>
                </span>
              ))}
            </div>
          </div>

          <div className="relative flex-1 min-h-[380px] sm:min-h-[460px] flex items-center justify-center rounded-lg bg-[#05090F]/80 border border-cyan-400/10 overflow-hidden">
            {/* Subtle radial HUD grid accent */}
            <svg
              viewBox="0 0 800 560"
              className="w-full h-full max-h-[540px] select-none"
              role="img"
              aria-label={t.map.title}
              onMouseMove={handleMouseMove}
              onMouseLeave={() => setHoveredId(null)}
            >
              <defs>
                <filter id="syria-glow" x="-10%" y="-10%" width="120%" height="120%">
                  <feGaussianBlur stdDeviation="4" result="blur" />
                  <feMerge>
                    <feMergeNode in="blur" />
                    <feMergeNode in="SourceGraphic" />
                  </feMerge>
                </filter>
                <pattern id="sea-hatch" width="12" height="12" patternUnits="userSpaceOnUse">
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
                      y2={532}
                      stroke="rgba(34,211,238,0.06)"
                      strokeWidth="1"
                      strokeDasharray="3 5"
                    />
                    <text
                      x={g.x}
                      y={542}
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

              {/* Mediterranean sea subtle tint */}
              <rect x="0" y="140" width="128" height="185" fill="url(#sea-hatch)" />
              <text
                x="56"
                y="236"
                textAnchor="middle"
                fill="rgba(34,211,238,0.38)"
                fontSize="10"
                className="font-sans"
                transform="rotate(-90 56 236)"
              >
                {t.map.seaLabel}
              </text>

              {/* Neighbor context labels */}
              {NEIGHBOR_LABELS.map((n) => (
                <text
                  key={n.key}
                  x={n.x}
                  y={n.y}
                  textAnchor="middle"
                  fill="rgba(148,163,184,0.36)"
                  fontSize="12"
                  fontWeight="500"
                  letterSpacing="0.08em"
                >
                  {t.map.neighbors[n.key]}
                </text>
              ))}

              {/* Subtle outer silhouette glow */}
              <path
                d={SYRIA_OUTLINE_PATH}
                fill="none"
                stroke="rgba(34,211,238,0.22)"
                strokeWidth="3"
                filter="url(#syria-glow)"
              />

              {/* 14 Governorate Choropleth Regions */}
              {SYRIA_MAP_SHAPES.map((shape) => {
                const gov = GOVERNORATE_BY_ID[shape.id];
                const fillHex = getLayerFill(gov, layer, filters.sector);
                const isSelected = selectedGovId === shape.id;
                const isGloballyFiltered =
                  filters.governorate !== 'all' && filters.governorate !== shape.id;
                const isSevDimmed =
                  filters.severity !== 'all' &&
                  (filters.sector === 'all'
                    ? gov.overallSeverity
                    : gov.sectorSeverity[filters.sector]) !== filters.severity;
                const isHovered = hoveredId === shape.id;
                const dimmed = isGloballyFiltered || isSevDimmed;

                return (
                  <g key={shape.id}>
                    <path
                      d={shape.path}
                      fill={fillHex}
                      fillOpacity={dimmed ? 0.22 : isSelected ? 0.92 : isHovered ? 0.88 : 0.68}
                      stroke={isSelected ? '#22D3EE' : isHovered ? '#E0F2FE' : '#070B12'}
                      strokeWidth={isSelected ? 2.6 : shape.isInset ? 2 : 1.5}
                      strokeLinejoin="round"
                      className="cursor-pointer transition-all duration-150 focus:outline-none"
                      role="button"
                      tabIndex={0}
                      aria-label={`${gov.name[locale]} — ${SEVERITY_META[gov.overallSeverity][locale]}`}
                      onMouseEnter={() => setHoveredId(shape.id)}
                      onFocus={() => setHoveredId(shape.id)}
                      onBlur={() => setHoveredId(null)}
                      onClick={() => {
                        setFocusedGovId(shape.id);
                        onSelectGovernorate(
                          filters.governorate === shape.id ? 'all' : shape.id
                        );
                      }}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          setFocusedGovId(shape.id);
                          onSelectGovernorate(
                            filters.governorate === shape.id ? 'all' : shape.id
                          );
                        }
                      }}
                    />
                  </g>
                );
              })}

              {/* Euphrates River Overlay */}
              <path
                d={EUPHRATES_PATH}
                fill="none"
                stroke="rgba(186, 230, 253, 0.55)"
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

              {/* Leader-line Labels for small governorates */}
              {(['damascus', 'quneitra'] as const).map((govKey) => {
                const leader = LEADER_LABELS[govKey];
                const gov = GOVERNORATE_BY_ID[govKey];
                const isSelected = selectedGovId === govKey;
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

              {/* Single-DOM-node Governorate Labels */}
              {SYRIA_MAP_SHAPES.filter(
                (s) => s.id !== 'damascus' && s.id !== 'quneitra'
              ).map((shape) => {
                const gov = GOVERNORATE_BY_ID[shape.id];
                const isSelected = selectedGovId === shape.id;
                const isDimmed =
                  (filters.governorate !== 'all' && filters.governorate !== shape.id) ||
                  (filters.severity !== 'all' &&
                    (filters.sector === 'all'
                      ? gov.overallSeverity
                      : gov.sectorSeverity[filters.sector]) !== filters.severity);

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
                    key={`lbl-${shape.id}`}
                    x={shape.labelX}
                    y={shape.labelY}
                    textAnchor="middle"
                    fill={isSelected ? '#FFFFFF' : '#F1F5F9'}
                    fontSize="10"
                    fontWeight="600"
                    opacity={isDimmed ? 0.35 : 1}
                    className="pointer-events-none map-label-text"
                  >
                    {shortText}
                  </text>
                );
              })}
            </svg>

            {/* Floating Hover Tooltip */}
            {hoveredGov && (
              <div
                className="pointer-events-none absolute z-20 rounded-lg bg-[#09111E]/95 border border-cyan-400/35 px-3 py-2.5 shadow-2xl min-w-[180px]"
                style={{
                  left: Math.min(cursor.x + 14, 520),
                  top: Math.max(cursor.y - 12, 12),
                }}
              >
                <div className="flex items-center justify-between gap-3 mb-1.5">
                  <span className="text-xs font-semibold text-slate-50">
                    {hoveredGov.name[locale]}
                  </span>
                  <span className="font-mono text-[10px] text-slate-400">
                    {hoveredGov.pcode}
                  </span>
                </div>
                <div className="space-y-1 text-[11px] font-mono tabular-nums">
                  <div className="flex justify-between gap-4">
                    <span className="text-slate-400">{t.map.pin}:</span>
                    <span className="text-cyan-200">{formatCompactNumber(hoveredGov.pin)}</span>
                  </div>
                  <div className="flex justify-between gap-4">
                    <span className="text-slate-400">{t.map.displacement}:</span>
                    <span className="text-orange-200">{formatCompactNumber(hoveredGov.displacement)}</span>
                  </div>
                  <div className="flex justify-between gap-4">
                    <span className="text-slate-400">{t.map.coverage}:</span>
                    <span className="text-emerald-300">{hoveredGov.coveragePct}%</span>
                  </div>
                  <div className="flex justify-between gap-4">
                    <span className="text-slate-400">{t.severityLabel}:</span>
                    <span className={SEVERITY_META[hoveredGov.overallSeverity].textClass}>
                      {locale === 'ar'
                        ? SEVERITY_META[hoveredGov.overallSeverity].shortAr
                        : SEVERITY_META[hoveredGov.overallSeverity].shortEn}
                    </span>
                  </div>
                </div>
              </div>
            )}
          </div>
        </section>

        {/* Right Detail Drawer */}
        <aside className="xl:col-span-4 hud-panel p-4 flex flex-col gap-4">
          {!selectedGov ? (
            <div className="flex-1 flex items-center justify-center text-center text-sm text-slate-400 py-12">
              {t.map.detailEmpty}
            </div>
          ) : (
            <>
              <div className="flex items-start justify-between gap-3 pb-3 border-b border-cyan-400/12">
                <div>
                  <div className="flex items-center gap-2 text-xs text-slate-400">
                    <span className="font-mono text-cyan-300">{selectedGov.pcode}</span>
                    <span aria-hidden="true">·</span>
                    <span>{selectedGov.region[locale]}</span>
                  </div>
                  <h2 className="text-lg font-semibold text-slate-50 mt-0.5">
                    {selectedGov.name[locale]}
                  </h2>
                </div>
                <span
                  className={`px-2.5 py-1 rounded-md border text-xs font-mono font-medium whitespace-nowrap shrink-0 ${
                    SEVERITY_META[selectedGov.overallSeverity].bgClass
                  } ${SEVERITY_META[selectedGov.overallSeverity].borderClass} ${
                    SEVERITY_META[selectedGov.overallSeverity].textClass
                  }`}
                >
                  {locale === 'ar'
                    ? SEVERITY_META[selectedGov.overallSeverity].shortAr
                    : SEVERITY_META[selectedGov.overallSeverity].shortEn}
                </span>
              </div>

              {/* Metrics Grid */}
              <div className="grid grid-cols-2 gap-3 text-xs">
                <div className="rounded-lg bg-[#080E18] border border-cyan-400/12 p-3">
                  <div className="text-slate-400 mb-1 flex items-center gap-1.5">
                    <Users className="w-3.5 h-3.5 text-cyan-400" aria-hidden="true" />
                    {t.map.population}
                  </div>
                  <div className="text-base font-semibold font-mono tabular-nums text-slate-100">
                    {formatCompactNumber(selectedGov.population)}
                  </div>
                </div>
                <div className="rounded-lg bg-[#080E18] border border-cyan-400/12 p-3">
                  <div className="text-slate-400 mb-1">{t.map.pin}</div>
                  <div className="text-base font-semibold font-mono tabular-nums text-cyan-200">
                    {formatCompactNumber(selectedGov.pin)}
                  </div>
                </div>
                <div className="rounded-lg bg-[#080E18] border border-cyan-400/12 p-3">
                  <div className="text-slate-400 mb-1">{t.map.displacement}</div>
                  <div className="text-base font-semibold font-mono tabular-nums text-orange-300">
                    {formatCompactNumber(selectedGov.displacement)}
                  </div>
                </div>
                <div className="rounded-lg bg-[#080E18] border border-cyan-400/12 p-3">
                  <div className="text-slate-400 mb-1">{t.map.coverage}</div>
                  <div className="text-base font-semibold font-mono tabular-nums text-emerald-300">
                    {selectedGov.coveragePct}%
                  </div>
                </div>
              </div>

              {/* Secondary Stats */}
              <div className="grid grid-cols-3 gap-2 text-xs py-2.5 px-3 rounded-lg bg-white/[0.02] border border-slate-800/80">
                <div>
                  <div className="text-[11px] text-slate-400">{t.map.fundingGap}</div>
                  <div className="font-mono tabular-nums font-medium text-amber-300 mt-0.5">
                    {formatCurrencyCompact(
                      Math.max(0, selectedGov.fundingRequiredUsd - selectedGov.fundingReceivedUsd)
                    )}
                  </div>
                </div>
                <div>
                  <div className="text-[11px] text-slate-400">{t.map.partners}</div>
                  <div className="font-mono tabular-nums font-medium text-slate-100 mt-0.5">
                    {selectedGov.activePartners}
                  </div>
                </div>
                <div>
                  <div className="text-[11px] text-slate-400">{t.map.accessConstraint}</div>
                  <div className="font-medium text-slate-200 mt-0.5 flex items-center gap-1">
                    <ShieldAlert className="w-3 h-3 text-amber-400 shrink-0" aria-hidden="true" />
                    <span className="truncate">{t.map.accessLevels[selectedGov.accessConstraint]}</span>
                  </div>
                </div>
              </div>

              {/* Sector Severity Breakdown */}
              <div>
                <h3 className="text-xs font-semibold text-slate-200 mb-2">
                  {t.map.sectorBreakdown}
                </h3>
                <div className="space-y-1.5">
                  {SECTORS.map((sec) => {
                    const sev = selectedGov.sectorSeverity[sec.id];
                    const meta = SEVERITY_META[sev];
                    const isActiveSector = filters.sector === sec.id;
                    return (
                      <button
                        key={sec.id}
                        type="button"
                        onClick={() => onSelectSector(isActiveSector ? 'all' : sec.id)}
                        className={`w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-md text-xs transition-colors border ${
                          isActiveSector
                            ? 'bg-cyan-400/12 border-cyan-400/35'
                            : 'border-transparent hover:bg-white/[0.03]'
                        }`}
                      >
                        <span className="text-slate-300 truncate">
                          {locale === 'ar' ? sec.ar : sec.en}
                        </span>
                        <div className="flex items-center gap-2 shrink-0">
                          <span className="font-mono tabular-nums text-[11px] text-slate-400">
                            {formatCompactNumber(selectedGov.sectorPin[sec.id])}
                          </span>
                          <span className={`font-mono font-semibold tabular-nums w-5 text-center ${meta.textClass}`}>
                            L{sev}
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Active alerts notice */}
              <div className="flex items-center justify-between gap-2 text-xs px-3 py-2 rounded-lg bg-amber-500/8 border border-amber-400/20 text-amber-200">
                <span className="inline-flex items-center gap-1.5">
                  <AlertTriangle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  {t.map.activeAlertsHere}
                </span>
                <span className="font-mono font-semibold tabular-nums">
                  {alertsForSelected.length}
                </span>
              </div>

              {/* Actions */}
              <div className="flex items-center gap-2 pt-1 mt-auto">
                <button
                  type="button"
                  onClick={() =>
                    onSelectGovernorate(
                      filters.governorate === selectedGov.id ? 'all' : selectedGov.id
                    )
                  }
                  className={`flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium transition-colors ${
                    filters.governorate === selectedGov.id
                      ? 'bg-cyan-400/15 text-cyan-200 border border-cyan-400/40'
                      : 'bg-cyan-400 text-[#041019] hover:bg-cyan-300'
                  }`}
                >
                  <Filter className="w-3.5 h-3.5" aria-hidden="true" />
                  {filters.governorate === selectedGov.id
                    ? t.map.clearSelection
                    : t.map.filterGlobal}
                </button>
              </div>
            </>
          )}
        </aside>
      </div>

      {/* Quick 14-Governorate Strip */}
      <section className="hud-panel rounded-xl p-4">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-xs font-semibold text-slate-200">{t.map.quickListTitle}</h2>
          <span className="text-[11px] font-mono text-slate-400">SY01–SY14</span>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-7 gap-2">
          {allGovernorates.map((g) => {
            const isSelected = selectedGovId === g.id;
            const meta = SEVERITY_META[g.overallSeverity];
            return (
              <button
                key={g.id}
                type="button"
                onClick={() => {
                  setFocusedGovId(g.id);
                  onSelectGovernorate(filters.governorate === g.id ? 'all' : g.id);
                }}
                className={`text-start rounded-lg px-2.5 py-2 border transition-colors ${
                  isSelected
                    ? 'bg-cyan-400/15 border-cyan-400/45 text-cyan-100'
                    : 'bg-[#080E18]/70 border-slate-800/80 hover:border-cyan-400/25 text-slate-200'
                }`}
              >
                <div className="flex items-center justify-between gap-1">
                  <span className="text-xs font-medium truncate">{g.name[locale]}</span>
                  <span className={`text-[10px] font-mono font-semibold ${meta.textClass}`}>
                    L{g.overallSeverity}
                  </span>
                </div>
                <div className="text-[10px] font-mono tabular-nums text-slate-400 mt-0.5">
                  {formatCompactNumber(g.pin)}
                </div>
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
}
