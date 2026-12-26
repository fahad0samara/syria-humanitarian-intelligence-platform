'use client';

import { useState } from 'react';
import { FileText, Download, Eye, X, Calendar, Layers } from 'lucide-react';
import type {
  AlertItem,
  FilterState,
  FourWEntry,
  GovernorateRecord,
  Locale,
  ReportDefinition,
} from '@/lib/types';
import {
  GOVERNORATE_BY_ID,
  PIPELINE_NODES,
  REPORT_DEFINITIONS,
  formatCompactNumber,
  formatCurrencyCompact,
} from '@/lib/data';
import { downloadCSV, downloadJSON, downloadText } from '@/lib/export';
import { getSectorLabel, SEVERITY_META, UI_COPY } from '@/lib/i18n';

interface ReportsModuleProps {
  locale: Locale;
  governorates: GovernorateRecord[];
  fourWEntries: FourWEntry[];
  alerts: AlertItem[];
  acknowledgedIds: Set<string>;
  filters: FilterState;
  onReportGenerated: (title: string, format: string) => void;
}

export function ReportsModule({
  locale,
  governorates,
  fourWEntries,
  alerts,
  acknowledgedIds,
  filters,
  onReportGenerated,
}: ReportsModuleProps) {
  const t = UI_COPY[locale];
  const [previewReport, setPreviewReport] = useState<{
    def: ReportDefinition;
    text: string;
  } | null>(null);

  const buildReportRows = (def: ReportDefinition): Record<string, unknown>[] => {
    if (def.category === 'situation') {
      return governorates.map((g) => ({
        pcode: g.pcode,
        governorate_en: g.name.en,
        governorate_ar: g.name.ar,
        population: g.population,
        pin: g.pin,
        targeted: g.targeted,
        reached: g.reached,
        displacement: g.displacement,
        coverage_pct: g.coveragePct,
        funding_gap_usd: Math.max(0, g.fundingRequiredUsd - g.fundingReceivedUsd),
        jiaf_severity: g.overallSeverity,
        jiaf_score: g.severityScore,
      }));
    }
    if (def.category === 'severity') {
      return governorates.map((g) => ({
        pcode: g.pcode,
        governorate: g.name[locale],
        overall: g.overallSeverity,
        score: g.severityScore,
        wash: g.sectorSeverity.wash,
        health: g.sectorSeverity.health,
        food_security: g.sectorSeverity.food_security,
        shelter: g.sectorSeverity.shelter,
        education: g.sectorSeverity.education,
        protection: g.sectorSeverity.protection,
        nutrition: g.sectorSeverity.nutrition,
      }));
    }
    if (def.category === 'operations') {
      return fourWEntries.map((r) => ({
        id: r.id,
        organization: locale === 'ar' ? r.orgAr : r.org,
        org_type: r.orgType,
        sector: getSectorLabel(r.sector, locale),
        governorate: GOVERNORATE_BY_ID[r.governorate].name[locale],
        activity: r.activity[locale],
        period: r.period,
        beneficiaries: r.beneficiaries,
        status: r.status,
      }));
    }
    if (def.category === 'displacement') {
      return governorates.map((g) => ({
        pcode: g.pcode,
        governorate: g.name[locale],
        displacement_idps: g.displacement,
        pct_of_population: ((g.displacement / g.population) * 100).toFixed(1),
        reached: g.reached,
        coverage_pct: g.coveragePct,
        access_constraint: g.accessConstraint,
        active_partners: g.activePartners,
      }));
    }
    if (def.category === 'alerts') {
      return alerts.map((a) => ({
        id: a.id,
        severity: a.severity,
        governorate: GOVERNORATE_BY_ID[a.governorate].name[locale],
        sector: getSectorLabel(a.sector, locale),
        title: a.title[locale],
        affected_estimate: a.affectedEstimate,
        status: acknowledgedIds.has(a.id) ? 'acknowledged' : 'active',
        timestamp: a.timestamp,
      }));
    }
    return PIPELINE_NODES.map((n) => ({
      node_id: n.id,
      stage: n.stage,
      label: n.label[locale],
      status: n.status,
      latency_ms: n.latencyMs,
      records_processed: n.recordsProcessed,
      records_rejected: n.recordsRejected,
      uptime_pct: n.uptimePct,
      last_run: n.lastRun,
    }));
  };

  const buildReportText = (def: ReportDefinition): string => {
    const totalPin = governorates.reduce((s, g) => s + g.pin, 0);
    const totalReached = governorates.reduce((s, g) => s + g.reached, 0);
    const totalDisp = governorates.reduce((s, g) => s + g.displacement, 0);
    const totalGap = governorates.reduce(
      (s, g) => s + Math.max(0, g.fundingRequiredUsd - g.fundingReceivedUsd),
      0
    );
    const rows = buildReportRows(def);
    const scopeLine = [
      `Governorate: ${filters.governorate === 'all' ? 'All (14)' : GOVERNORATE_BY_ID[filters.governorate].name.en}`,
      `Sector: ${filters.sector === 'all' ? 'All (7)' : getSectorLabel(filters.sector, 'en')}`,
      `Severity: ${filters.severity === 'all' ? 'All (1-5)' : `L${filters.severity}`}`,
      `Date Range: ${filters.dateRange}`,
    ].join(' | ');

    const lines = [
      `${def.code} — ${def.title[locale]}`,
      `Generated: ${new Date().toISOString()}`,
      `Scope: ${scopeLine}`,
      `Records included: ${rows.length}`,
      '',
      `Snapshot Totals (Filtered Governorates: ${governorates.length}):`,
      `  People in Need (PIN): ${formatCompactNumber(totalPin)}`,
      `  People Reached: ${formatCompactNumber(totalReached)}`,
      `  Displaced (IDPs): ${formatCompactNumber(totalDisp)}`,
      `  Funding Gap: ${formatCurrencyCompact(totalGap)}`,
      '',
      'Sample Rows:',
      ...rows.slice(0, 8).map((row, idx) => {
        const summary = Object.entries(row)
          .slice(0, 6)
          .map(([k, v]) => `${k}=${v}`)
          .join(' | ');
        return `  ${idx + 1}. ${summary}`;
      }),
    ];
    if (rows.length > 8) {
      lines.push(`  ... (${rows.length - 8} additional rows available in CSV/JSON export)`);
    }
    return lines.join('\n');
  };

  const handleDownload = (def: ReportDefinition, fmt: 'csv' | 'json' | 'txt') => {
    const slug = `${def.id}_${filters.dateRange}`;
    if (fmt === 'csv') {
      downloadCSV(buildReportRows(def), `${slug}.csv`);
    } else if (fmt === 'json') {
      downloadJSON(
        {
          report: def.code,
          title: def.title[locale],
          filters,
          rows: buildReportRows(def),
        },
        `${slug}.json`
      );
    } else {
      downloadText(buildReportText(def), `${slug}.txt`);
    }
    onReportGenerated(def.title[locale], fmt.toUpperCase());
  };

  const scopeSummary = `${
    filters.governorate === 'all'
      ? t.allGovernorates
      : GOVERNORATE_BY_ID[filters.governorate].name[locale]
  } · ${
    filters.sector === 'all' ? t.allSectors : getSectorLabel(filters.sector, locale)
  } · ${
    filters.severity === 'all'
      ? t.allSeverities
      : locale === 'ar'
      ? SEVERITY_META[filters.severity].shortAr
      : SEVERITY_META[filters.severity].shortEn
  }`;

  return (
    <div className="space-y-4">
      <div className="sticky top-[78px] z-20 -mx-3 sm:-mx-4 px-3 sm:px-4 py-2 bg-[#070C14]/88 backdrop-blur-md border-b border-white/[0.06] flex flex-wrap items-center justify-between gap-2.5">
        <div className="min-w-0">
          <h1 className="hud-section-title">{t.reports.title}</h1>
          <p className="text-xs text-slate-400 mt-0.5 truncate max-w-xl">{t.reports.subtitle}</p>
        </div>

        <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-[#0A111D] border border-cyan-400/18 text-xs text-slate-300">
          <Layers className="w-3.5 h-3.5 text-cyan-400 shrink-0" aria-hidden="true" />
          <span className="text-slate-400">{t.reports.filterScope}:</span>
          <span className="font-medium text-cyan-200 truncate max-w-[320px]">
            {scopeSummary}
          </span>
        </div>
      </div>

      {/* Report Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {REPORT_DEFINITIONS.map((def) => {
          const rowCount = buildReportRows(def).length;
          return (
            <article
              key={def.id}
              className="hud-panel hud-card-lift p-4 flex flex-col justify-between gap-4"
            >
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-mono text-cyan-300">{def.code}</span>
                  <span className="text-slate-400 font-mono tabular-nums">
                    {rowCount} {t.common.rows}
                  </span>
                </div>

                <div className="flex items-start gap-2.5">
                  <FileText className="w-4 h-4 text-slate-300 mt-0.5 shrink-0" aria-hidden="true" />
                  <h2 className="text-sm font-semibold text-slate-50 leading-snug">
                    {def.title[locale]}
                  </h2>
                </div>

                <p className="text-xs text-slate-400 leading-relaxed">
                  {def.description[locale]}
                </p>

                <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-400 pt-1">
                  <span className="inline-flex items-center gap-1">
                    <Calendar className="w-3 h-3" aria-hidden="true" />
                    {def.cadence[locale]}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono tabular-nums">{def.lastGenerated}</span>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-cyan-400/12">
                <button
                  type="button"
                  onClick={() =>
                    setPreviewReport({ def, text: buildReportText(def) })
                  }
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium text-slate-200 bg-white/5 hover:bg-white/10 border border-slate-700/80 transition-colors"
                >
                  <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                  {t.reports.preview}
                </button>
                <div className="ms-auto flex items-center gap-1.5">
                  {def.formats.map((fmt) => (
                    <button
                      key={fmt}
                      type="button"
                      onClick={() => handleDownload(def, fmt)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md text-[11px] font-mono font-medium bg-cyan-400/12 hover:bg-cyan-400/22 text-cyan-200 border border-cyan-400/30 transition-colors uppercase"
                    >
                      <Download className="w-3 h-3" aria-hidden="true" />
                      {fmt}
                    </button>
                  ))}
                </div>
              </div>
            </article>
          );
        })}
      </div>

      {/* Preview Modal */}
      {previewReport && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label={previewReport.def.title[locale]}
        >
          <div
            className="absolute inset-0 bg-[#04070C]/80 backdrop-blur-sm"
            onClick={() => setPreviewReport(null)}
          />
          <div className="relative w-full max-w-2xl hud-panel rounded-xl border border-cyan-400/30 overflow-hidden shadow-2xl">
            <div className="flex items-center justify-between gap-3 px-5 py-3.5 border-b border-cyan-400/15">
              <div>
                <div className="text-[11px] font-mono text-cyan-300">
                  {previewReport.def.code}
                </div>
                <h3 className="text-sm font-semibold text-slate-50">
                  {previewReport.def.title[locale]}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setPreviewReport(null)}
                className="p-1.5 rounded-md text-slate-400 hover:text-white hover:bg-white/10 transition-colors"
                aria-label={t.reports.closePreview}
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <pre
              className="p-5 text-xs font-mono text-slate-200 bg-[#05090F] overflow-auto max-h-[60vh] leading-relaxed whitespace-pre-wrap"
              dir="ltr"
            >
              {previewReport.text}
            </pre>
            <div className="flex items-center justify-end gap-2 px-5 py-3 border-t border-cyan-400/15 bg-[#070C14]">
              <button
                type="button"
                onClick={() => handleDownload(previewReport.def, 'csv')}
                className="px-3 py-1.5 rounded-md text-xs font-mono bg-cyan-400/12 hover:bg-cyan-400/22 text-cyan-200 border border-cyan-400/30"
              >
                CSV
              </button>
              <button
                type="button"
                onClick={() => handleDownload(previewReport.def, 'json')}
                className="px-3 py-1.5 rounded-md text-xs font-mono bg-cyan-400/12 hover:bg-cyan-400/22 text-cyan-200 border border-cyan-400/30"
              >
                JSON
              </button>
              <button
                type="button"
                onClick={() => handleDownload(previewReport.def, 'txt')}
                className="px-3 py-1.5 rounded-md text-xs font-mono bg-cyan-400 text-[#041019] font-semibold hover:bg-cyan-300"
              >
                TXT
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
