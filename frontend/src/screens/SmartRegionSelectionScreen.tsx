import { useEffect, useMemo, useState } from "react";
import { Check, Grid3X3, Lock, Shield, Sparkles } from "lucide-react";
import type { InspectResult, RegionBox, SpatialCell, StegoMode } from "../api/client";
import { GlassTile } from "../components/GlassTile";
import { formatBytes } from "../components/ImageDropzone";

interface SmartRegionSelectionScreenProps {
  coverFile: File | null;
  analysisResult: InspectResult | null;
  selectedMode: StegoMode;
  manualCellIndices: number[];
  onChangeSelection: (params: {
    mode: StegoMode;
    manualCellIndices: number[];
    regionBox: RegionBox | null;
  }) => void;
  onConfirmAndContinue: () => void;
  onGoToAnalysis: () => void;
  onLoadSample: () => void;
}

export function computeBoundingBoxForCells(
  cells: SpatialCell[],
  indices: number[]
): RegionBox | null {
  const chosen = cells.filter((c) => indices.includes(c.index));
  if (chosen.length === 0) return null;
  const minX = Math.min(...chosen.map((c) => c.x));
  const minY = Math.min(...chosen.map((c) => c.y));
  const maxX = Math.max(...chosen.map((c) => c.x + c.width));
  const maxY = Math.max(...chosen.map((c) => c.y + c.height));
  return {
    x: minX,
    y: minY,
    width: maxX - minX,
    height: maxY - minY,
  };
}

export function SmartRegionSelectionScreen({
  coverFile,
  analysisResult,
  selectedMode,
  manualCellIndices,
  onChangeSelection,
  onConfirmAndContinue,
  onGoToAnalysis,
  onLoadSample,
}: SmartRegionSelectionScreenProps) {
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [canvasLayer, setCanvasLayer] = useState<"normal" | "lsb">("normal");
  const [showGrid, setShowGrid] = useState(true);
  const [zoomPct, setZoomPct] = useState(100);
  const [inspectedIndex, setInspectedIndex] = useState<number>(0);

  useEffect(() => {
    if (!coverFile) {
      setPreviewUrl(null);
      return;
    }
    const url = URL.createObjectURL(coverFile);
    setPreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [coverFile]);

  const cells = analysisResult?.spatialGrid ?? [];
  const aiRec = analysisResult?.aiRecommendation ?? null;
  const isManualMode = selectedMode === "manual";
  const isAiSpotMode = selectedMode === "ai_spot";

  useEffect(() => {
    if (cells.length === 0) return;
    const best = cells.reduce((acc, c) =>
      c.suitabilityScore > acc.suitabilityScore ? c : acc
    );
    setInspectedIndex(best.index);
  }, [analysisResult]);

  const inspectedCell: SpatialCell | null =
    cells.find((c) => c.index === inspectedIndex) ?? cells[0] ?? null;

  const activeCells = useMemo(() => {
    if (isManualMode) {
      return cells.filter((c) => manualCellIndices.includes(c.index));
    }
    if (isAiSpotMode && aiRec) {
      return cells.filter((c) => aiRec.cellIds.includes(c.id));
    }
    return cells.filter((c) => c.classification === "REC");
  }, [cells, isManualMode, isAiSpotMode, manualCellIndices, aiRec]);

  const activeSafeCapacity = useMemo(() => {
    if (isAiSpotMode && aiRec) {
      return aiRec.safeCapacityBytes;
    }
    if (isManualMode) {
      const box = computeBoundingBoxForCells(cells, manualCellIndices);
      if (!box) return 0;
      return Math.max(0, Math.floor((box.width * box.height * 3) / 8) - 9);
    }
    if (selectedMode === "adaptive" || selectedMode === "lsb") {
      return analysisResult?.imageInfo.safeCapacityBytes ?? 0;
    }
    return analysisResult?.recommendedCapacityBytes ?? 0;
  }, [isAiSpotMode, aiRec, isManualMode, selectedMode, cells, manualCellIndices, analysisResult]);

  const activeBox = useMemo(() => {
    if (isAiSpotMode && aiRec) return aiRec.box;
    if (!isManualMode) return null;
    return computeBoundingBoxForCells(cells, manualCellIndices);
  }, [isAiSpotMode, aiRec, isManualMode, cells, manualCellIndices]);

  const handleCellClick = (cell: SpatialCell) => {
    setInspectedIndex(cell.index);
    if (!isManualMode) {
      return;
    }
    const exists = manualCellIndices.includes(cell.index);
    const nextIndices = exists
      ? manualCellIndices.filter((i) => i !== cell.index)
      : [...manualCellIndices, cell.index];
    onChangeSelection({
      mode: "manual",
      manualCellIndices: nextIndices,
      regionBox: computeBoundingBoxForCells(cells, nextIndices),
    });
  };

  const handleSwitchMode = (mode: "ai_spot" | "adaptive" | "recommended" | "manual") => {
    if (mode === "manual") {
      const seed =
        manualCellIndices.length > 0
          ? manualCellIndices
          : aiRec
          ? cells.filter((c) => aiRec.cellIds.includes(c.id)).map((c) => c.index)
          : inspectedCell
          ? [inspectedCell.index]
          : [];
      onChangeSelection({
        mode: "manual",
        manualCellIndices: seed,
        regionBox: computeBoundingBoxForCells(cells, seed),
      });
    } else if (mode === "ai_spot") {
      onChangeSelection({
        mode: "ai_spot",
        manualCellIndices,
        regionBox: aiRec?.box ?? null,
      });
    } else {
      onChangeSelection({
        mode,
        manualCellIndices,
        regionBox: null,
      });
    }
  };

  const handlePickAlternative = (cellIds: string[], box: RegionBox) => {
    const idx = cells.filter((c) => cellIds.includes(c.id)).map((c) => c.index);
    onChangeSelection({
      mode: "manual",
      manualCellIndices: idx,
      regionBox: box,
    });
  };

  if (!analysisResult || !coverFile) {
    return (
      <div className="rounded-[26px] border vault-panel p-10 text-center space-y-4">
        <div className="flex justify-center">
          <GlassTile tone="purple" size="lg">
            <Grid3X3 className="w-5 h-5" strokeWidth={2} />
          </GlassTile>
        </div>
        <h1 className="text-xl font-bold text-white">No Image Loaded Yet</h1>
        <p className="text-sm text-slate-300/80 max-w-md mx-auto">
          Upload an image first so the AI can scan it and point out the safest region to hide your data.
        </p>
        <div className="flex flex-wrap justify-center gap-3 pt-2">
          <button
            type="button"
            onClick={onGoToAnalysis}
            className="rounded-xl px-4 py-2.5 vault-glass-btn-purple text-sm font-semibold cursor-pointer"
          >
            Analyze an Image
          </button>
          <button
            type="button"
            onClick={onLoadSample}
            className="rounded-xl px-4 py-2.5 vault-glass-btn text-sm font-medium cursor-pointer"
          >
            Try Sample Photo
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 border-b border-white/12 pb-5">
        <div className="flex items-center gap-4">
          <GlassTile tone="purple" size="lg">
            <Sparkles className="w-5 h-5" strokeWidth={2} />
          </GlassTile>
          <div className="space-y-1">
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-white">
              AI Hiding Spot Finder
            </h1>
            <p className="text-sm text-slate-300/80">
              See where AI recommends hiding your secret or switch between Normal and LSB pixel view.
            </p>
          </div>
        </div>

        <div className="rounded-2xl border vault-glass-accent-green px-3.5 py-2 flex items-center gap-2 text-xs font-mono tabular-nums shrink-0 text-emerald-200">
          <Shield className="w-4 h-4 text-emerald-300" aria-hidden="true" />
          <span className="font-sans text-slate-200">Safe Space:</span>
          <span className="font-semibold text-white">{formatBytes(activeSafeCapacity)}</span>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Interactive Map Canvas (Normal or LSB) */}
        <div className="lg:col-span-8 rounded-[24px] border vault-panel p-4 sm:p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-3">
            <div className="inline-flex items-center rounded-2xl border vault-inset p-1 gap-0.5">
              <button
                type="button"
                onClick={() => setCanvasLayer("normal")}
                className={`px-3 py-1 rounded-xl text-xs font-medium transition-all cursor-pointer ${
                  canvasLayer === "normal"
                    ? "vault-glass-tab-active"
                    : "text-slate-300/80 hover:text-white"
                }`}
              >
                Normal View
              </button>
              <button
                type="button"
                onClick={() => setCanvasLayer("lsb")}
                className={`px-3 py-1 rounded-xl text-xs font-medium transition-all cursor-pointer ${
                  canvasLayer === "lsb"
                    ? "vault-glass-tab-active"
                    : "text-slate-300/80 hover:text-white"
                }`}
              >
                LSB View
              </button>
            </div>

            <div className="flex items-center gap-2">
              <button
                id="toggle-grid-btn"
                type="button"
                onClick={() => setShowGrid((prev) => !prev)}
                className={`rounded-xl px-3 py-1.5 text-xs font-medium transition-all cursor-pointer flex items-center gap-1.5 ${
                  showGrid
                    ? "vault-glass-tab-purple-active"
                    : "vault-glass-btn"
                }`}
              >
                <Grid3X3 className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{showGrid ? "Hide Grid" : "Show Grid"}</span>
              </button>

              <div className="flex items-center rounded-xl border vault-inset font-mono text-xs tabular-nums overflow-hidden">
                <button
                  id="zoom-out-btn"
                  type="button"
                  aria-label="Zoom out"
                  onClick={() => setZoomPct((z) => Math.max(75, z - 25))}
                  className="px-2.5 py-1.5 text-slate-300 hover:text-white hover:bg-white/8 cursor-pointer"
                >
                  −
                </button>
                <span className="px-2.5 py-1.5 text-white border-x border-white/10">
                  {zoomPct}%
                </span>
                <button
                  id="zoom-in-btn"
                  type="button"
                  aria-label="Zoom in"
                  onClick={() => setZoomPct((z) => Math.min(175, z + 25))}
                  className="px-2.5 py-1.5 text-slate-300 hover:text-white hover:bg-white/8 cursor-pointer"
                >
                  +
                </button>
              </div>
            </div>
          </div>

          {/* Canvas Viewport */}
          <div className="rounded-2xl border vault-inset overflow-auto max-h-[520px] p-2">
            <div
              className="relative mx-auto overflow-hidden select-none rounded-xl"
              style={{
                width: `${zoomPct}%`,
                maxWidth: zoomPct <= 100 ? "100%" : "none",
                aspectRatio: `${analysisResult.imageInfo.width} / ${analysisResult.imageInfo.height}`,
              }}
            >
              {(canvasLayer === "normal" ? previewUrl : analysisResult.lsbMapDataUrl) && (
                <img
                  src={
                    canvasLayer === "normal"
                      ? previewUrl ?? analysisResult.lsbMapDataUrl
                      : analysisResult.lsbMapDataUrl
                  }
                  alt={coverFile.name}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-fill block"
                />
              )}

              {/* AI Spot Highlight Frame */}
              {aiRec && (
                <div
                  aria-hidden="true"
                  className={`pointer-events-none absolute border-2 rounded-sm z-20 ${
                    isAiSpotMode
                      ? "border-lime-400 bg-lime-400/15"
                      : "border-lime-400/70 border-dashed"
                  }`}
                  style={{
                    left: `${(aiRec.box.x / analysisResult.imageInfo.width) * 100}%`,
                    top: `${(aiRec.box.y / analysisResult.imageInfo.height) * 100}%`,
                    width: `${(aiRec.box.width / analysisResult.imageInfo.width) * 100}%`,
                    height: `${(aiRec.box.height / analysisResult.imageInfo.height) * 100}%`,
                  }}
                >
                  <span className="inline-block bg-lime-400 text-slate-950 text-[10px] font-semibold px-2 py-0.5 rounded-br leading-none">
                    AI Pick · {aiRec.locationLabel}
                  </span>
                </div>
              )}

              {/* Active Custom Bounding Box Overlay */}
              {isManualMode && activeBox && (
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute border-2 border-dashed border-violet-400 bg-violet-500/15 z-20"
                  style={{
                    left: `${(activeBox.x / analysisResult.imageInfo.width) * 100}%`,
                    top: `${(activeBox.y / analysisResult.imageInfo.height) * 100}%`,
                    width: `${(activeBox.width / analysisResult.imageInfo.width) * 100}%`,
                    height: `${(activeBox.height / analysisResult.imageInfo.height) * 100}%`,
                  }}
                />
              )}

              {/* 8x6 Grid Overlay */}
              {showGrid && (
                <div
                  id="spatial-grid"
                  className="absolute inset-0 grid grid-cols-8 grid-rows-6 z-10"
                >
                  {cells.map((cell) => {
                    const isInspected = cell.index === inspectedIndex;
                    const isManualSelected = manualCellIndices.includes(cell.index);
                    const isAiCell = aiRec?.cellIds.includes(cell.id) ?? false;
                    const isSelected = isManualMode
                      ? isManualSelected
                      : isAiSpotMode
                      ? isAiCell
                      : cell.classification === "REC";

                    return (
                      <button
                        key={cell.id}
                        type="button"
                        onClick={() => handleCellClick(cell)}
                        title={`Zone ${cell.id} · Score ${cell.suitabilityScore}/100`}
                        className={`relative border border-white/15 flex flex-col justify-between p-1 text-left transition-colors cursor-pointer ${
                          isManualMode && isManualSelected
                            ? "bg-violet-500/25 hover:bg-violet-500/35"
                            : isAiSpotMode && isAiCell
                            ? "bg-lime-400/20 hover:bg-lime-400/30"
                            : isSelected
                            ? "bg-blue-500/20 hover:bg-blue-500/30"
                            : cell.classification === "AVOID"
                            ? "bg-red-950/30 hover:bg-red-900/35"
                            : "bg-transparent hover:bg-white/10"
                        } ${isInspected ? "ring-2 ring-inset ring-white" : ""}`}
                      >
                        <span className="rounded-md text-[9px] font-mono text-white/95 bg-black/55 backdrop-blur-sm px-1 leading-tight w-fit">
                          {cell.suitabilityScore}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          <div className="rounded-2xl border vault-inset px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-300/80">
            <span>
              {isManualMode
                ? "Click any squares on the image to customize your hiding area."
                : "Brighter lime outline shows where AI recommends hiding your secret."}
            </span>
            <span className="font-mono text-white tabular-nums">
              {activeCells.length} / 48 zones active
            </span>
          </div>
        </div>

        {/* Right: AI Recommendation + Simple Mode Picker */}
        <div className="lg:col-span-4 space-y-4">
          {/* 1. AI Recommendation Card */}
          {aiRec && (
            <div className="rounded-[24px] border vault-glass-accent-green p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="flex items-center gap-2.5 text-xs font-semibold text-emerald-200">
                  <GlassTile tone="green" size="xs">
                    <Sparkles className="w-3.5 h-3.5" strokeWidth={2} />
                  </GlassTile>
                  <span>AI Top Recommendation</span>
                </span>
                <span className="text-xs font-mono text-emerald-200 tabular-nums">
                  {aiRec.suitabilityScore}/100
                </span>
              </div>

              <div>
                <h2 className="text-base font-bold text-white">{aiRec.locationLabel}</h2>
                <p className="text-xs text-slate-200/85 mt-1 leading-relaxed">{aiRec.reason}</p>
              </div>

              <div className="flex items-center justify-between text-xs font-mono text-slate-200 rounded-2xl border vault-inset px-3 py-2 tabular-nums">
                <span>Holds up to {formatBytes(aiRec.safeCapacityBytes)}</span>
                <button
                  type="button"
                  onClick={() => handleSwitchMode("ai_spot")}
                  className="text-emerald-300 hover:text-emerald-200 font-sans font-semibold cursor-pointer inline-flex items-center gap-1"
                >
                  {isAiSpotMode && <Check className="w-3.5 h-3.5" aria-hidden="true" />}
                  <span>{isAiSpotMode ? "Selected" : "Select AI Spot"}</span>
                </button>
              </div>

              {aiRec.alternatives.length > 0 && (
                <div className="space-y-1.5 pt-1">
                  <span className="text-[11px] font-medium text-slate-300/80 block">
                    Other good spots on this image:
                  </span>
                  <div className="space-y-1.5">
                    {aiRec.alternatives.map((alt) => (
                      <button
                        key={alt.locationLabel}
                        type="button"
                        onClick={() => handlePickAlternative(alt.cellIds, alt.box)}
                        className="w-full rounded-2xl border vault-inset hover:border-white/25 px-3 py-2 text-left flex items-center justify-between gap-2 text-xs transition-colors cursor-pointer"
                      >
                        <span className="text-slate-100 font-medium truncate">
                          {alt.locationLabel}
                        </span>
                        <span className="font-mono text-slate-300/80 shrink-0 tabular-nums">
                          {alt.suitabilityScore}/100 · {formatBytes(alt.safeCapacityBytes)}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* 2. Inspected Zone Quick Info */}
          {inspectedCell && (
            <div className="rounded-[24px] border vault-panel p-4 space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-white">
                  Clicked Zone: {inspectedCell.id}
                </span>
                <span className="text-xs font-mono text-sky-300 tabular-nums">
                  {inspectedCell.suitabilityScore}/100 detail
                </span>
              </div>
              <div className="flex items-center justify-between text-xs text-slate-300/80 font-mono tabular-nums">
                <span>Fits {formatBytes(inspectedCell.capacityBytes)}</span>
                <span>
                  X:{inspectedCell.x}, Y:{inspectedCell.y} ({inspectedCell.width}×{inspectedCell.height}px)
                </span>
              </div>
            </div>
          )}

          {/* 3. How to Hide + Continue CTA */}
          <div className="rounded-[24px] border vault-panel p-4 space-y-3">
            <span className="block text-xs font-semibold uppercase tracking-[0.14em] text-slate-200/85">
              Choose Placement Method
            </span>
            <div className="grid grid-cols-2 gap-2">
              {(
                [
                  { id: "ai_spot", label: "AI Best Spot" },
                  { id: "adaptive", label: "Smart Full Image" },
                  { id: "recommended", label: "Textured Areas" },
                  { id: "manual", label: "Custom Box" },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => handleSwitchMode(opt.id)}
                  className={`rounded-xl px-3 py-2 text-xs font-medium transition-all cursor-pointer ${
                    selectedMode === opt.id
                      ? "vault-glass-tab-purple-active"
                      : "vault-glass-btn"
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            {isManualMode && activeBox && (
              <div className="rounded-xl border border-violet-400/30 vault-inset px-3 py-2 text-[11px] font-mono text-violet-200 tabular-nums">
                Custom Box: X={activeBox.x}, Y={activeBox.y}, {activeBox.width}×{activeBox.height}px
              </div>
            )}

            <button
              type="button"
              disabled={isManualMode && !activeBox}
              onClick={onConfirmAndContinue}
              className="w-full rounded-xl py-2.5 px-4 vault-glass-btn-blue disabled:opacity-40 disabled:cursor-not-allowed text-xs sm:text-sm font-semibold flex items-center justify-center gap-2 cursor-pointer"
            >
              <Lock className="w-4 h-4" aria-hidden="true" />
              <span>Use This Spot &amp; Hide Secret</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
