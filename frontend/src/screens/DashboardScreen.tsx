import {
  ArrowRight,
  History,
  Lock,
  ScanSearch,
  Unlock,
} from "lucide-react";
import { GlassTile } from "../components/GlassTile";
import { VaultLogoMark } from "../components/VaultLogo";
import type {
  AggregateStats,
  DiagnosticsResult,
  OperationRecord,
} from "../api/client";
import {
  formatRelativeActivityTime,
  getHumanOpLabel,
  getHumanOpSummary,
} from "../utils/formatHuman";

export type ScreenId =
  | "dashboard"
  | "history"
  | "image-analysis"
  | "smart-region-selection"
  | "hide-secret"
  | "reveal-secret"
  | "settings-about";

interface DashboardScreenProps {
  apiHealth: "checking" | "ok" | "offline";
  diagnostics: DiagnosticsResult | null;
  operations: OperationRecord[];
  stats: AggregateStats;
  onNavigate: (screen: ScreenId) => void;
  onClearHistory: () => void;
}

export function DashboardScreen({
  operations,
  stats,
  onNavigate,
}: DashboardScreenProps) {
  const recentFive = operations.slice(0, 5);
  const lastActivityLabel = formatRelativeActivityTime(operations[0]?.timestamp);

  return (
    <div className="space-y-7">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-white/12 pb-5">
        <div className="flex items-center gap-3.5">
          <VaultLogoMark className="w-9 h-9 shrink-0" />
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-white">
            Welcome to VAULT
          </h1>
        </div>
      </div>

      {/* 3-Card Summary Row with beveled glass tones */}
      <section className="space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="rounded-[24px] border vault-glass-accent-blue p-5 space-y-3">
            <div className="flex items-center justify-between gap-3">
              <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-200/85">
                Images Protected
              </span>
              <GlassTile tone="blue" size="sm">
                <Lock className="w-4 h-4" strokeWidth={2} />
              </GlassTile>
            </div>
            <div className="text-3xl sm:text-4xl font-mono font-bold text-white tabular-nums leading-none">
              {stats.embedCount}
            </div>
            <p className="text-xs text-slate-300/80">Saved images with hidden secrets</p>
          </div>

          <div className="rounded-[24px] border vault-glass-accent-purple p-5 space-y-3">
            <div className="flex items-center justify-between gap-3">
              <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-200/85">
                Keys &amp; Secrets Found
              </span>
              <GlassTile tone="purple" size="sm">
                <Unlock className="w-4 h-4" strokeWidth={2} />
              </GlassTile>
            </div>
            <div className="text-3xl sm:text-4xl font-mono font-bold text-white tabular-nums leading-none">
              {stats.extractCount}
            </div>
            <p className="text-xs text-slate-300/80">Times secrets were unlocked</p>
          </div>

          <div className="rounded-[24px] border vault-glass-accent-teal p-5 space-y-3">
            <div className="flex items-center justify-between gap-3">
              <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-200/85">
                Last Activity
              </span>
              <GlassTile tone="teal" size="sm">
                <History className="w-4 h-4" strokeWidth={2} />
              </GlassTile>
            </div>
            <div className="text-2xl sm:text-3xl font-mono font-bold text-white tabular-nums leading-tight">
              {lastActivityLabel}
            </div>
            <p className="text-xs text-slate-300/80">Synced with your account</p>
          </div>
        </div>
      </section>

      {/* Simple 3 Actions */}
      <section className="space-y-3">
        <h2 className="text-xs font-semibold uppercase tracking-[0.16em] text-slate-300/85">
          What would you like to do?
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <button
            type="button"
            onClick={() => onNavigate("image-analysis")}
            className="text-left rounded-[24px] border vault-glass-accent-teal vault-glass-interactive p-5 flex items-center justify-between gap-4 cursor-pointer group"
          >
            <div className="space-y-2.5">
              <div className="flex items-center gap-3">
                <GlassTile tone="teal" size="sm">
                  <ScanSearch className="w-4 h-4" strokeWidth={2} />
                </GlassTile>
                <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-cyan-200">
                  Step 1
                </span>
              </div>
              <span className="text-base font-semibold text-white block">
                Check Image &amp; Find Best Spot
              </span>
              <span className="text-xs text-slate-300/80 block leading-relaxed">
                Compare Normal vs LSB view and let AI recommend the safest place to hide data.
              </span>
            </div>
            <ArrowRight
              className="w-4 h-4 text-cyan-200 group-hover:translate-x-0.5 transition-transform shrink-0"
              aria-hidden="true"
            />
          </button>

          <button
            type="button"
            onClick={() => onNavigate("hide-secret")}
            className="text-left rounded-[24px] border vault-glass-accent-blue vault-glass-interactive p-5 flex items-center justify-between gap-4 cursor-pointer group"
          >
            <div className="space-y-2.5">
              <div className="flex items-center gap-3">
                <GlassTile tone="blue" size="sm">
                  <Lock className="w-4 h-4" strokeWidth={2} />
                </GlassTile>
                <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-sky-200">
                  Step 2
                </span>
              </div>
              <span className="text-base font-semibold text-white block">
                Hide a Secret or Image
              </span>
              <span className="text-xs text-slate-300/80 block leading-relaxed">
                Lock text, pass keys, or a confidential image inside a PNG with a pass key.
              </span>
            </div>
            <ArrowRight
              className="w-4 h-4 text-sky-200 group-hover:translate-x-0.5 transition-transform shrink-0"
              aria-hidden="true"
            />
          </button>

          <button
            type="button"
            onClick={() => onNavigate("reveal-secret")}
            className="text-left rounded-[24px] border vault-glass-accent-purple vault-glass-interactive p-5 flex items-center justify-between gap-4 cursor-pointer group"
          >
            <div className="space-y-2.5">
              <div className="flex items-center gap-3">
                <GlassTile tone="indigo" size="sm">
                  <Unlock className="w-4 h-4" strokeWidth={2} />
                </GlassTile>
                <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-indigo-200">
                  Step 3
                </span>
              </div>
              <span className="text-base font-semibold text-white block">
                Reveal Hidden Secret
              </span>
              <span className="text-xs text-slate-300/80 block leading-relaxed">
                Upload a protected image, enter your pass key, and recover your hidden data.
              </span>
            </div>
            <ArrowRight
              className="w-4 h-4 text-indigo-200 group-hover:translate-x-0.5 transition-transform shrink-0"
              aria-hidden="true"
            />
          </button>
        </div>
      </section>

      {/* Simple Recent Activity Preview + Link to Full History */}
      <section className="rounded-[24px] border vault-panel overflow-hidden">
        <div className="px-5 py-4 border-b border-white/10 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <GlassTile tone="orange" size="xs">
              <History className="w-3.5 h-3.5" strokeWidth={2} />
            </GlassTile>
            <h2 className="text-xs font-semibold uppercase tracking-[0.16em] text-slate-100">
              Recent Operations
            </h2>
          </div>

          <button
            type="button"
            onClick={() => onNavigate("history")}
            className="rounded-xl px-3 py-1.5 vault-glass-btn text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer"
          >
            <span>View Full History</span>
            <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        </div>

        {recentFive.length === 0 ? (
          <div className="px-6 py-10 text-center space-y-3">
            <p className="text-sm text-slate-300/80">
              No activity yet. Start by checking an image or hiding a secret.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-white/8">
            {recentFive.map((op) => {
              const tone =
                op.type === "Extract"
                  ? "indigo"
                  : op.type === "Embed"
                  ? "blue"
                  : "teal";

              return (
                <div
                  key={op.id}
                  className="px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 hover:bg-white/[0.04] transition-colors"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <GlassTile tone={tone} size="xs">
                      {op.type === "Extract" ? (
                        <Unlock className="w-3.5 h-3.5" strokeWidth={2} />
                      ) : op.type === "Embed" ? (
                        <Lock className="w-3.5 h-3.5" strokeWidth={2} />
                      ) : (
                        <ScanSearch className="w-3.5 h-3.5" strokeWidth={2} />
                      )}
                    </GlassTile>
                    <span className="text-sm font-semibold text-white whitespace-nowrap shrink-0">
                      {getHumanOpLabel(op.type)}
                    </span>
                    <span className="text-xs font-mono text-slate-300/75 truncate">
                      · {getHumanOpSummary(op)}
                    </span>
                  </div>
                  <span className="text-xs font-mono text-slate-300/75 tabular-nums pl-10 sm:pl-0 shrink-0">
                    {formatRelativeActivityTime(op.timestamp)}
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
