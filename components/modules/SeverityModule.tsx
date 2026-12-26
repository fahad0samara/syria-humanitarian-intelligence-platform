'use client';

import { useMemo, useState } from 'react';
import { ArrowUpDown, ArrowUp, ArrowDown, Grid3X3, Table2 } from 'lucide-react';
import type {
  FilterState,
  GovernorateId,
  GovernorateRecord,
  Locale,
  SectorId,
  SeverityLevel,
} from '@/lib/types';
import { formatCompactNumber } from '@/lib/data';
import { SECTORS, SEVERITY_META, UI_COPY } from '@/lib/i18n';

interface SeverityModuleProps {
  locale: Locale;
  governorates: GovernorateRecord[];
  filters: FilterState;
  onSelectGovernorate: (id: GovernorateId | 'all') => void;
  onSelectSector: (sector: SectorId | 'all') => void;
  onSelectSeverity: (sev: SeverityLevel | 'all') => void;
}

type SortKey = 'name' | 'overall' | 'score' | 'pin' | 'avg' | SectorId;

function SortIcon({
  col,
  activeKey,
  dir,
}: {
  col: SortKey;
  activeKey: SortKey;
  dir: 'asc' | 'desc';
}) {
  if (activeKey !== col) return <ArrowUpDown className="w-3 h-3 opacity-40" aria-hidden="true" />;
  return dir === 'asc' ? (
    <ArrowUp className="w-3 h-3 text-cyan-400" aria-hidden="true" />
  ) : (
    <ArrowDown className="w-3 h-3 text-cyan-400" aria-hidden="true" />
  );
}

export function SeverityModule({
  locale,
  governorates,
  filters,
  onSelectGovernorate,
  onSelectSector,
  onSelectSeverity,
}: SeverityModuleProps) {
  const t = UI_COPY[locale];
  const [viewMode, setViewMode] = useState<'heatmap' | 'table'>('heatmap');
  const [sortKey, setSortKey] = useState<SortKey>('score');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');

  const handleSort = (key: SortKey) => {
    if (sortKey === key) {
      setSortDir((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortKey(key);
      setSortDir(key === 'name' ? 'asc' : 'desc');
    }
  };

  const rows = useMemo(() => {
    const mapped = governorates.map((g) => {
      const avgSector =
        SECTORS.reduce((s, sec) => s + g.sectorSeverity[sec.id], 0) / SECTORS.length;
      return { gov: g, avgSector };
    });

    mapped.sort((a, b) => {
      let diff = 0;
      if (sortKey === 'name') {
        diff = a.gov.name[locale].localeCompare(b.gov.name[locale], locale);
      } else if (sortKey === 'overall') {
        diff = a.gov.overallSeverity - b.gov.overallSeverity;
      } else if (sortKey === 'score') {
        diff = a.gov.severityScore - b.gov.severityScore;
      } else if (sortKey === 'pin') {
        diff = a.gov.pin - b.gov.pin;
      } else if (sortKey === 'avg') {
        diff = a.avgSector - b.avgSector;
      } else {
        diff = a.gov.sectorSeverity[sortKey] - b.gov.sectorSeverity[sortKey];
      }
      return sortDir === 'asc' ? diff : -diff;
    });

    return mapped;
  }, [governorates, sortKey, sortDir, locale]);

  const summary = useMemo(() => {
    const highGovs = governorates.filter((g) => g.overallSeverity >= 4).length;
    const meanScore = governorates.length
      ? governorates.reduce((s, g) => s + g.severityScore, 0) / governorates.length
      : 0;
    const extremeCells = governorates.reduce(
      (sum, g) =>
        sum + SECTORS.filter((sec) => g.sectorSeverity[sec.id] >= 4).length,
      0
    );
    return { highGovs, meanScore, extremeCells };
  }, [governorates]);

  return (
    <div className="space-y-4">
      <div className="sticky top-[78px] z-20 -mx-3 sm:-mx-4 px-3 sm:px-4 py-2 bg-[#070C14]/88 backdrop-blur-md border-b border-white/[0.06] flex flex-wrap items-center justify-between gap-2.5">
        <div className="min-w-0">
          <h1 className="hud-section-title">{t.severity.title}</h1>
          <p className="text-xs text-slate-400 mt-0.5 truncate max-w-xl">{t.severity.subtitle}</p>
        </div>

        {/* View Mode Switcher */}
        <div className="inline-flex items-center gap-1 p-1 rounded-lg bg-[#0A111D] border border-cyan-400/18">
          <button
            type="button"
            onClick={() => setViewMode('heatmap')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
              viewMode === 'heatmap'
                ? 'bg-cyan-400/18 text-cyan-200 border border-cyan-400/35'
                : 'text-slate-400 hover:text-slate-200 border border-transparent'
            }`}
          >
            <Grid3X3 className="w-3.5 h-3.5" aria-hidden="true" />
            {t.severity.viewHeatmap}
          </button>
          <button
            type="button"
            onClick={() => setViewMode('table')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
              viewMode === 'table'
                ? 'bg-cyan-400/18 text-cyan-200 border border-cyan-400/35'
                : 'text-slate-400 hover:text-slate-200 border border-transparent'
            }`}
          >
            <Table2 className="w-3.5 h-3.5" aria-hidden="true" />
            {t.severity.viewTable}
          </button>
        </div>
      </div>

      {/* Summary Metrics + Interactive Severity Filter Bar */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="hud-panel rounded-xl px-4 py-3.5 flex items-center justify-between">
          <span className="text-xs text-slate-400">{t.severity.summaryHigh}</span>
          <span className="text-xl font-mono font-semibold tabular-nums text-orange-300">
            {summary.highGovs}
            <span className="text-xs text-slate-500 font-normal"> / {governorates.length}</span>
          </span>
        </div>
        <div className="hud-panel rounded-xl px-4 py-3.5 flex items-center justify-between">
          <span className="text-xs text-slate-400">{t.severity.summaryMean}</span>
          <span className="text-xl font-mono font-semibold tabular-nums text-cyan-300">
            {summary.meanScore.toFixed(2)}
            <span className="text-xs text-slate-500 font-normal"> / 5.0</span>
          </span>
        </div>
        <div className="hud-panel rounded-xl px-4 py-3.5 flex items-center justify-between">
          <span className="text-xs text-slate-400">{t.severity.summaryCells}</span>
          <span className="text-xl font-mono font-semibold tabular-nums text-red-300">
            {summary.extremeCells}
            <span className="text-xs text-slate-500 font-normal"> / {governorates.length * SECTORS.length}</span>
          </span>
        </div>
      </div>

      {/* Severity Level Quick Filter */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => onSelectSeverity('all')}
            className={`px-3 py-1.5 rounded-md text-xs font-medium border transition-colors whitespace-nowrap shrink-0 ${
              filters.severity === 'all'
                ? 'bg-cyan-400/18 text-cyan-200 border-cyan-400/40'
                : 'bg-[#0B121D] text-slate-400 border-slate-800 hover:text-slate-200'
            }`}
          >
            {t.allSeverities}
          </button>
          {([1, 2, 3, 4, 5] as SeverityLevel[]).map((lvl) => {
            const meta = SEVERITY_META[lvl];
            const active = filters.severity === lvl;
            return (
              <button
                key={lvl}
                type="button"
                onClick={() => onSelectSeverity(active ? 'all' : lvl)}
                className={`px-3 py-1.5 rounded-md text-xs font-medium border transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? `${meta.bgClass} ${meta.borderClass} ${meta.textClass}`
                    : 'bg-[#0B121D] text-slate-400 border-slate-800 hover:text-slate-200'
                }`}
              >
                {locale === 'ar' ? meta.shortAr : meta.shortEn}
              </button>
            );
          })}
        </div>
        <span className="text-[11px] text-slate-400">{t.severity.sortHint}</span>
      </div>

      {/* Heatmap or Sortable Table */}
      <section className="hud-panel rounded-xl overflow-hidden">
        {rows.length === 0 ? (
          <div className="py-14 text-center text-sm text-slate-400">
            {t.severity.noRows}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs border-collapse min-w-[820px]">
              <thead>
                <tr className="border-b border-cyan-400/15 bg-[#080E18]/90 text-slate-300">
                  <th className="py-3 px-4 text-start font-medium sticky start-0 bg-[#080E18] z-10">
                    <button
                      type="button"
                      onClick={() => handleSort('name')}
                      className="inline-flex items-center gap-1.5 hover:text-cyan-300 transition-colors"
                    >
                      {t.severity.colGov}
                      <SortIcon col="name" activeKey={sortKey} dir={sortDir} />
                    </button>
                  </th>
                  <th className="py-3 px-2.5 text-center font-medium">
                    <button
                      type="button"
                      onClick={() => handleSort('overall')}
                      className="inline-flex items-center gap-1 hover:text-cyan-300 transition-colors"
                    >
                      {t.severity.colOverall}
                      <SortIcon col="overall" activeKey={sortKey} dir={sortDir} />
                    </button>
                  </th>
                  <th className="py-3 px-2.5 text-end font-medium">
                    <button
                      type="button"
                      onClick={() => handleSort('score')}
                      className="inline-flex items-center gap-1 hover:text-cyan-300 transition-colors"
                    >
                      {t.severity.colScore}
                      <SortIcon col="score" activeKey={sortKey} dir={sortDir} />
                    </button>
                  </th>
                  {SECTORS.map((sec) => {
                    const isSecActive = filters.sector === sec.id;
                    return (
                      <th
                        key={sec.id}
                        className={`py-3 px-2 text-center font-medium transition-colors ${
                          isSecActive ? 'bg-cyan-400/10 text-cyan-200' : ''
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => handleSort(sec.id)}
                          className="inline-flex items-center gap-1 hover:text-cyan-300 transition-colors whitespace-nowrap"
                          title={locale === 'ar' ? sec.ar : sec.en}
                        >
                          {locale === 'ar' ? sec.shortAr : sec.shortEn}
                          <SortIcon col={sec.id} activeKey={sortKey} dir={sortDir} />
                        </button>
                      </th>
                    );
                  })}
                  <th className="py-3 px-3 text-end font-medium">
                    <button
                      type="button"
                      onClick={() => handleSort('pin')}
                      className="inline-flex items-center gap-1 hover:text-cyan-300 transition-colors whitespace-nowrap"
                    >
                      {t.severity.colPin}
                      <SortIcon col="pin" activeKey={sortKey} dir={sortDir} />
                    </button>
                  </th>
                  {viewMode === 'table' && (
                    <th className="py-3 px-3 text-end font-medium">
                      <button
                        type="button"
                        onClick={() => handleSort('avg')}
                        className="inline-flex items-center gap-1 hover:text-cyan-300 transition-colors whitespace-nowrap"
                      >
                        {t.severity.colAvg}
                        <SortIcon col="avg" activeKey={sortKey} dir={sortDir} />
                      </button>
                    </th>
                  )}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70">
                {rows.map(({ gov, avgSector }) => {
                  const overallMeta = SEVERITY_META[gov.overallSeverity];
                  const isGovActive = filters.governorate === gov.id;
                  return (
                    <tr
                      key={gov.id}
                      className={`transition-colors ${
                        isGovActive ? 'bg-cyan-400/[0.06]' : 'hover:bg-white/[0.02]'
                      }`}
                    >
                      <td className="py-2.5 px-4 sticky start-0 bg-[#0A111C]/95 backdrop-blur-sm z-10 whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() =>
                            onSelectGovernorate(isGovActive ? 'all' : gov.id)
                          }
                          className="text-start hover:text-cyan-300 transition-colors"
                        >
                          <span className="font-medium text-slate-100">{gov.name[locale]}</span>
                          <span className="ms-2 font-mono text-[10px] text-slate-500">
                            {gov.pcode}
                          </span>
                        </button>
                      </td>
                      <td className="py-2.5 px-2.5 text-center whitespace-nowrap">
                        <span
                          className={`inline-flex items-center justify-center px-2 py-0.5 rounded border font-mono text-[11px] font-semibold tabular-nums ${overallMeta.bgClass} ${overallMeta.borderClass} ${overallMeta.textClass}`}
                        >
                          {gov.overallSeverity}
                        </span>
                      </td>
                      <td className="py-2.5 px-2.5 text-end font-mono tabular-nums text-slate-200 whitespace-nowrap">
                        {gov.severityScore.toFixed(1)}
                      </td>

                      {SECTORS.map((sec) => {
                        const lvl = gov.sectorSeverity[sec.id];
                        const meta = SEVERITY_META[lvl];
                        const isCellSelected =
                          filters.governorate === gov.id && filters.sector === sec.id;
                        const isSecActive = filters.sector === sec.id;

                        if (viewMode === 'heatmap') {
                          return (
                            <td
                              key={sec.id}
                              className={`p-1.5 text-center ${
                                isSecActive ? 'bg-cyan-400/[0.05]' : ''
                              }`}
                            >
                              <button
                                type="button"
                                onClick={() => {
                                  if (isCellSelected) {
                                    onSelectGovernorate('all');
                                    onSelectSector('all');
                                  } else {
                                    onSelectGovernorate(gov.id);
                                    onSelectSector(sec.id);
                                  }
                                }}
                                title={`${gov.name[locale]} · ${locale === 'ar' ? sec.ar : sec.en}: ${meta[locale]} (${formatCompactNumber(gov.sectorPin[sec.id])})`}
                                className={`w-full py-2 px-1 rounded-md font-mono font-semibold text-xs tabular-nums transition-transform hover:scale-[1.03] border ${
                                  isCellSelected
                                    ? 'ring-2 ring-cyan-300 border-cyan-200'
                                    : meta.borderClass
                                }`}
                                style={{
                                  backgroundColor: `${meta.hex}${
                                    lvl === 5 ? '38' : lvl === 4 ? '2E' : lvl === 3 ? '24' : '1A'
                                  }`,
                                  color: meta.hex,
                                }}
                              >
                                {lvl}
                              </button>
                            </td>
                          );
                        }

                        return (
                          <td
                            key={sec.id}
                            className={`py-2.5 px-2 text-center whitespace-nowrap ${
                              isSecActive ? 'bg-cyan-400/[0.06]' : ''
                            }`}
                          >
                            <button
                              type="button"
                              onClick={() => {
                                onSelectGovernorate(isCellSelected ? 'all' : gov.id);
                                onSelectSector(isCellSelected ? 'all' : sec.id);
                              }}
                              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded border font-mono text-[11px] tabular-nums ${meta.bgClass} ${meta.borderClass} ${meta.textClass} ${
                                isCellSelected ? 'ring-1 ring-cyan-300' : ''
                              }`}
                            >
                              <span>{lvl}</span>
                              <span className="font-sans text-[10px] opacity-80">
                                {meta[locale]}
                              </span>
                            </button>
                          </td>
                        );
                      })}

                      <td className="py-2.5 px-3 text-end font-mono tabular-nums text-slate-200 whitespace-nowrap">
                        {formatCompactNumber(gov.pin)}
                      </td>
                      {viewMode === 'table' && (
                        <td className="py-2.5 px-3 text-end font-mono tabular-nums text-cyan-300 whitespace-nowrap">
                          {avgSector.toFixed(2)}
                        </td>
                      )}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
