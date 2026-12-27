import { useMemo, useState } from "react";
import { ChevronDown, ChevronUp, History, Lock, ScanSearch, Search, Trash2, Unlock } from "lucide-react";
import type { AggregateStats, OperationRecord } from "../api/client";
import { GlassTile } from "../components/GlassTile";
import { formatBytes } from "../components/ImageDropzone";
import {
  formatRelativeActivityTime,
  getHumanOpLabel,
  getHumanOpModeLabel,
  getHumanOpSummary,
} from "../utils/formatHuman";

interface HistoryScreenProps {
  operations: OperationRecord[];
  stats: AggregateStats;
  onClearHistory: () => void;
  onQuickAction: (screen: "hide-secret" | "reveal-secret" | "image-analysis") => void;
}

type HistoryFilter = "All" | "Extract" | "Embed" | "Analyze";

export function HistoryScreen({
  operations,
  stats,
  onClearHistory,
  onQuickAction,
}: HistoryScreenProps) {
  const [filter, setFilter] = useState<HistoryFilter>("All");
  const [searchQuery, setSearchQuery] = useState("");
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const lastActivityLabel = useMemo(
    () => formatRelativeActivityTime(operations[0]?.timestamp),
    [operations]
  );

  const filteredOps = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return operations.filter((op) => {
      if (filter !== "All" && op.type !== filter) return false;
      if (!q) return true;
      return (
        op.filename.toLowerCase().includes(q) ||
        op.mode.toLowerCase().includes(q) ||
        getHumanOpLabel(op.type).toLowerCase().includes(q) ||
        (op.sha256 ?? "").toLowerCase().includes(q)
      );
    });
  }, [operations, filter, searchQuery]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-white/12 pb-5">
        <div className="flex items-center gap-4">
          <GlassTile tone="orange" size="lg">
            <History className="w-5 h-5" strokeWidth={2} />
          </GlassTile>
          <div className="space-y-1">
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-white">
              Activity History
            </h1>
            <p className="text-sm text-slate-300/80">
              Saved record of protected images, times keys or secrets were found, and image checks synced to your account.
            </p>
          </div>
        </div>

        {operations.length > 0 && (
          <button
            type="button"
            onClick={onClearHistory}
            className="rounded-xl px-4 py-2 vault-glass-btn text-xs font-medium inline-flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5 text-rose-300" aria-hidden="true" />
            <span>Clear History</span>
          </button>
        )}
      </div>

      {/* 3-Card Summary Row */}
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
          <p className="text-xs text-slate-300/80">
            Images locked with hidden secrets
          </p>
        </div>

        <div className="rounded-[24px] border vault-glass-accent-purple p-5 space-y-3">
          <div className="flex items-center justify-between gap-3">
            <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-200/85">
              Keys &amp; Secrets Found
            </span>
            <GlassTile tone="indigo" size="sm">
              <Unlock className="w-4 h-4" strokeWidth={2} />
            </GlassTile>
          </div>
          <div className="text-3xl sm:text-4xl font-mono font-bold text-white tabular-nums leading-none">
            {stats.extractCount}
          </div>
          <p className="text-xs text-slate-300/80">
            Number of times secrets were unlocked
          </p>
        </div>

        <div className="rounded-[24px] border vault-glass-accent-orange p-5 space-y-3">
          <div className="flex items-center justify-between gap-3">
            <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-200/85">
              Last Activity
            </span>
            <GlassTile tone="orange" size="sm">
              <History className="w-4 h-4" strokeWidth={2} />
            </GlassTile>
          </div>
          <div className="text-2xl sm:text-3xl font-mono font-bold text-white tabular-nums leading-tight">
            {lastActivityLabel}
          </div>
          <p className="text-xs text-slate-300/80">
            {stats.totalOperations} total saved {stats.totalOperations === 1 ? "entry" : "entries"}
          </p>
        </div>
      </div>

      {/* Filter & Search Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1 rounded-2xl border vault-panel p-1.5">
          {(
            [
              { id: "All", label: `All (${operations.length})` },
              { id: "Extract", label: `Secrets Found (${stats.extractCount})` },
              { id: "Embed", label: `Protected (${stats.embedCount})` },
              { id: "Analyze", label: `Checked (${stats.analyzeCount})` },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id)}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-medium transition-all whitespace-nowrap cursor-pointer ${
                filter === tab.id
                  ? "vault-glass-tab-active"
                  : "text-slate-200/80 hover:text-white hover:bg-white/8"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="relative w-full md:w-72">
          <Search
            className="w-3.5 h-3.5 text-slate-300/75 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Filter by file name or mode..."
            aria-label="Filter history"
            className="vault-glass-input w-full rounded-2xl pl-9 pr-3.5 py-2.5 text-xs placeholder:text-slate-400"
          />
        </div>
      </div>

      {/* Recent Operations Feed */}
      <section className="rounded-[24px] border vault-panel overflow-hidden">
        <div className="px-5 py-4 border-b border-white/10 flex items-center justify-between gap-3">
          <h2 className="text-xs font-semibold uppercase tracking-[0.16em] text-slate-100">
            Recent Operations
          </h2>
          <span className="text-xs font-mono text-slate-300/75 tabular-nums">
            Showing {filteredOps.length} of {operations.length}
          </span>
        </div>

        {filteredOps.length === 0 ? (
          <div className="px-6 py-14 text-center space-y-4">
            <div className="flex justify-center">
              <GlassTile tone="silver" size="lg">
                <History className="w-5 h-5" strokeWidth={1.8} />
              </GlassTile>
            </div>
            <p className="text-sm text-slate-200/85">
              {operations.length === 0
                ? "No saved activity yet. Check an image, hide a secret, or unlock a pass key to start building your history."
                : "No history entries match your current filter."}
            </p>
            {operations.length === 0 && (
              <div className="flex flex-wrap justify-center gap-2.5">
                <button
                  type="button"
                  onClick={() => onQuickAction("image-analysis")}
                  className="rounded-xl px-4 py-2 vault-glass-btn-teal text-xs font-semibold cursor-pointer"
                >
                  Analyze an Image
                </button>
                <button
                  type="button"
                  onClick={() => onQuickAction("hide-secret")}
                  className="rounded-xl px-4 py-2 vault-glass-btn-blue text-xs font-semibold cursor-pointer"
                >
                  Hide a Secret
                </button>
              </div>
            )}
          </div>
        ) : (
          <div className="divide-y divide-white/8">
            {filteredOps.map((op) => {
              const isExpanded = expandedId === op.id;
              const tone =
                op.type === "Extract"
                  ? "indigo"
                  : op.type === "Embed"
                  ? "blue"
                  : "teal";

              return (
                <div key={op.id} className="transition-colors hover:bg-white/[0.04]">
                  <button
                    type="button"
                    onClick={() => setExpandedId(isExpanded ? null : op.id)}
                    className="w-full px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-left cursor-pointer"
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
                        · {getHumanOpSummary(op)} · {op.filename}
                      </span>
                    </div>

                    <div className="flex items-center gap-3 pl-10 sm:pl-0 shrink-0">
                      <span className="text-xs font-mono text-slate-300/75 tabular-nums whitespace-nowrap">
                        {formatRelativeActivityTime(op.timestamp)}
                      </span>
                      {isExpanded ? (
                        <ChevronUp className="w-3.5 h-3.5 text-slate-300" aria-hidden="true" />
                      ) : (
                        <ChevronDown className="w-3.5 h-3.5 text-slate-300" aria-hidden="true" />
                      )}
                    </div>
                  </button>

                  {isExpanded && (
                    <div className="px-5 pb-4 pt-1">
                      <div className="rounded-2xl border vault-inset p-4 grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs font-mono tabular-nums">
                        <div>
                          <span className="block text-[10px] uppercase tracking-wider text-slate-400 font-sans">
                            File Name
                          </span>
                          <span className="mt-1 block text-white font-sans font-medium truncate">
                            {op.filename}
                          </span>
                        </div>
                        <div>
                          <span className="block text-[10px] uppercase tracking-wider text-slate-400 font-sans">
                            Method Used
                          </span>
                          <span className="mt-1 block text-sky-200 font-sans font-medium">
                            {getHumanOpModeLabel(op.mode)}
                          </span>
                        </div>
                        <div>
                          <span className="block text-[10px] uppercase tracking-wider text-slate-400 font-sans">
                            Image Size
                          </span>
                          <span className="mt-1 block text-slate-100">
                            {op.dimensions}
                          </span>
                        </div>
                        <div>
                          <span className="block text-[10px] uppercase tracking-wider text-slate-400 font-sans">
                            Data Size
                          </span>
                          <span className="mt-1 block text-slate-100">
                            {op.payloadBytes !== null ? formatBytes(op.payloadBytes) : "—"}
                          </span>
                        </div>
                        <div>
                          <span className="block text-[10px] uppercase tracking-wider text-slate-400 font-sans">
                            Quality / Score
                          </span>
                          <span className="mt-1 block text-emerald-300">
                            {op.psnrDb !== null
                              ? `${op.psnrDb} dB (Clean)`
                              : op.suitabilityScore !== null
                              ? `${op.suitabilityScore} / 100`
                              : "Verified"}
                          </span>
                        </div>
                        <div>
                          <span className="block text-[10px] uppercase tracking-wider text-slate-400 font-sans">
                            Time Taken
                          </span>
                          <span className="mt-1 block text-slate-100">
                            {op.durationMs} ms
                          </span>
                        </div>
                        <div className="col-span-2">
                          <span className="block text-[10px] uppercase tracking-wider text-slate-400 font-sans">
                            SHA-256 Verification Hash
                          </span>
                          <span className="mt-1 block text-slate-300/80 truncate">
                            {op.sha256 ?? "Not recorded"}
                          </span>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
