'use client';

import { useState } from 'react';
import {
  CheckCircle2,
  AlertTriangle,
  Play,
  Clock,
  Database,
  ArrowRight,
  RefreshCw,
} from 'lucide-react';
import type { Locale, PipelineNode } from '@/lib/types';
import { PIPELINE_EDGES, PIPELINE_NODES, formatCompactNumber } from '@/lib/data';
import { UI_COPY } from '@/lib/i18n';

interface PipelineModuleProps {
  locale: Locale;
  onDryCheckComplete: (nodeLabel: string) => void;
}

const NODE_W = 190;
const NODE_H = 104;

export function PipelineModule({ locale, onDryCheckComplete }: PipelineModuleProps) {
  const t = UI_COPY[locale];
  const [selectedId, setSelectedId] = useState<string>('validate_schema');
  const [runningCheck, setRunningCheck] = useState(false);

  const selectedNode: PipelineNode =
    PIPELINE_NODES.find((n) => n.id === selectedId) ?? PIPELINE_NODES[0];

  const totalIngested = PIPELINE_NODES.filter((n) => n.stage === 'ingest').reduce(
    (s, n) => s + n.recordsProcessed,
    0
  );
  const avgLatency = Math.round(
    PIPELINE_NODES.reduce((s, n) => s + n.latencyMs, 0) / PIPELINE_NODES.length
  );
  const healthyCount = PIPELINE_NODES.filter((n) => n.status === 'healthy').length;
  const totalRejected = PIPELINE_NODES.reduce((s, n) => s + n.recordsRejected, 0);
  const rejectRate = totalIngested
    ? ((totalRejected / totalIngested) * 100).toFixed(2)
    : '0.00';

  const handleDryCheck = () => {
    setRunningCheck(true);
    setTimeout(() => {
      setRunningCheck(false);
      onDryCheckComplete(selectedNode.label[locale]);
    }, 550);
  };

  return (
    <div className="space-y-4">
      <div className="sticky top-[78px] z-20 -mx-3 sm:-mx-4 px-3 sm:px-4 py-2 bg-[#070C14]/88 backdrop-blur-md border-b border-white/[0.06] flex flex-wrap items-center justify-between gap-2.5">
        <div className="min-w-0">
          <h1 className="hud-section-title">{t.pipeline.title}</h1>
          <p className="text-xs text-slate-400 mt-0.5 truncate max-w-xl">{t.pipeline.subtitle}</p>
        </div>
        <button
          type="button"
          onClick={handleDryCheck}
          disabled={runningCheck}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium bg-cyan-400/12 hover:bg-cyan-400/20 text-cyan-200 border border-cyan-400/35 transition-colors disabled:opacity-60 whitespace-nowrap shrink-0"
        >
          {runningCheck ? (
            <RefreshCw className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
          ) : (
            <Play className="w-3.5 h-3.5" aria-hidden="true" />
          )}
          {t.pipeline.runDryCheck}
        </button>
      </div>

      {/* Pipeline Summary KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="hud-panel rounded-xl px-4 py-3.5">
          <div className="text-xs text-slate-400">{t.pipeline.totalRecords}</div>
          <div className="text-2xl font-mono font-semibold tabular-nums text-cyan-200 mt-1">
            {formatCompactNumber(totalIngested)}
          </div>
        </div>
        <div className="hud-panel rounded-xl px-4 py-3.5">
          <div className="text-xs text-slate-400">{t.pipeline.avgLatency}</div>
          <div className="text-2xl font-mono font-semibold tabular-nums text-slate-50 mt-1">
            {avgLatency}ms
          </div>
        </div>
        <div className="hud-panel rounded-xl px-4 py-3.5">
          <div className="text-xs text-slate-400">{t.pipeline.healthyNodes}</div>
          <div className="text-2xl font-mono font-semibold tabular-nums text-emerald-300 mt-1">
            {healthyCount} / {PIPELINE_NODES.length}
          </div>
        </div>
        <div className="hud-panel rounded-xl px-4 py-3.5">
          <div className="text-xs text-slate-400">{t.pipeline.rejectionRate}</div>
          <div className="text-2xl font-mono font-semibold tabular-nums text-amber-300 mt-1">
            {rejectRate}%
          </div>
        </div>
      </div>

      {/* Visual Directed Acyclic Graph */}
      <section className="hud-panel rounded-xl p-4 md:p-5">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <span className="text-xs text-slate-400">{t.pipeline.clickHint}</span>
          <div className="flex items-center gap-3 text-[11px] font-mono text-slate-400">
            <span>Ingest</span>
            <ArrowRight className="w-3 h-3" aria-hidden="true" />
            <span>Validate</span>
            <ArrowRight className="w-3 h-3" aria-hidden="true" />
            <span>Geocode</span>
            <ArrowRight className="w-3 h-3" aria-hidden="true" />
            <span>Severity</span>
            <ArrowRight className="w-3 h-3" aria-hidden="true" />
            <span>Publish</span>
          </div>
        </div>

        <div className="overflow-x-auto pb-2" dir="ltr">
          <div className="min-w-[1160px] rounded-lg bg-[#05090F]/85 border border-cyan-400/12 p-3">
            <svg
              viewBox="0 0 1175 344"
              className="w-full h-auto"
              role="group"
              aria-label={t.pipeline.title}
            >
              <defs>
                <marker
                  id="arrow-healthy"
                  viewBox="0 0 10 10"
                  refX="8"
                  refY="5"
                  markerWidth="6"
                  markerHeight="6"
                  orient="auto-start-reverse"
                >
                  <path d="M 0 1 L 10 5 L 0 9 z" fill="#22D3EE" />
                </marker>
                <marker
                  id="arrow-warning"
                  viewBox="0 0 10 10"
                  refX="8"
                  refY="5"
                  markerWidth="6"
                  markerHeight="6"
                  orient="auto-start-reverse"
                >
                  <path d="M 0 1 L 10 5 L 0 9 z" fill="#F59E0B" />
                </marker>
              </defs>

              {/* Edges */}
              {PIPELINE_EDGES.map((edge) => {
                const src = PIPELINE_NODES.find((n) => n.id === edge.from);
                const dst = PIPELINE_NODES.find((n) => n.id === edge.to);
                if (!src || !dst) return null;
                const x1 = src.x + NODE_W;
                const y1 = src.y + NODE_H / 2;
                const x2 = dst.x;
                const y2 = dst.y + NODE_H / 2;
                const mx = (x1 + x2) / 2;
                const d = `M ${x1} ${y1} C ${mx} ${y1}, ${mx} ${y2}, ${x2 - 4} ${y2}`;
                const stroke = edge.status === 'warning' ? '#F59E0B' : '#22D3EE';

                return (
                  <g key={`${edge.from}-${edge.to}`}>
                    <path
                      d={d}
                      fill="none"
                      stroke={stroke}
                      strokeOpacity="0.22"
                      strokeWidth="3"
                    />
                    <path
                      d={d}
                      fill="none"
                      stroke={stroke}
                      strokeWidth="1.6"
                      className="dag-edge-active"
                      markerEnd={
                        edge.status === 'warning'
                          ? 'url(#arrow-warning)'
                          : 'url(#arrow-healthy)'
                      }
                    />
                    {edge.label && (
                      <g>
                        <rect
                          x={mx - 22}
                          y={(y1 + y2) / 2 - 10}
                          width="44"
                          height="18"
                          rx="4"
                          fill="#08101C"
                          stroke="rgba(34,211,238,0.22)"
                          strokeWidth="1"
                        />
                        <text
                          x={mx}
                          y={(y1 + y2) / 2 + 2.5}
                          textAnchor="middle"
                          fill="#CBD5E1"
                          fontSize="9.5"
                          className="font-mono tabular-nums"
                        >
                          {edge.label}
                        </text>
                      </g>
                    )}
                  </g>
                );
              })}

              {/* Nodes */}
              {PIPELINE_NODES.map((node) => {
                const isSelected = node.id === selectedId;
                const isWarn = node.status === 'warning';
                const statusColor = isWarn ? '#F59E0B' : '#10B981';

                return (
                  <g
                    key={node.id}
                    transform={`translate(${node.x}, ${node.y})`}
                    onClick={() => setSelectedId(node.id)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        setSelectedId(node.id);
                      }
                    }}
                    role="button"
                    tabIndex={0}
                    aria-label={`${node.label[locale]} — ${node.latencyMs}ms`}
                    className="cursor-pointer focus:outline-none"
                  >
                    <rect
                      x="0"
                      y="0"
                      width={NODE_W}
                      height={NODE_H}
                      rx="10"
                      fill={isSelected ? '#0F1C2E' : '#0A1320'}
                      stroke={
                        isSelected
                          ? '#22D3EE'
                          : isWarn
                          ? 'rgba(245,158,11,0.45)'
                          : 'rgba(34,211,238,0.22)'
                      }
                      strokeWidth={isSelected ? 2 : 1.2}
                    />
                    <circle cx="16" cy="20" r="4" fill={statusColor} />
                    <text
                      x="27"
                      y="24"
                      fill={isWarn ? '#FCD34D' : '#6EE7B7'}
                      fontSize="10"
                      className="font-mono"
                    >
                      {isWarn ? t.pipeline.statusWarning : t.pipeline.statusHealthy}
                    </text>
                    <text
                      x={NODE_W - 12}
                      y="24"
                      textAnchor="end"
                      fill="#94A3B8"
                      fontSize="10"
                      className="font-mono tabular-nums"
                    >
                      {node.latencyMs}ms
                    </text>

                    <text
                      x="14"
                      y="49"
                      fill="#F1F5F9"
                      fontSize="12.5"
                      fontWeight="600"
                    >
                      {node.label[locale]}
                    </text>
                    <text x="14" y="67" fill="#94A3B8" fontSize="10">
                      {node.subtitle[locale]}
                    </text>

                    <line
                      x1="14"
                      y1="78"
                      x2={NODE_W - 14}
                      y2="78"
                      stroke="rgba(148,163,184,0.12)"
                    />
                    <text
                      x="14"
                      y="93"
                      fill="#22D3EE"
                      fontSize="10"
                      className="font-mono tabular-nums"
                    >
                      {node.recordsProcessed.toLocaleString('en-US')} rec
                    </text>
                    <text
                      x={NODE_W - 14}
                      y="93"
                      textAnchor="end"
                      fill={node.recordsRejected > 0 ? '#FBBF24' : '#64748B'}
                      fontSize="10"
                      className="font-mono tabular-nums"
                    >
                      -{node.recordsRejected} rej
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>
        </div>
      </section>

      {/* Node Inspector Drawer Panel */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-7 hud-panel rounded-xl p-5 space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-3 pb-3 border-b border-cyan-400/12">
            <div>
              <div className="flex items-center gap-2 text-xs text-slate-400 font-mono">
                <Database className="w-3.5 h-3.5 text-cyan-400" aria-hidden="true" />
                <span>{selectedNode.id}</span>
                <span aria-hidden="true">·</span>
                <span>{selectedNode.owner[locale]}</span>
              </div>
              <h2 className="text-lg font-semibold text-slate-50 mt-1">
                {selectedNode.label[locale]}
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">
                {selectedNode.subtitle[locale]}
              </p>
            </div>
            <span
              className={`px-2.5 py-1 rounded-md border text-xs font-medium inline-flex items-center gap-1.5 ${
                selectedNode.status === 'warning'
                  ? 'bg-amber-500/15 border-amber-400/35 text-amber-300'
                  : 'bg-emerald-500/15 border-emerald-400/35 text-emerald-300'
              }`}
            >
              {selectedNode.status === 'warning' ? (
                <AlertTriangle className="w-3.5 h-3.5" aria-hidden="true" />
              ) : (
                <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
              )}
              {selectedNode.status === 'warning'
                ? t.pipeline.statusWarning
                : t.pipeline.statusHealthy}
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
            <div className="rounded-lg bg-[#080E18] border border-cyan-400/12 p-3">
              <div className="text-slate-400">{t.pipeline.latency}</div>
              <div className="text-base font-mono font-semibold tabular-nums text-slate-100 mt-1">
                {selectedNode.latencyMs}ms
              </div>
            </div>
            <div className="rounded-lg bg-[#080E18] border border-cyan-400/12 p-3">
              <div className="text-slate-400">{t.pipeline.records}</div>
              <div className="text-base font-mono font-semibold tabular-nums text-cyan-200 mt-1">
                {selectedNode.recordsProcessed.toLocaleString('en-US')}
              </div>
            </div>
            <div className="rounded-lg bg-[#080E18] border border-cyan-400/12 p-3">
              <div className="text-slate-400">{t.pipeline.rejected}</div>
              <div className="text-base font-mono font-semibold tabular-nums text-amber-300 mt-1">
                {selectedNode.recordsRejected}
              </div>
            </div>
            <div className="rounded-lg bg-[#080E18] border border-cyan-400/12 p-3">
              <div className="text-slate-400">{t.pipeline.uptime}</div>
              <div className="text-base font-mono font-semibold tabular-nums text-emerald-300 mt-1">
                {selectedNode.uptimePct}%
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <div className="rounded-lg bg-white/[0.02] border border-slate-800/80 p-3">
              <div className="text-slate-400 mb-1.5 font-medium">{t.pipeline.inputs}</div>
              <div className="space-y-1 font-mono text-[11px] text-slate-200">
                {selectedNode.inputs.map((inp) => (
                  <div key={inp}>{inp}</div>
                ))}
              </div>
            </div>
            <div className="rounded-lg bg-white/[0.02] border border-slate-800/80 p-3">
              <div className="text-slate-400 mb-1.5 font-medium">{t.pipeline.outputs}</div>
              <div className="space-y-1 font-mono text-[11px] text-cyan-200">
                {selectedNode.outputs.map((out) => (
                  <div key={out}>{out}</div>
                ))}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-4 text-[11px] text-slate-400 font-mono">
            <span className="inline-flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5 text-slate-500" aria-hidden="true" />
              {t.pipeline.lastRun}: {selectedNode.lastRun}
            </span>
            <span>
              {t.pipeline.throughput}: {selectedNode.throughputPerMin}/min
            </span>
          </div>
        </div>

        <div className="lg:col-span-5 hud-panel rounded-xl p-5 flex flex-col">
          <h3 className="text-sm font-semibold text-slate-100 mb-3">
            {t.pipeline.checksTitle}
          </h3>
          <div className="space-y-2.5 flex-1">
            {selectedNode.checks.map((chk, idx) => (
              <div
                key={idx}
                className="rounded-lg bg-[#080E18] border border-slate-800/90 p-3 flex items-start gap-2.5"
              >
                {chk.passed ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 mt-0.5 shrink-0" aria-hidden="true" />
                ) : (
                  <AlertTriangle className="w-4 h-4 text-amber-400 mt-0.5 shrink-0" aria-hidden="true" />
                )}
                <div className="min-w-0">
                  <div className="text-xs font-medium text-slate-100">
                    {chk.name[locale]}
                  </div>
                  <div className="text-[11px] text-slate-400 mt-0.5">
                    {chk.detail[locale]}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
