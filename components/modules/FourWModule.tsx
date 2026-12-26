'use client';

import { useMemo, useState } from 'react';
import { Search, ArrowUpDown, ArrowUp, ArrowDown } from 'lucide-react';
import type {
  FilterState,
  FourWEntry,
  GovernorateId,
  Locale,
  SectorId,
} from '@/lib/types';
import { GOVERNORATE_BY_ID, formatCompactNumber } from '@/lib/data';
import { getSectorLabel, SEVERITY_META, UI_COPY } from '@/lib/i18n';

interface FourWModuleProps {
  locale: Locale;
  entries: FourWEntry[];
  filters: FilterState;
  onSelectGovernorate: (id: GovernorateId | 'all') => void;
  onSelectSector: (sector: SectorId | 'all') => void;
}

type SortKey = 'org' | 'sector' | 'governorate' | 'period' | 'beneficiaries' | 'status';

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

const STATUS_STYLE: Record<FourWEntry['status'], string> = {
  active: 'bg-emerald-500/15 border-emerald-400/35 text-emerald-300',
  planned: 'bg-cyan-500/15 border-cyan-400/35 text-cyan-300',
  completed: 'bg-slate-500/20 border-slate-500/40 text-slate-300',
  delayed: 'bg-amber-500/15 border-amber-400/35 text-amber-300',
};

export function FourWModule({
  locale,
  entries,
  filters,
  onSelectGovernorate,
  onSelectSector,
}: FourWModuleProps) {
  const t = UI_COPY[locale];
  const [localQuery, setLocalQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | FourWEntry['status']>('all');
  const [sortKey, setSortKey] = useState<SortKey>('beneficiaries');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');

  const handleSort = (key: SortKey) => {
    if (sortKey === key) {
      setSortDir((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortKey(key);
      setSortDir(key === 'beneficiaries' ? 'desc' : 'asc');
    }
  };

  const filteredRows = useMemo(() => {
    const q = localQuery.trim().toLowerCase();
    const list = entries.filter((e) => {
      if (statusFilter !== 'all' && e.status !== statusFilter) return false;
      if (q) {
        const hay = `${e.org} ${e.orgAr} ${e.activity.en} ${e.activity.ar} ${e.id} ${e.fundingSource}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    list.sort((a, b) => {
      let diff = 0;
      if (sortKey === 'beneficiaries') {
        diff = a.beneficiaries - b.beneficiaries;
      } else if (sortKey === 'org') {
        const na = locale === 'ar' ? a.orgAr : a.org;
        const nb = locale === 'ar' ? b.orgAr : b.org;
        diff = na.localeCompare(nb, locale);
      } else if (sortKey === 'sector') {
        diff = getSectorLabel(a.sector, locale).localeCompare(getSectorLabel(b.sector, locale), locale);
      } else if (sortKey === 'governorate') {
        diff = GOVERNORATE_BY_ID[a.governorate].name[locale].localeCompare(
          GOVERNORATE_BY_ID[b.governorate].name[locale],
          locale
        );
      } else if (sortKey === 'period') {
        diff = a.period.localeCompare(b.period);
      } else {
        diff = a.status.localeCompare(b.status);
      }
      return sortDir === 'asc' ? diff : -diff;
    });

    return list;
  }, [entries, localQuery, statusFilter, sortKey, sortDir, locale]);

  const metrics = useMemo(() => {
    const totalBen = filteredRows.reduce((s, r) => s + r.beneficiaries, 0);
    const uniqueOrgs = new Set(filteredRows.map((r) => r.org)).size;
    const delayed = filteredRows.filter((r) => r.status === 'delayed').length;
    return { total: filteredRows.length, totalBen, uniqueOrgs, delayed };
  }, [filteredRows]);

  const statuses: Array<'all' | FourWEntry['status']> = [
    'all',
    'active',
    'planned',
    'completed',
    'delayed',
  ];

  return (
    <div className="space-y-4">
      <div className="sticky top-[78px] z-20 -mx-3 sm:-mx-4 px-3 sm:px-4 py-2 bg-[#070C14]/88 backdrop-blur-md border-b border-white/[0.06]">
        <h1 className="hud-section-title">{t.fourw.title}</h1>
        <p className="text-xs text-slate-400 mt-0.5 truncate max-w-xl">{t.fourw.subtitle}</p>
      </div>

      {/* Summary Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="hud-panel rounded-xl px-4 py-3.5">
          <div className="text-xs text-slate-400">{t.fourw.totalInterventions}</div>
          <div className="text-2xl font-mono font-semibold tabular-nums text-slate-50 mt-1">
            {metrics.total}
          </div>
        </div>
        <div className="hud-panel rounded-xl px-4 py-3.5">
          <div className="text-xs text-slate-400">{t.fourw.totalBeneficiaries}</div>
          <div className="text-2xl font-mono font-semibold tabular-nums text-cyan-300 mt-1">
            {formatCompactNumber(metrics.totalBen)}
          </div>
        </div>
        <div className="hud-panel rounded-xl px-4 py-3.5">
          <div className="text-xs text-slate-400">{t.fourw.uniqueOrgs}</div>
          <div className="text-2xl font-mono font-semibold tabular-nums text-emerald-300 mt-1">
            {metrics.uniqueOrgs}
          </div>
        </div>
        <div className="hud-panel rounded-xl px-4 py-3.5">
          <div className="text-xs text-slate-400">{t.fourw.delayedCount}</div>
          <div className="text-2xl font-mono font-semibold tabular-nums text-amber-300 mt-1">
            {metrics.delayed}
          </div>
        </div>
      </div>

      {/* Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="relative flex-1 min-w-[220px] max-w-sm">
          <Search
            className="w-3.5 h-3.5 text-slate-400 absolute start-3 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            type="text"
            value={localQuery}
            onChange={(e) => setLocalQuery(e.target.value)}
            placeholder={t.fourw.searchLocal}
            className="w-full ps-9 pe-3 py-2 text-xs rounded-lg bg-[#0A111D] border border-cyan-400/18 text-slate-100 placeholder:text-slate-500 focus:border-cyan-400/50 focus:outline-none"
          />
        </div>

        <div className="flex flex-wrap items-center gap-1 p-1 rounded-lg bg-[#0A111D] border border-cyan-400/18">
          {statuses.map((st) => {
            const active = statusFilter === st;
            return (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-cyan-400/18 text-cyan-200 border border-cyan-400/35'
                    : 'text-slate-400 hover:text-slate-200 border border-transparent'
                }`}
              >
                {st === 'all' ? t.fourw.statusAll : t.fourw.statusLabels[st]}
              </button>
            );
          })}
        </div>
      </div>

      {/* Matrix Table */}
      <section className="hud-panel rounded-xl overflow-hidden">
        {filteredRows.length === 0 ? (
          <div className="py-14 text-center text-sm text-slate-400">
            {t.fourw.empty}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs border-collapse min-w-[820px]">
              <thead>
                <tr className="border-b border-cyan-400/15 bg-[#080E18]/90 text-slate-300">
                  <th className="py-3 px-4 text-start font-medium">
                    <button
                      type="button"
                      onClick={() => handleSort('org')}
                      className="inline-flex items-center gap-1.5 hover:text-cyan-300"
                    >
                      {t.fourw.colOrg}
                      <SortIcon col="org" activeKey={sortKey} dir={sortDir} />
                    </button>
                  </th>
                  <th className="py-3 px-3 text-start font-medium">
                    <button
                      type="button"
                      onClick={() => handleSort('sector')}
                      className="inline-flex items-center gap-1.5 hover:text-cyan-300"
                    >
                      {t.fourw.colActivity}
                      <SortIcon col="sector" activeKey={sortKey} dir={sortDir} />
                    </button>
                  </th>
                  <th className="py-3 px-3 text-start font-medium">
                    <button
                      type="button"
                      onClick={() => handleSort('governorate')}
                      className="inline-flex items-center gap-1.5 hover:text-cyan-300"
                    >
                      {t.fourw.colWhere}
                      <SortIcon col="governorate" activeKey={sortKey} dir={sortDir} />
                    </button>
                  </th>
                  <th className="py-3 px-3 text-start font-medium">
                    <button
                      type="button"
                      onClick={() => handleSort('period')}
                      className="inline-flex items-center gap-1.5 hover:text-cyan-300"
                    >
                      {t.fourw.colWhen}
                      <SortIcon col="period" activeKey={sortKey} dir={sortDir} />
                    </button>
                  </th>
                  <th className="py-3 px-3 text-end font-medium">
                    <button
                      type="button"
                      onClick={() => handleSort('beneficiaries')}
                      className="inline-flex items-center gap-1.5 hover:text-cyan-300"
                    >
                      {t.fourw.colBen}
                      <SortIcon col="beneficiaries" activeKey={sortKey} dir={sortDir} />
                    </button>
                  </th>
                  <th className="py-3 px-4 text-center font-medium">
                    <button
                      type="button"
                      onClick={() => handleSort('status')}
                      className="inline-flex items-center gap-1.5 hover:text-cyan-300"
                    >
                      {t.fourw.colStatus}
                      <SortIcon col="status" activeKey={sortKey} dir={sortDir} />
                    </button>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70">
                {filteredRows.map((row) => {
                  const gov = GOVERNORATE_BY_ID[row.governorate];
                  const sevMeta = SEVERITY_META[row.severity];
                  return (
                    <tr
                      key={row.id}
                      className="hover:bg-cyan-400/[0.04] transition-colors"
                    >
                      <td className="py-3 px-4 align-top">
                        <div className="font-medium text-slate-100">
                          {locale === 'ar' ? row.orgAr : row.org}
                        </div>
                        <div className="text-[11px] text-slate-400 mt-0.5 font-mono">
                          {row.id} · {row.orgType}
                        </div>
                      </td>
                      <td className="py-3 px-3 align-top">
                        <button
                          type="button"
                          onClick={() =>
                            onSelectSector(filters.sector === row.sector ? 'all' : row.sector)
                          }
                          className="text-start hover:text-cyan-300 transition-colors"
                        >
                          <div className="font-medium text-slate-200">
                            {row.activity[locale]}
                          </div>
                          <div className="text-[11px] text-slate-400 mt-0.5">
                            {getSectorLabel(row.sector, locale)}{' '}
                            <span aria-hidden="true">·</span>{' '}
                            <span className={sevMeta.textClass}>L{row.severity}</span>
                          </div>
                        </button>
                      </td>
                      <td className="py-3 px-3 align-top whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() =>
                            onSelectGovernorate(
                              filters.governorate === row.governorate ? 'all' : row.governorate
                            )
                          }
                          className="text-slate-200 hover:text-cyan-300 transition-colors font-medium"
                        >
                          {gov.name[locale]}
                        </button>
                        <div className="text-[10px] font-mono text-slate-500 mt-0.5">
                          {gov.pcode}
                        </div>
                      </td>
                      <td className="py-3 px-3 align-top font-mono tabular-nums text-slate-300 whitespace-nowrap">
                        {row.period}
                      </td>
                      <td className="py-3 px-3 align-top text-end font-mono tabular-nums font-medium text-cyan-200 whitespace-nowrap">
                        {row.beneficiaries.toLocaleString('en-US')}
                      </td>
                      <td className="py-3 px-4 align-top text-center whitespace-nowrap">
                        <span
                          className={`inline-flex px-2.5 py-0.5 rounded-md border text-[11px] font-medium ${STATUS_STYLE[row.status]}`}
                        >
                          {t.fourw.statusLabels[row.status]}
                        </span>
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
  );
}
