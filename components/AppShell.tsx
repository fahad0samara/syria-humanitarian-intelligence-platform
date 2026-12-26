'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, MotionConfig, motion } from 'motion/react';
import {
  LayoutDashboard,
  Map as MapIcon,
  Grid3X3,
  Table2,
  GitBranch,
  Bell,
  FileText,
  Search,
  Languages,
  Download,
  Menu,
  X,
  AlertTriangle,
  Calendar,
  RotateCcw,
  Globe2,
  ChevronDown,
} from 'lucide-react';
import type {
  DateRangeId,
  FilterState,
  GovernorateId,
  Locale,
  ModuleId,
  SectorId,
  SeverityLevel,
  ToastMessage,
} from '@/lib/types';
import {
  ALERTS_DATA,
  FOUR_W_ENTRIES,
  GOVERNORATE_BY_ID,
  GOVERNORATES,
} from '@/lib/data';
import { downloadCSV, downloadJSON } from '@/lib/export';
import { getSectorLabel, SEVERITY_META, UI_COPY } from '@/lib/i18n';
import { OverviewModule } from '@/components/modules/OverviewModule';
import { MapObservatoryModule } from '@/components/modules/MapObservatoryModule';
import { SeverityModule } from '@/components/modules/SeverityModule';
import { FourWModule } from '@/components/modules/FourWModule';
import { PipelineModule } from '@/components/modules/PipelineModule';
import { AlertsModule } from '@/components/modules/AlertsModule';
import { ReportsModule } from '@/components/modules/ReportsModule';
import { CommandPalette } from '@/components/CommandPalette';
import { ToastContainer } from '@/components/ToastContainer';

const NAV_ITEMS: {
  id: ModuleId;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: 'overview', icon: LayoutDashboard },
  { id: 'map', icon: MapIcon },
  { id: 'severity', icon: Grid3X3 },
  { id: 'fourw', icon: Table2 },
  { id: 'pipeline', icon: GitBranch },
  { id: 'alerts', icon: Bell },
  { id: 'reports', icon: FileText },
];

export function AppShell() {
  const [locale, setLocale] = useState<Locale>('en');
  const [activeModule, setActiveModule] = useState<ModuleId>('overview');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [exportMenuOpen, setExportMenuOpen] = useState(false);
  const [switchTick, setSwitchTick] = useState(0);
  const exportMenuRef = useRef<HTMLDivElement>(null);
  const [acknowledgedIds, setAcknowledgedIds] = useState<Set<string>>(new Set(['ALT-2032']));
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const toastCounter = useRef(0);

  const [filters, setFilters] = useState<FilterState>({
    governorate: 'all',
    sector: 'all',
    severity: 'all',
    dateRange: '12m',
    searchQuery: '',
  });

  const t = UI_COPY[locale];

  // Hydrate optional preferences from localStorage without SSR mismatch
  useEffect(() => {
    const raf = requestAnimationFrame(() => {
      try {
        const savedLang = window.localStorage.getItem('syria-hip-lang');
        if (savedLang === 'ar' || savedLang === 'en') {
          setLocale(savedLang);
        }
        const savedAck = window.localStorage.getItem('syria-hip-ack-alerts');
        if (savedAck) {
          const parsed = JSON.parse(savedAck);
          if (Array.isArray(parsed)) {
            setAcknowledgedIds(new Set(parsed.filter((x) => typeof x === 'string')));
          }
        }
      } catch {
        // Ignore storage access issues
      }
    });
    return () => cancelAnimationFrame(raf);
  }, []);

  // Sync <html dir/lang> on locale switch
  useEffect(() => {
    document.documentElement.lang = locale;
    document.documentElement.dir = locale === 'ar' ? 'rtl' : 'ltr';
    try {
      window.localStorage.setItem('syria-hip-lang', locale);
    } catch {
      // Ignore
    }
  }, [locale]);

  useEffect(() => {
    try {
      window.localStorage.setItem(
        'syria-hip-ack-alerts',
        JSON.stringify(Array.from(acknowledgedIds))
      );
    } catch {
      // Ignore
    }
  }, [acknowledgedIds]);

  const pushToast = useCallback(
    (type: ToastMessage['type'], title: string, description?: string) => {
      const id = `t-${++toastCounter.current}`;
      setToasts((prev) => [...prev.slice(-3), { id, type, title, description }]);
      setTimeout(() => {
        setToasts((prev) => prev.filter((item) => item.id !== id));
      }, 3600);
    },
    []
  );

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  // Global Cmd/Ctrl+K shortcut & click-outside close for export menu
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setPaletteOpen((open) => !open);
      } else if (e.key === 'Escape') {
        setExportMenuOpen(false);
      }
    };
    const onPointerDown = (e: MouseEvent) => {
      if (
        exportMenuRef.current &&
        !exportMenuRef.current.contains(e.target as Node)
      ) {
        setExportMenuOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('mousedown', onPointerDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('mousedown', onPointerDown);
    };
  }, []);

  // Cross-filtered datasets
  const filteredGovernorates = useMemo(() => {
    const q = filters.searchQuery.trim().toLowerCase();
    return GOVERNORATES.filter((g) => {
      if (filters.governorate !== 'all' && g.id !== filters.governorate) return false;
      if (filters.severity !== 'all') {
        const effectiveSev =
          filters.sector === 'all' ? g.overallSeverity : g.sectorSeverity[filters.sector];
        if (effectiveSev !== filters.severity) return false;
      }
      if (q) {
        const hay = `${g.name.en} ${g.name.ar} ${g.pcode} ${g.region.en} ${g.region.ar}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [filters]);

  const filteredFourW = useMemo(() => {
    const q = filters.searchQuery.trim().toLowerCase();
    return FOUR_W_ENTRIES.filter((row) => {
      if (filters.governorate !== 'all' && row.governorate !== filters.governorate) {
        return false;
      }
      if (filters.sector !== 'all' && row.sector !== filters.sector) {
        return false;
      }
      if (filters.severity !== 'all' && row.severity !== filters.severity) {
        return false;
      }
      if (q) {
        const gov = GOVERNORATE_BY_ID[row.governorate];
        const hay = `${row.org} ${row.orgAr} ${row.activity.en} ${row.activity.ar} ${gov.name.en} ${gov.name.ar} ${getSectorLabel(row.sector, 'en')} ${getSectorLabel(row.sector, 'ar')}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [filters]);

  const filteredAlerts = useMemo(() => {
    const q = filters.searchQuery.trim().toLowerCase();
    return ALERTS_DATA.filter((a) => {
      if (filters.governorate !== 'all' && a.governorate !== filters.governorate) {
        return false;
      }
      if (filters.sector !== 'all' && a.sector !== filters.sector) {
        return false;
      }
      if (filters.severity !== 'all' && a.severity !== filters.severity) {
        return false;
      }
      if (q) {
        const gov = GOVERNORATE_BY_ID[a.governorate];
        const hay = `${a.id} ${a.title.en} ${a.title.ar} ${a.summary.en} ${a.summary.ar} ${gov.name.en} ${gov.name.ar}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [filters]);

  const activeAlerts = useMemo(
    () => filteredAlerts.filter((a) => !acknowledgedIds.has(a.id)),
    [filteredAlerts, acknowledgedIds]
  );

  const totalUnackAlerts = useMemo(
    () => ALERTS_DATA.filter((a) => !acknowledgedIds.has(a.id)).length,
    [acknowledgedIds]
  );

  const hasActiveFilters =
    filters.governorate !== 'all' ||
    filters.sector !== 'all' ||
    filters.severity !== 'all' ||
    filters.searchQuery.trim().length > 0;

  const clearFilters = useCallback(() => {
    setFilters((prev) => ({
      ...prev,
      governorate: 'all',
      sector: 'all',
      severity: 'all',
      searchQuery: '',
    }));
    pushToast('info', UI_COPY[locale].toasts.filtersCleared);
  }, [locale, pushToast]);

  const toggleLanguage = useCallback(() => {
    setLocale((prev) => {
      const next: Locale = prev === 'en' ? 'ar' : 'en';
      pushToast('info', UI_COPY[next].toasts.langChanged);
      return next;
    });
  }, [pushToast]);

  const setGovernorate = useCallback((gov: GovernorateId | 'all') => {
    setFilters((prev) => ({ ...prev, governorate: gov }));
  }, []);

  const setSector = useCallback((sector: SectorId | 'all') => {
    setFilters((prev) => ({ ...prev, sector }));
  }, []);

  const setSeverity = useCallback((severity: SeverityLevel | 'all') => {
    setFilters((prev) => ({ ...prev, severity }));
  }, []);

  const handleToggleAlertAck = useCallback(
    (id: string) => {
      setAcknowledgedIds((prev) => {
        const next = new Set(prev);
        if (next.has(id)) {
          next.delete(id);
          pushToast('info', UI_COPY[locale].toasts.alertRestored, id);
        } else {
          next.add(id);
          pushToast('success', UI_COPY[locale].toasts.alertAcked, id);
        }
        return next;
      });
    },
    [locale, pushToast]
  );

  const handleAckAllVisible = useCallback(
    (ids: string[]) => {
      setAcknowledgedIds((prev) => {
        const next = new Set(prev);
        ids.forEach((id) => next.add(id));
        return next;
      });
      pushToast('success', UI_COPY[locale].toasts.alertsAckedAll, `${ids.length}`);
    },
    [locale, pushToast]
  );

  // Global CSV / JSON export reflecting active module + filters
  const handleGlobalExportCsv = useCallback(() => {
    const filename = `syria_hip_${activeModule}_${filters.dateRange}.csv`;
    if (activeModule === 'fourw') {
      downloadCSV(
        filteredFourW.map((r) => ({
          id: r.id,
          org: locale === 'ar' ? r.orgAr : r.org,
          sector: getSectorLabel(r.sector, locale),
          governorate: GOVERNORATE_BY_ID[r.governorate].name[locale],
          activity: r.activity[locale],
          period: r.period,
          beneficiaries: r.beneficiaries,
          status: r.status,
          severity: r.severity,
        })),
        filename
      );
    } else if (activeModule === 'alerts') {
      downloadCSV(
        filteredAlerts.map((a) => ({
          id: a.id,
          severity: a.severity,
          governorate: GOVERNORATE_BY_ID[a.governorate].name[locale],
          sector: getSectorLabel(a.sector, locale),
          title: a.title[locale],
          affected_estimate: a.affectedEstimate,
          status: acknowledgedIds.has(a.id) ? 'acknowledged' : 'active',
          timestamp: a.timestamp,
        })),
        filename
      );
    } else {
      downloadCSV(
        filteredGovernorates.map((g) => ({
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
          overall_severity: g.overallSeverity,
          severity_score: g.severityScore,
        })),
        filename
      );
    }
    pushToast('success', UI_COPY[locale].toasts.exportedCsv, filename);
  }, [
    activeModule,
    filters.dateRange,
    filteredFourW,
    filteredAlerts,
    filteredGovernorates,
    acknowledgedIds,
    locale,
    pushToast,
  ]);

  const handleGlobalExportJson = useCallback(() => {
    const filename = `syria_hip_${activeModule}_${filters.dateRange}.json`;
    const payload =
      activeModule === 'fourw'
        ? { module: '4w', filters, count: filteredFourW.length, records: filteredFourW }
        : activeModule === 'alerts'
        ? {
            module: 'alerts',
            filters,
            count: filteredAlerts.length,
            records: filteredAlerts.map((a) => ({
              ...a,
              acknowledged: acknowledgedIds.has(a.id),
            })),
          }
        : {
            module: activeModule,
            filters,
            count: filteredGovernorates.length,
            records: filteredGovernorates,
          };
    downloadJSON(payload, filename);
    pushToast('success', UI_COPY[locale].toasts.exportedJson, filename);
  }, [
    activeModule,
    filters,
    filteredFourW,
    filteredAlerts,
    filteredGovernorates,
    acknowledgedIds,
    locale,
    pushToast,
  ]);

  const navigate = useCallback((mod: ModuleId) => {
    setActiveModule(mod);
    setSwitchTick((n) => n + 1);
    setMobileMenuOpen(false);
  }, []);

  const SidebarContent = (
    <div className="flex flex-col h-full">
      {/* Brand Lockup */}
      <div className="px-4 py-4 border-b border-cyan-400/14 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-8 h-8 rounded-lg bg-cyan-400/14 border border-cyan-400/35 flex items-center justify-center shrink-0">
            <Globe2 className="w-4 h-4 text-cyan-300" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <div className="text-xs font-semibold text-slate-50 truncate leading-tight">
              {t.appShort}
            </div>
            <div className="text-[10px] font-mono text-cyan-300/80 truncate mt-0.5">
              14 Govs · 7 Sectors
            </div>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setMobileMenuOpen(false)}
          className="lg:hidden p-1.5 rounded-md text-slate-400 hover:text-white"
          aria-label={t.closeMenu}
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Navigation Links */}
      <nav className="flex-1 px-2.5 py-3 space-y-1 overflow-y-auto" aria-label="Main navigation">
        {NAV_ITEMS.map(({ id, icon: Icon }) => {
          const isActive = activeModule === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => navigate(id)}
              className={`w-full flex items-center justify-between gap-2.5 px-3 py-2.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap border ${
                isActive
                  ? 'bg-cyan-400/14 text-cyan-100 border-cyan-400/35'
                  : 'text-slate-400 hover:text-slate-100 hover:bg-white/[0.04] border-transparent'
              }`}
              aria-current={isActive ? 'page' : undefined}
            >
              <span className="flex items-center gap-2.5 min-w-0">
                <Icon
                  className={`w-4 h-4 shrink-0 ${isActive ? 'text-cyan-300' : 'text-slate-400'}`}
                  aria-hidden="true"
                />
                <span className="truncate">{t.modules[id]}</span>
              </span>
              {id === 'alerts' && totalUnackAlerts > 0 && (
                <span className="font-mono text-[10px] tabular-nums px-1.5 py-0.5 rounded bg-red-500/20 text-red-300 border border-red-400/35">
                  {totalUnackAlerts}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* Bottom Compact Quick Filter Reset / Info */}
      <div className="p-3 border-t border-cyan-400/12 space-y-2">
        <button
          type="button"
          onClick={() => setPaletteOpen(true)}
          className="w-full flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-[#080E18] border border-cyan-400/15 hover:border-cyan-400/35 text-xs text-slate-400 hover:text-slate-200 transition-colors"
        >
          <span className="flex items-center gap-2">
            <Search className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{locale === 'ar' ? 'الأوامر' : 'Command'}</span>
          </span>
          <kbd className="font-mono text-[10px] text-slate-400 px-1.5 py-0.5 rounded border border-slate-700">
            {t.commandShortcut}
          </kbd>
        </button>
      </div>
    </div>
  );

  return (
    <MotionConfig reducedMotion="user">
      <div className="min-h-screen hud-backdrop text-slate-100 flex flex-col">
        {/* Persistent Amber Synthetic Demo Banner */}
        <div
          role="region"
          aria-label="Synthetic demo data notice"
          className="sticky top-0 z-40 w-full bg-amber-500/14 border-b border-amber-400/35 backdrop-blur-md px-3 py-1 flex items-center justify-center gap-1.5 text-center"
        >
          <AlertTriangle className="w-3.5 h-3.5 text-amber-300 shrink-0" aria-hidden="true" />
          <p className="text-[11px] font-medium text-amber-100 leading-tight truncate">
            {t.demoBanner}
          </p>
        </div>

        <div className="flex flex-1 min-h-0">
          {/* Desktop Left Sidebar */}
          <aside className="hidden lg:flex w-56 shrink-0 flex-col sticky top-[26px] h-[calc(100vh-26px)] bg-[#070D17]/94 border-e border-white/[0.08] backdrop-blur-md">
            {SidebarContent}
          </aside>

          {/* Mobile Slide-Out Sidebar Drawer */}
          <AnimatePresence>
            {mobileMenuOpen && (
              <div className="fixed inset-0 z-50 lg:hidden flex">
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.15 }}
                  onClick={() => setMobileMenuOpen(false)}
                  className="fixed inset-0 bg-[#04070C]/80 backdrop-blur-sm"
                />
                <motion.aside
                  initial={{ x: locale === 'ar' ? 260 : -260 }}
                  animate={{ x: 0 }}
                  exit={{ x: locale === 'ar' ? 260 : -260 }}
                  transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
                  className="relative w-64 max-w-[82vw] h-full bg-[#070D17] border-e border-white/[0.1] shadow-2xl z-10"
                >
                  {SidebarContent}
                </motion.aside>
              </div>
            )}
          </AnimatePresence>

          {/* Main Column */}
          <div className="flex-1 min-w-0 flex flex-col">
            {/* Compact Single-Row Top Bar (~52px) */}
            <header className="sticky top-[26px] z-30 bg-[#070C14]/92 backdrop-blur-xl border-b border-white/[0.08] px-3 sm:px-4">
              <div className="h-[52px] flex items-center gap-2 sm:gap-3 flex-nowrap">
                {/* Mobile Menu + Compact 15px Title */}
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(true)}
                  className="lg:hidden p-1.5 rounded-lg bg-white/[0.04] border border-white/[0.08] text-slate-200 hover:text-white shrink-0"
                  aria-label={t.openMenu}
                >
                  <Menu className="w-4 h-4" />
                </button>
                <span className="text-[15px] font-semibold tracking-tight text-slate-50 whitespace-nowrap shrink-0">
                  <span className="sm:hidden">{t.appShort}</span>
                  <span className="hidden sm:inline">{t.appName}</span>
                </span>

                {/* Flexible Single-Row Global Search */}
                <div className="relative flex-1 min-w-[72px] max-w-sm ms-auto">
                  <Search
                    className="w-3.5 h-3.5 text-slate-400 absolute start-2.5 top-1/2 -translate-y-1/2 pointer-events-none"
                    aria-hidden="true"
                  />
                  <input
                    type="text"
                    value={filters.searchQuery}
                    onChange={(e) =>
                      setFilters((prev) => ({ ...prev, searchQuery: e.target.value }))
                    }
                    placeholder={t.searchPlaceholder}
                    aria-label={t.searchPlaceholder}
                    className="w-full h-8 ps-8 pe-2.5 rounded-lg bg-white/[0.04] border border-white/[0.09] text-xs text-slate-100 placeholder:text-slate-400 focus:border-cyan-400/60 focus:outline-none transition-colors"
                  />
                </div>

                {/* Date Range (icon-compact on small screens) */}
                <div className="relative hidden sm:inline-flex items-center shrink-0">
                  <Calendar
                    className="w-3.5 h-3.5 text-cyan-300 absolute start-2.5 pointer-events-none"
                    aria-hidden="true"
                  />
                  <select
                    value={filters.dateRange}
                    onChange={(e) =>
                      setFilters((prev) => ({
                        ...prev,
                        dateRange: e.target.value as DateRangeId,
                      }))
                    }
                    aria-label={t.dateRange}
                    className="h-8 ps-8 pe-2 rounded-lg bg-white/[0.04] border border-white/[0.09] text-xs text-slate-200 focus:border-cyan-400/60 focus:outline-none cursor-pointer"
                  >
                    {(['30d', '90d', 'ytd', '12m'] as DateRangeId[]).map((id) => (
                      <option key={id} value={id} className="bg-[#0B121D] text-slate-100">
                        {t.dateRanges[id]}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Language Toggle (icon-compact) */}
                <button
                  type="button"
                  onClick={toggleLanguage}
                  title={t.languageToggle}
                  aria-label={t.languageToggle}
                  className="inline-flex items-center justify-center gap-1.5 h-8 px-2.5 rounded-lg bg-white/[0.04] hover:bg-cyan-400/14 border border-white/[0.1] text-xs font-medium text-cyan-200 transition-colors whitespace-nowrap shrink-0"
                >
                  <Languages className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span className="hidden md:inline">{t.languageToggle}</span>
                </button>

                {/* Desktop >= 1100px: Inline Export CSV & JSON */}
                <div className="hidden min-[1100px]:flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={handleGlobalExportCsv}
                    className="inline-flex items-center gap-1.5 h-8 px-2.5 rounded-lg bg-white/[0.04] hover:bg-white/[0.1] border border-white/[0.1] text-xs font-medium text-slate-200 transition-colors whitespace-nowrap shrink-0"
                  >
                    <Download className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>CSV</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleGlobalExportJson}
                    className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg bg-cyan-400 hover:bg-cyan-300 text-[#041019] text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
                  >
                    <Download className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>JSON</span>
                  </button>
                </div>

                {/* Compact < 1100px: Consolidated Export Menu */}
                <div ref={exportMenuRef} className="relative min-[1100px]:hidden shrink-0">
                  <button
                    type="button"
                    onClick={() => setExportMenuOpen((prev) => !prev)}
                    aria-expanded={exportMenuOpen}
                    aria-haspopup="menu"
                    aria-label={t.export}
                    className="inline-flex items-center gap-1 h-8 px-2.5 rounded-lg bg-cyan-400 hover:bg-cyan-300 text-[#041019] text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
                  >
                    <Download className="w-3.5 h-3.5" aria-hidden="true" />
                    <span className="hidden sm:inline">{t.export}</span>
                    <ChevronDown className="w-3 h-3" aria-hidden="true" />
                  </button>
                  {exportMenuOpen && (
                    <div
                      role="menu"
                      className="absolute end-0 mt-1.5 w-44 hud-panel border border-white/[0.14] p-1.5 shadow-2xl z-50"
                    >
                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => {
                          handleGlobalExportCsv();
                          setExportMenuOpen(false);
                        }}
                        className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-medium text-slate-100 hover:bg-cyan-400/14 transition-colors"
                      >
                        <Download className="w-3.5 h-3.5 text-cyan-300" aria-hidden="true" />
                        <span>{t.exportCsv}</span>
                      </button>
                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => {
                          handleGlobalExportJson();
                          setExportMenuOpen(false);
                        }}
                        className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-medium text-slate-100 hover:bg-cyan-400/14 transition-colors"
                      >
                        <Download className="w-3.5 h-3.5 text-cyan-300" aria-hidden="true" />
                        <span>{t.exportJson}</span>
                      </button>
                      <div className="sm:hidden border-t border-white/[0.08] mt-1 pt-1.5 px-2 pb-1">
                        <label className="block text-[10px] text-slate-400 mb-1">
                          {t.dateRange}
                        </label>
                        <select
                          value={filters.dateRange}
                          onChange={(e) => {
                            setFilters((prev) => ({
                              ...prev,
                              dateRange: e.target.value as DateRangeId,
                            }));
                            setExportMenuOpen(false);
                          }}
                          className="w-full h-7 px-2 rounded bg-[#070D17] border border-white/[0.1] text-xs text-slate-200"
                        >
                          {(['30d', '90d', 'ytd', '12m'] as DateRangeId[]).map((id) => (
                            <option key={id} value={id} className="bg-[#0B121D]">
                              {t.dateRanges[id]}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Active Cross-Filter Strip (shown only when filtered) */}
              {hasActiveFilters && (
                <div className="py-2 border-t border-white/[0.07] flex flex-wrap items-center gap-1.5 text-xs">
                  <span className="text-[11px] uppercase tracking-wider text-slate-400 rtl:normal-case rtl:tracking-normal me-1">
                    {t.activeFilters}:
                  </span>
                  {filters.governorate !== 'all' && (
                    <button
                      type="button"
                      onClick={() => setGovernorate('all')}
                      className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-cyan-400/14 border border-cyan-400/35 text-cyan-100 hover:bg-cyan-400/22"
                    >
                      <span>{GOVERNORATE_BY_ID[filters.governorate].name[locale]}</span>
                      <X className="w-3 h-3" aria-hidden="true" />
                    </button>
                  )}
                  {filters.sector !== 'all' && (
                    <button
                      type="button"
                      onClick={() => setSector('all')}
                      className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-cyan-400/14 border border-cyan-400/35 text-cyan-100 hover:bg-cyan-400/22"
                    >
                      <span>{getSectorLabel(filters.sector, locale)}</span>
                      <X className="w-3 h-3" aria-hidden="true" />
                    </button>
                  )}
                  {filters.severity !== 'all' && (
                    <button
                      type="button"
                      onClick={() => setSeverity('all')}
                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md border ${SEVERITY_META[filters.severity].bgClass} ${SEVERITY_META[filters.severity].borderClass} ${SEVERITY_META[filters.severity].textClass}`}
                    >
                      <span>
                        {locale === 'ar'
                          ? SEVERITY_META[filters.severity].shortAr
                          : SEVERITY_META[filters.severity].shortEn}
                      </span>
                      <X className="w-3 h-3" aria-hidden="true" />
                    </button>
                  )}
                  {filters.searchQuery.trim() && (
                    <button
                      type="button"
                      onClick={() =>
                        setFilters((prev) => ({ ...prev, searchQuery: '' }))
                      }
                      className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-white/[0.08] border border-white/[0.15] text-slate-100"
                    >
                      <span className="truncate max-w-[140px]">&ldquo;{filters.searchQuery}&rdquo;</span>
                      <X className="w-3 h-3" aria-hidden="true" />
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={clearFilters}
                    className="inline-flex items-center gap-1 text-slate-300 hover:text-cyan-200 ms-1 transition-colors"
                  >
                    <RotateCcw className="w-3 h-3" aria-hidden="true" />
                    <span>{t.clearFilters}</span>
                  </button>
                </div>
              )}
            </header>

            {/* Brief top shimmer bar on module switch */}
            {switchTick > 0 && (
              <div
                key={`shimmer-${switchTick}`}
                aria-hidden="true"
                className="no-print h-[2px] w-full overflow-hidden bg-transparent -mb-[2px] relative z-20 pointer-events-none"
              >
                <div className="h-full w-1/3 bg-gradient-to-r from-transparent via-cyan-400 to-transparent module-shimmer-bar" />
              </div>
            )}

            {/* Active Module Viewport */}
            <main className="flex-1 p-3 sm:p-4 max-w-[1600px] w-full mx-auto">
              <AnimatePresence mode="wait">
                <motion.div
                  key={activeModule}
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -4 }}
                  transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
                >
                  {activeModule === 'overview' && (
                    <OverviewModule
                      locale={locale}
                      governorates={filteredGovernorates}
                      allGovernorates={GOVERNORATES}
                      activeAlerts={activeAlerts}
                      filters={filters}
                      onSelectGovernorate={setGovernorate}
                      onSelectSector={setSector}
                      onSelectSeverity={setSeverity}
                      onNavigate={navigate}
                    />
                  )}
                  {activeModule === 'map' && (
                    <MapObservatoryModule
                      locale={locale}
                      allGovernorates={GOVERNORATES}
                      activeAlerts={activeAlerts}
                      filters={filters}
                      onSelectGovernorate={setGovernorate}
                      onSelectSector={setSector}
                    />
                  )}
                  {activeModule === 'severity' && (
                    <SeverityModule
                      locale={locale}
                      governorates={filteredGovernorates}
                      filters={filters}
                      onSelectGovernorate={setGovernorate}
                      onSelectSector={setSector}
                      onSelectSeverity={setSeverity}
                    />
                  )}
                  {activeModule === 'fourw' && (
                    <FourWModule
                      locale={locale}
                      entries={filteredFourW}
                      filters={filters}
                      onSelectGovernorate={setGovernorate}
                      onSelectSector={setSector}
                    />
                  )}
                  {activeModule === 'pipeline' && (
                    <PipelineModule
                      locale={locale}
                      onDryCheckComplete={(nodeLabel) =>
                        pushToast('success', t.pipeline.dryCheckDone, nodeLabel)
                      }
                    />
                  )}
                  {activeModule === 'alerts' && (
                    <AlertsModule
                      locale={locale}
                      alerts={filteredAlerts}
                      acknowledgedIds={acknowledgedIds}
                      onToggleAck={handleToggleAlertAck}
                      onAckAllVisible={handleAckAllVisible}
                      onSelectGovernorate={(govId) => {
                        setGovernorate(govId);
                        navigate('map');
                      }}
                    />
                  )}
                  {activeModule === 'reports' && (
                    <ReportsModule
                      locale={locale}
                      governorates={filteredGovernorates}
                      fourWEntries={filteredFourW}
                      alerts={filteredAlerts}
                      acknowledgedIds={acknowledgedIds}
                      filters={filters}
                      onReportGenerated={(title, fmt) =>
                        pushToast('success', t.reports.generatedToast, `${title} (${fmt})`)
                      }
                    />
                  )}
                </motion.div>
              </AnimatePresence>
            </main>
          </div>
        </div>

        {/* Cmd/Ctrl+K Command Palette */}
        <CommandPalette
          open={paletteOpen}
          onClose={() => setPaletteOpen(false)}
          locale={locale}
          onNavigate={navigate}
          onSelectGovernorate={(govId) => {
            setGovernorate(govId);
            pushToast('info', t.toasts.filterApplied, GOVERNORATE_BY_ID[govId].name[locale]);
          }}
          onToggleLanguage={toggleLanguage}
          onExportCsv={handleGlobalExportCsv}
          onExportJson={handleGlobalExportJson}
          onClearFilters={clearFilters}
        />

        {/* Toasts */}
        <ToastContainer toasts={toasts} onDismiss={dismissToast} locale={locale} />
      </div>
    </MotionConfig>
  );
}
