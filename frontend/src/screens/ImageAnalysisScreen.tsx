import { useEffect, useState } from "react";
import { AlertCircle, ArrowRight, Loader2, Radar, RotateCcw, ScanSearch, Sparkles } from "lucide-react";
import type { InspectResult } from "../api/client";
import { GlassTile } from "../components/GlassTile";
import { formatBytes, ImageDropzone } from "../components/ImageDropzone";
import { NormalVsLsbViewer } from "../components/NormalVsLsbViewer";

interface ImageAnalysisScreenProps {
  coverFile: File | null;
  analysisResult: InspectResult | null;
  isAnalyzing: boolean;
  error: string | null;
  onSelectFile: (file: File | null) => void;
  onValidationError: (msg: string | null) => void;
  onResetSample: () => void;
  onRetryAnalysis: () => void;
  onProceedToRegions: () => void;
  onProceedToHide: () => void;
  onUseAiSpotAndHide: () => void;
}

export function ImageAnalysisScreen({
  coverFile,
  analysisResult,
  isAnalyzing,
  error,
  onSelectFile,
  onValidationError,
  onResetSample,
  onRetryAnalysis,
  onProceedToRegions,
  onProceedToHide,
  onUseAiSpotAndHide,
}: ImageAnalysisScreenProps) {
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [pixelZoom, setPixelZoom] = useState<"fit" | "1:1">("fit");
  const [showAiSpotBox, setShowAiSpotBox] = useState(true);

  useEffect(() => {
    if (!coverFile) {
      setPreviewUrl(null);
      return;
    }
    const url = URL.createObjectURL(coverFile);
    setPreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [coverFile]);

  const info = analysisResult?.imageInfo;
  const aiRec = analysisResult?.aiRecommendation;
  const safeRatio =
    info && info.capacityBytes > 0
      ? Math.round((info.safeCapacityBytes / info.capacityBytes) * 100)
      : 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 border-b border-white/12 pb-5">
        <div className="flex items-center gap-4">
          <GlassTile tone="teal" size="lg">
            <ScanSearch className="w-5 h-5" strokeWidth={2} />
          </GlassTile>
          <div className="space-y-1">
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-white">
              Analyze Image &amp; LSB View
            </h1>
            <p className="text-sm text-slate-300/80">
              Inspect your image in Normal or LSB view and let AI find the safest hiding spot.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={onResetSample}
            className="rounded-xl px-4 py-2 vault-glass-btn text-xs sm:text-sm font-medium whitespace-nowrap inline-flex items-center gap-2 cursor-pointer"
          >
            <RotateCcw className="w-4 h-4 text-cyan-200" aria-hidden="true" />
            <span>Try Sample Photo</span>
          </button>
          <button
            type="button"
            disabled={!analysisResult || isAnalyzing}
            onClick={onProceedToHide}
            className="rounded-xl px-4 py-2 vault-glass-btn disabled:opacity-40 disabled:cursor-not-allowed text-xs sm:text-sm font-medium whitespace-nowrap cursor-pointer"
          >
            Skip to Hide Secret
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Upload + Normal vs LSB Viewer */}
        <div className="lg:col-span-6 rounded-[24px] border vault-panel p-5 space-y-5">
          <ImageDropzone
            dropzoneId="dropzone"
            inputId="cover-file-input"
            label="Choose Your Image (PNG, BMP, or TIFF)"
            file={coverFile}
            onFileSelect={onSelectFile}
            onValidationError={onValidationError}
            onResetSample={onResetSample}
          />

          {error && (
            <div
              role="alert"
              className="rounded-2xl border border-rose-400/35 bg-rose-500/15 backdrop-blur-md px-3.5 py-3 text-xs text-rose-100 flex items-center justify-between gap-3"
            >
              <div className="flex items-start gap-2.5">
                <AlertCircle
                  className="w-4 h-4 text-rose-300 shrink-0 mt-0.5"
                  aria-hidden="true"
                />
                <span>{error}</span>
              </div>
              {coverFile && (
                <button
                  type="button"
                  onClick={onRetryAnalysis}
                  className="rounded-xl px-2.5 py-1 vault-glass-btn text-xs font-medium shrink-0 cursor-pointer"
                >
                  Retry
                </button>
              )}
            </div>
          )}

          {isAnalyzing && (
            <div className="rounded-2xl border border-cyan-300/30 bg-cyan-500/12 backdrop-blur-md px-4 py-3 flex items-center gap-3 text-xs text-cyan-100">
              <Loader2
                className="w-4 h-4 text-cyan-300 animate-spin shrink-0"
                aria-hidden="true"
              />
              <span>Scanning pixels, building LSB view, and finding the best AI hiding spot...</span>
            </div>
          )}

          {!analysisResult ? (
            <div className="rounded-2xl border vault-inset px-6 py-16 text-center space-y-3">
              <div className="flex justify-center">
                <GlassTile tone="teal" size="lg">
                  <Radar className="w-5 h-5" strokeWidth={2} />
                </GlassTile>
              </div>
              <p className="text-sm font-medium text-white">
                Upload an image above to inspect Normal vs LSB views
              </p>
              <p className="text-xs text-slate-300/75 max-w-md mx-auto leading-relaxed">
                Supports lossless PNG, BMP, and TIFF up to 32 MB. JPEG is blocked because its compression erases hidden data.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-medium text-slate-200">
                  Compare Normal &amp; LSB Pixel Layer
                </span>

                <div className="flex items-center gap-2">
                  {aiRec && (
                    <button
                      type="button"
                      onClick={() => setShowAiSpotBox((v) => !v)}
                      className={`rounded-xl px-2.5 py-1 text-[11px] font-medium transition-all cursor-pointer ${
                        showAiSpotBox
                          ? "vault-glass-tab-purple-active"
                          : "vault-glass-btn"
                      }`}
                    >
                      {showAiSpotBox ? "AI Spot: Shown" : "Show AI Spot"}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() =>
                      setPixelZoom((prev) => (prev === "fit" ? "1:1" : "fit"))
                    }
                    className="rounded-xl px-2.5 py-1 vault-glass-btn text-[11px] font-medium cursor-pointer"
                  >
                    {pixelZoom === "1:1" ? "1:1 Pixel" : "Fit View"}
                  </button>
                </div>
              </div>

              <NormalVsLsbViewer
                normalSrc={previewUrl}
                lsbSrc={analysisResult.lsbMapDataUrl}
                extraSrc={analysisResult.textureMapDataUrl}
                extraLabel="Detail Map"
                alt={coverFile?.name ?? "Uploaded image"}
                imageWidth={info?.width}
                imageHeight={info?.height}
                highlightBox={showAiSpotBox ? aiRec?.box : null}
                highlightLabel={aiRec ? `AI Pick: ${aiRec.locationLabel}` : "AI Best Spot"}
                pixelZoom={pixelZoom}
                defaultLayer="split"
              />

              {info && (
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono rounded-2xl border vault-inset px-3.5 py-2.5 tabular-nums">
                  <span className="text-white font-sans truncate max-w-[260px]">
                    {coverFile?.name ?? "image.png"}
                  </span>
                  <span className="text-emerald-300 font-sans">
                    {info.width}×{info.height} · Lossless {info.format}
                  </span>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Right: AI Recommended Spot + Plain-English Details */}
        <div className="lg:col-span-6 space-y-4">
          {!analysisResult || !info ? (
            <div className="rounded-[24px] border vault-panel p-8 text-center space-y-3">
              <div className="flex justify-center">
                <GlassTile tone="silver" size="md">
                  <Sparkles className="w-4 h-4" strokeWidth={2} />
                </GlassTile>
              </div>
              <span className="text-xs font-semibold uppercase tracking-[0.14em] text-slate-300/80 block">
                Waiting for Image
              </span>
              <p className="text-sm text-slate-300/80 leading-relaxed">
                Pick a PNG, BMP, or TIFF file on the left (or click{" "}
                <strong className="text-white">Try Sample Photo</strong>) to see its LSB layer, storage capacity, and the exact spot AI recommends.
              </p>
            </div>
          ) : (
            <>
              {/* 1. AI Recommended Spot Card */}
              {aiRec && (
                <div className="rounded-[24px] border vault-glass-accent-green p-5 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-3 text-emerald-200 text-xs font-semibold">
                      <GlassTile tone="green" size="xs">
                        <Sparkles className="w-3.5 h-3.5" strokeWidth={2} />
                      </GlassTile>
                      <span>AI Recommended Hiding Spot</span>
                    </div>
                    <span className="text-xs font-mono text-emerald-200 tabular-nums">
                      Stealth Score: {aiRec.suitabilityScore} / 100
                    </span>
                  </div>

                  <div className="space-y-1">
                    <h2 className="text-lg font-bold text-white">
                      {aiRec.locationLabel}
                    </h2>
                    <p className="text-xs text-slate-200/85 leading-relaxed">
                      {aiRec.reason}
                    </p>
                  </div>

                  <div className="grid grid-cols-2 gap-3 rounded-2xl border vault-inset p-3 text-xs font-mono tabular-nums">
                    <div>
                      <span className="block text-[10px] font-sans uppercase tracking-wider text-slate-400">
                        Recommended Space
                      </span>
                      <span className="mt-0.5 block text-sm font-semibold text-emerald-300">
                        {formatBytes(aiRec.safeCapacityBytes)} safe
                      </span>
                    </div>
                    <div>
                      <span className="block text-[10px] font-sans uppercase tracking-wider text-slate-400">
                        Spot Area (px)
                      </span>
                      <span className="mt-0.5 block text-xs text-slate-100">
                        X:{aiRec.box.x}, Y:{aiRec.box.y} · {aiRec.box.width}×{aiRec.box.height}
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-col sm:flex-row gap-2.5">
                    <button
                      type="button"
                      onClick={onUseAiSpotAndHide}
                      className="flex-1 rounded-xl py-2.5 px-4 vault-glass-btn-blue text-xs sm:text-sm font-semibold flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <span>Use AI Spot &amp; Hide Secret</span>
                      <ArrowRight className="w-4 h-4" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={onProceedToRegions}
                      className="rounded-xl py-2.5 px-4 vault-glass-btn text-xs sm:text-sm font-medium cursor-pointer"
                    >
                      Explore All Spots
                    </button>
                  </div>
                </div>
              )}

              {/* 2. Storage Capacity Card */}
              <div className="rounded-[24px] border vault-glass-accent-blue p-5 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold uppercase tracking-[0.14em] text-slate-200/85">
                    How Much Can This Image Hide?
                  </span>
                  <span className="text-xs font-medium text-emerald-300">
                    {analysisResult.analysisStatus === "Optimal"
                      ? "Great Cover"
                      : analysisResult.analysisStatus === "Moderate"
                      ? "Good Cover"
                      : "Smooth Cover"}
                  </span>
                </div>
                <div className="text-2xl sm:text-3xl font-mono font-bold text-white tabular-nums">
                  {formatBytes(info.safeCapacityBytes)}{" "}
                  <span className="text-sm font-sans font-normal text-slate-300/80">
                    recommended ({formatBytes(info.capacityBytes)} max)
                  </span>
                </div>
                <div className="h-2.5 w-full rounded-full vault-inset border overflow-hidden">
                  <div
                    className="h-full rounded-full vault-glass-bar-blue"
                    style={{ width: `${safeRatio}%` }}
                  />
                </div>
                <p className="text-xs text-slate-300/80">
                  Plenty of room for pass keys, notes, or small confidential images without changing how the photo looks.
                </p>
              </div>

              {/* 3. Simple Quality Breakdown */}
              <div className="rounded-[24px] border vault-panel p-5 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold uppercase tracking-[0.14em] text-slate-200/85">
                    Image Detail Breakdown
                  </span>
                  <span className="text-xs font-mono text-slate-300/80 tabular-nums">
                    {analysisResult.meanSuitabilityScore}/100 overall
                  </span>
                </div>

                <div className="space-y-2.5 text-xs font-mono tabular-nums">
                  <div className="space-y-1">
                    <div className="flex justify-between font-sans">
                      <span className="text-slate-100">Natural Texture &amp; Edges</span>
                      <span className="text-sky-300 font-semibold">
                        {analysisResult.edgeDensityPct}%
                      </span>
                    </div>
                    <div className="h-2.5 w-full rounded-full vault-inset border overflow-hidden">
                      <div
                        className="h-full rounded-full vault-glass-bar-blue"
                        style={{
                          width: `${Math.min(100, analysisResult.edgeDensityPct)}%`,
                        }}
                      />
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-white/10 text-xs text-slate-300/80 font-sans">
                    <span>
                      LSB Bit Balance: R {analysisResult.lsbParity.rOnesPct}% · G{" "}
                      {analysisResult.lsbParity.gOnesPct}% · B{" "}
                      {analysisResult.lsbParity.bOnesPct}%
                    </span>
                    <span
                      className={
                        analysisResult.vaultHeader.detected
                          ? "text-sky-300 font-semibold"
                          : "text-slate-300/75"
                      }
                    >
                      {analysisResult.vaultHeader.detected
                        ? "Hidden data detected"
                        : "No hidden data found"}
                    </span>
                  </div>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
