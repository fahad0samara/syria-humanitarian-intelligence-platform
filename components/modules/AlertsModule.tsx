'use client';

import { useMemo, useState } from 'react';
import { Check, CheckCheck, RotateCcw, Clock, Users, MapPin } from 'lucide-react';
import type { AlertItem, GovernorateId, Locale } from '@/lib/types';
import { GOVERNORATE_BY_ID, formatCompactNumber } from '@/lib/data';
import { getSectorLabel, SEVERITY_META, UI_COPY } from '@/lib/i18n';

interface AlertsModuleProps {
  locale: Locale;
  alerts: AlertItem[];
  acknowledgedIds: Set<string>;
  onToggleAck: (id: string) => void;
  onAckAllVisible: (ids: string[]) => void;
  onSelectGovernorate: (id: GovernorateId) => void;
}

export function AlertsModule({
  locale,
  alerts,
  acknowledgedIds,
  onToggleAck,
  onAckAllVisible,
  onSelectGovernorate,
}: AlertsModuleProps) {
  const t = UI_COPY[locale];
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'ack'>('all');

  const visibleAlerts = useMemo(() => {
    return alerts
      .filter((a) => {
        const isAck = acknowledgedIds.has(a.id);
        if (statusFilter === 'active') return !isAck;
        if (statusFilter === 'ack') return isAck;
        return true;
      })
      .sort((a, b) => {
        const ackDiff = Number(acknowledgedIds.has(a.id)) - Number(acknowledgedIds.has(b.id));
        if (ackDiff !== 0) return ackDiff;
        return b.severity - a.severity || b.timestamp.localeCompare(a.timestamp);
      });
  }, [alerts, acknowledgedIds, statusFilter]);

  const activeCount = alerts.filter((a) => !acknowledgedIds.has(a.id)).length;
  const ackCount = alerts.filter((a) => acknowledgedIds.has(a.id)).length;
  const criticalCount = alerts.filter(
    (a) => !acknowledgedIds.has(a.id) && a.severity >= 4
  ).length;
  const visibleActiveIds = visibleAlerts
    .filter((a) => !acknowledgedIds.has(a.id))
    .map((a) => a.id);

  return (
    <div className="space-y-4">
      <div className="sticky top-[78px] z-20 -mx-3 sm:-mx-4 px-3 sm:px-4 py-2 bg-[#070C14]/88 backdrop-blur-md border-b border-white/[0.06] flex flex-wrap items-center justify-between gap-2.5">
        <div className="min-w-0">
          <h1 className="hud-section-title">{t.alerts.title}</h1>
          <p className="text-xs text-slate-400 mt-0.5 truncate max-w-xl">{t.alerts.subtitle}</p>
        </div>

        {visibleActiveIds.length > 0 && (
          <button
            type="button"
            onClick={() => onAckAllVisible(visibleActiveIds)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium bg-cyan-400/12 hover:bg-cyan-400/20 text-cyan-200 border border-cyan-400/35 transition-colors whitespace-nowrap shrink-0"
          >
            <CheckCheck className="w-3.5 h-3.5" aria-hidden="true" />
            {t.alerts.ackAll} ({visibleActiveIds.length})
          </button>
        )}
      </div>

      {/* Summary Strip */}
      <div className="grid grid-cols-3 gap-4">
        <div className="hud-panel rounded-xl px-4 py-3.5">
          <div className="text-xs text-slate-400">{t.alerts.activeSummary}</div>
          <div className="text-2xl font-mono font-semibold tabular-nums text-amber-300 mt-1">
            {activeCount}
          </div>
        </div>
        <div className="hud-panel rounded-xl px-4 py-3.5">
          <div className="text-xs text-slate-400">{t.alerts.criticalSummary}</div>
          <div className="text-2xl font-mono font-semibold tabular-nums text-red-300 mt-1">
            {criticalCount}
          </div>
        </div>
        <div className="hud-panel rounded-xl px-4 py-3.5">
          <div className="text-xs text-slate-400">{t.alerts.ackSummary}</div>
          <div className="text-2xl font-mono font-semibold tabular-nums text-emerald-300 mt-1">
            {ackCount}
          </div>
        </div>
      </div>

      {/* Status Filter Tabs */}
      <div className="inline-flex items-center gap-1 p-1 rounded-lg bg-[#0A111D] border border-cyan-400/18">
        {(
          [
            { id: 'all', label: t.alerts.filterAll, count: alerts.length },
            { id: 'active', label: t.alerts.filterActive, count: activeCount },
            { id: 'ack', label: t.alerts.filterAck, count: ackCount },
          ] as const
        ).map((tab) => {
          const active = statusFilter === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setStatusFilter(tab.id)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                active
                  ? 'bg-cyan-400/18 text-cyan-200 border border-cyan-400/35'
                  : 'text-slate-400 hover:text-slate-200 border border-transparent'
              }`}
            >
              <span>{tab.label}</span>
              <span className="font-mono text-[11px] tabular-nums opacity-75">
                {tab.count}
              </span>
            </button>
          );
        })}
      </div>

      {/* Alert Feed */}
      <div className="space-y-3">
        {visibleAlerts.length === 0 ? (
          <div className="hud-panel rounded-xl py-14 text-center text-sm text-slate-400">
            {t.alerts.empty}
          </div>
        ) : (
          visibleAlerts.map((alert) => {
            const isAck = acknowledgedIds.has(alert.id);
            const meta = SEVERITY_META[alert.severity];
            const gov = GOVERNORATE_BY_ID[alert.governorate];

            return (
              <article
                key={alert.id}
                className={`hud-panel rounded-xl p-4 md:p-5 flex flex-col sm:flex-row sm:items-start justify-between gap-4 transition-opacity ${
                  isAck ? 'opacity-65' : ''
                }`}
              >
                <div className="min-w-0 flex-1 space-y-2">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span
                      className={`px-2 py-0.5 rounded border font-mono text-[11px] font-semibold tabular-nums ${meta.bgClass} ${meta.borderClass} ${meta.textClass}`}
                    >
                      {locale === 'ar' ? meta.shortAr : meta.shortEn}
                    </span>
                    <span className="font-mono text-[11px] text-slate-400">
                      {alert.id}
                    </span>
                    <span aria-hidden="true" className="text-slate-600">
                      ·
                    </span>
                    <button
                      type="button"
                      onClick={() => onSelectGovernorate(alert.governorate)}
                      className="inline-flex items-center gap-1 text-cyan-300 hover:text-cyan-200 font-medium transition-colors"
                    >
                      <MapPin className="w-3 h-3" aria-hidden="true" />
                      {gov.name[locale]}
                    </button>
                    <span aria-hidden="true" className="text-slate-600">
                      ·
                    </span>
                    <span className="text-slate-300">
                      {getSectorLabel(alert.sector, locale)}
                    </span>
                  </div>

                  <h2 className="text-sm md:text-[15px] font-semibold text-slate-50 leading-snug">
                    {alert.title[locale]}
                  </h2>
                  <p className="text-xs text-slate-400 leading-relaxed max-w-3xl">
                    {alert.summary[locale]}
                  </p>

                  <div className="flex flex-wrap items-center gap-4 pt-1 text-[11px] text-slate-400 font-mono tabular-nums">
                    <span className="inline-flex items-center gap-1">
                      <Clock className="w-3 h-3" aria-hidden="true" />
                      {alert.relativeTime[locale]}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Users className="w-3 h-3" aria-hidden="true" />
                      {t.alerts.affected}: {formatCompactNumber(alert.affectedEstimate)}
                    </span>
                    <span>{alert.source}</span>
                  </div>
                </div>

                <div className="flex sm:flex-col items-center sm:items-end gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => onToggleAck(alert.id)}
                    className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium border transition-colors whitespace-nowrap shrink-0 ${
                      isAck
                        ? 'bg-emerald-500/12 border-emerald-400/35 text-emerald-300 hover:bg-white/10'
                        : 'bg-cyan-400 text-[#041019] border-cyan-300 hover:bg-cyan-300'
                    }`}
                  >
                    {isAck ? (
                      <>
                        <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                        {t.alerts.restore}
                      </>
                    ) : (
                      <>
                        <Check className="w-3.5 h-3.5" aria-hidden="true" />
                        {t.alerts.acknowledge}
                      </>
                    )}
                  </button>
                  {isAck && (
                    <span className="text-[11px] text-emerald-300 font-mono">
                      {t.alerts.acknowledged}
                    </span>
                  )}
                </div>
              </article>
            );
          })
        )}
      </div>
    </div>
  );
}
