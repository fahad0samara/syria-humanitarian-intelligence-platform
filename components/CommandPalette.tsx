'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Search,
  LayoutDashboard,
  Map as MapIcon,
  Grid3X3,
  Table2,
  GitBranch,
  Bell,
  FileText,
  Languages,
  Download,
  RotateCcw,
  MapPin,
  CornerDownLeft,
} from 'lucide-react';
import type { GovernorateId, Locale, ModuleId } from '@/lib/types';
import { GOVERNORATES } from '@/lib/data';
import { UI_COPY, SEVERITY_META } from '@/lib/i18n';

interface CommandPaletteProps {
  open: boolean;
  onClose: () => void;
  locale: Locale;
  onNavigate: (mod: ModuleId) => void;
  onSelectGovernorate: (govId: GovernorateId) => void;
  onToggleLanguage: () => void;
  onExportCsv: () => void;
  onExportJson: () => void;
  onClearFilters: () => void;
}

interface PaletteItem {
  id: string;
  group: 'modules' | 'govs' | 'actions';
  label: string;
  meta?: string;
  keywords: string;
  icon: React.ComponentType<{ className?: string }>;
  onSelect: () => void;
}

export function CommandPalette({
  open,
  onClose,
  locale,
  onNavigate,
  onSelectGovernorate,
  onToggleLanguage,
  onExportCsv,
  onExportJson,
  onClearFilters,
}: CommandPaletteProps) {
  const t = UI_COPY[locale];
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) return;
    const raf = requestAnimationFrame(() => {
      setQuery('');
      setActiveIndex(0);
      inputRef.current?.focus();
    });
    return () => cancelAnimationFrame(raf);
  }, [open]);

  const items = useMemo<PaletteItem[]>(() => {
    const moduleItems: PaletteItem[] = [
      { id: 'mod-overview', group: 'modules', label: t.modules.overview, meta: '01', keywords: 'overview home kpi dashboard نظرة عامة', icon: LayoutDashboard, onSelect: () => onNavigate('overview') },
      { id: 'mod-map', group: 'modules', label: t.modules.map, meta: '02', keywords: 'map observatory syria choropleth خريطة مرصد', icon: MapIcon, onSelect: () => onNavigate('map') },
      { id: 'mod-severity', group: 'modules', label: t.modules.severity, meta: '03', keywords: 'severity jiaf heatmap matrix شدة حرارية', icon: Grid3X3, onSelect: () => onNavigate('severity') },
      { id: 'mod-fourw', group: 'modules', label: t.modules.fourw, meta: '04', keywords: '4w partners matrix organizations مصفوفة شركاء', icon: Table2, onSelect: () => onNavigate('fourw') },
      { id: 'mod-pipeline', group: 'modules', label: t.modules.pipeline, meta: '05', keywords: 'pipeline dag ingest validate geocode تدفق بيانات', icon: GitBranch, onSelect: () => onNavigate('pipeline') },
      { id: 'mod-alerts', group: 'modules', label: t.modules.alerts, meta: '06', keywords: 'alerts early warning incidents تنبيهات', icon: Bell, onSelect: () => onNavigate('alerts') },
      { id: 'mod-reports', group: 'modules', label: t.modules.reports, meta: '07', keywords: 'reports export pdf csv json تقارير تصدير', icon: FileText, onSelect: () => onNavigate('reports') },
    ];

    const govItems: PaletteItem[] = GOVERNORATES.map((g) => ({
      id: `gov-${g.id}`,
      group: 'govs',
      label: g.name[locale],
      meta: `${g.pcode} · ${locale === 'ar' ? SEVERITY_META[g.overallSeverity].shortAr : SEVERITY_META[g.overallSeverity].shortEn}`,
      keywords: `${g.name.en} ${g.name.ar} ${g.pcode} ${g.region.en} ${g.region.ar}`,
      icon: MapPin,
      onSelect: () => {
        onSelectGovernorate(g.id);
        onNavigate('map');
      },
    }));

    const actionItems: PaletteItem[] = [
      { id: 'act-lang', group: 'actions', label: t.palette.toggleLang, meta: locale === 'en' ? 'AR · RTL' : 'EN · LTR', keywords: 'language arabic english rtl ltr لغة عربي', icon: Languages, onSelect: onToggleLanguage },
      { id: 'act-csv', group: 'actions', label: t.palette.exportCsv, meta: 'CSV', keywords: 'export download csv تصدير', icon: Download, onSelect: onExportCsv },
      { id: 'act-json', group: 'actions', label: t.palette.exportJson, meta: 'JSON', keywords: 'export download json تصدير', icon: Download, onSelect: onExportJson },
      { id: 'act-reset', group: 'actions', label: t.palette.resetFilters, meta: 'Reset', keywords: 'clear reset filters مسح مرشحات', icon: RotateCcw, onSelect: onClearFilters },
    ];

    return [...moduleItems, ...govItems, ...actionItems];
  }, [locale, t, onNavigate, onSelectGovernorate, onToggleLanguage, onExportCsv, onExportJson, onClearFilters]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return items;
    return items.filter(
      (item) =>
        item.label.toLowerCase().includes(q) ||
        item.keywords.toLowerCase().includes(q) ||
        (item.meta && item.meta.toLowerCase().includes(q))
    );
  }, [items, query]);

  const safeActiveIndex =
    filtered.length === 0 ? 0 : Math.min(activeIndex, filtered.length - 1);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIndex((prev) => (filtered.length ? (prev + 1) % filtered.length : 0));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex((prev) => (filtered.length ? (prev - 1 + filtered.length) % filtered.length : 0));
    } else if (e.key === 'Enter' && filtered[safeActiveIndex]) {
      e.preventDefault();
      filtered[safeActiveIndex].onSelect();
      onClose();
    } else if (e.key === 'Escape') {
      e.preventDefault();
      onClose();
    }
  };

  const groups: Array<{ key: 'modules' | 'govs' | 'actions'; title: string }> = [
    { key: 'modules', title: t.palette.groupModules },
    { key: 'actions', title: t.palette.groupActions },
    { key: 'govs', title: t.palette.groupGovs },
  ];

  return (
    <AnimatePresence>
      {open && (
        <div
          className="fixed inset-0 z-50 flex items-start justify-center pt-[12vh] px-4"
          role="dialog"
          aria-modal="true"
          aria-label={t.palette.placeholder}
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.15 }}
            onClick={onClose}
            className="absolute inset-0 bg-[#04070C]/75 backdrop-blur-sm"
          />
          <motion.div
            initial={{ opacity: 0, scale: 0.97, y: -8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.97, y: -6 }}
            transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
            onKeyDown={handleKeyDown}
            className="relative w-full max-w-xl hud-panel rounded-xl overflow-hidden shadow-2xl shadow-black/70 border border-cyan-400/30"
          >
            <div className="flex items-center gap-3 px-4 py-3.5 border-b border-cyan-400/15">
              <Search className="w-4 h-4 text-cyan-400 shrink-0" aria-hidden="true" />
              <input
                ref={inputRef}
                type="text"
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setActiveIndex(0);
                }}
                placeholder={t.palette.placeholder}
                className="flex-1 bg-transparent text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none"
              />
              <button
                type="button"
                onClick={onClose}
                className="text-xs font-mono text-slate-400 hover:text-slate-200 px-1.5 py-0.5 border border-slate-700/80 rounded"
              >
                Esc
              </button>
            </div>

            <div className="max-h-[55vh] overflow-y-auto p-2">
              {filtered.length === 0 ? (
                <div className="py-10 text-center text-sm text-slate-400">
                  {t.palette.noResults}
                </div>
              ) : (
                groups.map((grp) => {
                  const groupItems = filtered.filter((i) => i.group === grp.key);
                  if (groupItems.length === 0) return null;
                  return (
                    <div key={grp.key} className="mb-2 last:mb-0">
                      <div className="px-3 py-1.5 text-[11px] font-medium text-slate-400 tracking-wide">
                        {grp.title}
                      </div>
                      {groupItems.map((item) => {
                        const globalIdx = filtered.indexOf(item);
                        const isActive = globalIdx === safeActiveIndex;
                        const Icon = item.icon;
                        return (
                          <button
                            key={item.id}
                            type="button"
                            onMouseEnter={() => setActiveIndex(globalIdx)}
                            onClick={() => {
                              item.onSelect();
                              onClose();
                            }}
                            className={`w-full flex items-center justify-between gap-3 px-3 py-2.5 rounded-lg text-start transition-colors ${
                              isActive
                                ? 'bg-cyan-400/12 text-cyan-100'
                                : 'text-slate-300 hover:bg-white/5'
                            }`}
                          >
                            <div className="flex items-center gap-2.5 min-w-0">
                              <Icon
                                className={`w-4 h-4 shrink-0 ${
                                  isActive ? 'text-cyan-300' : 'text-slate-400'
                                }`}
                                aria-hidden="true"
                              />
                              <span className="text-sm truncate">{item.label}</span>
                            </div>
                            <div className="flex items-center gap-2 shrink-0">
                              {item.meta && (
                                <span className="text-xs font-mono text-slate-400 tabular-nums">
                                  {item.meta}
                                </span>
                              )}
                              {isActive && (
                                <CornerDownLeft className="w-3.5 h-3.5 text-cyan-400" aria-hidden="true" />
                              )}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  );
                })
              )}
            </div>

            <div className="px-4 py-2.5 border-t border-cyan-400/12 text-[11px] text-slate-400 flex items-center justify-between gap-2 bg-[#070B12]/70">
              <span>{t.palette.hint}</span>
              <span className="font-mono text-cyan-400/80 tabular-nums">
                {filtered.length}
              </span>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
