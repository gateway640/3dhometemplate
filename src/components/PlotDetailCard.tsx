"use client";

import { useMemo, useState } from "react";
import {
  Calculator,
  ChevronLeft,
  ChevronRight,
  Compass,
  GitCompareArrows,
  Share2,
  X,
} from "lucide-react";
import { KUBERA_PLOTS, PLOT_MAP } from "@/data/kuberaLayout";
import {
  formatINR,
  getEffectivePlotStatus,
  useKuberaStore,
} from "@/store/useKuberaStore";

export function PlotDetailCard() {
  const selectedPlotId = useKuberaStore((s) => s.selectedPlotId);
  const selectPlot = useKuberaStore((s) => s.selectPlot);
  const statuses = useKuberaStore((s) => s.statuses);
  const localOverrides = useKuberaStore((s) => s.localOverrides);
  const realtorMode = useKuberaStore((s) => s.realtorMode);
  const togglePlotStatusLocal = useKuberaStore((s) => s.togglePlotStatusLocal);
  const comparedPlotIds = useKuberaStore((s) => s.comparedPlotIds);
  const toggleComparePlot = useKuberaStore((s) => s.toggleComparePlot);
  const setShowCompareBar = useKuberaStore((s) => s.setShowCompareBar);
  const showToast = useKuberaStore((s) => s.showToast);

  const [showEmi, setShowEmi] = useState(false);
  const [downPct, setDownPct] = useState(25);
  const [tenureYr, setTenureYr] = useState(10);
  const [interestPct, setInterestPct] = useState(8.9);

  const plot = selectedPlotId ? PLOT_MAP[selectedPlotId] : null;
  const status = plot
    ? getEffectivePlotStatus(plot.id, statuses, localOverrides)
    : "sold";

  const idx = useMemo(
    () => (plot ? KUBERA_PLOTS.findIndex((p) => p.id === plot.id) : -1),
    [plot]
  );

  if (!plot) return null;

  const totalPrice = Math.round(plot.areaSqYd * plot.ratePerSqYd);
  const isCompared = comparedPlotIds.includes(plot.id);

  // EMI calculation
  const downAmount = (totalPrice * downPct) / 100;
  const principal = Math.max(0, totalPrice - downAmount);
  const monthlyRate = interestPct / 12 / 100;
  const months = tenureYr * 12;
  const emi =
    monthlyRate > 0
      ? (principal * monthlyRate * Math.pow(1 + monthlyRate, months)) /
        (Math.pow(1 + monthlyRate, months) - 1)
      : principal / Math.max(1, months);
  const stampDutyEst = Math.round(totalPrice * 0.075); // ~7.5% Andhra registration estimate

  const shareUrl = (() => {
    const base =
      process.env.NEXT_PUBLIC_SITE_URL?.trim() ||
      (typeof window !== "undefined" ? window.location.origin : "");
    return `${base}/#plot-${encodeURIComponent(plot.id)}`;
  })();

  const handleShare = () => {
    const text = `Kubera · Gomatha Realtors — Plot ${plot.id} (${status.toUpperCase()})\nArea: ${plot.areaSqYd.toFixed(
      2
    )} sq yd · Size: ${plot.sizeLabel}\nFacing: ${plot.facing} · Price: ${formatINR(
      totalPrice
    )}\nExplore in 3D: ${shareUrl}`;
    const waNumber = process.env.NEXT_PUBLIC_CONTACT_WHATSAPP?.replace(/\D/g, "") || "";
    const waUrl = waNumber
      ? `https://wa.me/${waNumber}?text=${encodeURIComponent(text)}`
      : `https://wa.me/?text=${encodeURIComponent(text)}`;
    window.open(waUrl, "_blank", "noopener,noreferrer");
  };

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      showToast(`Direct 3D link copied for Plot ${plot.id}`, "success");
    } catch {
      showToast(shareUrl, "info");
    }
  };

  const cyclePlot = (dir: -1 | 1) => {
    if (idx < 0) return;
    const nextIdx = (idx + dir + KUBERA_PLOTS.length) % KUBERA_PLOTS.length;
    selectPlot(KUBERA_PLOTS[nextIdx].id, true);
  };

  return (
    <aside className="fixed z-30 right-2.5 bottom-3 top-auto md:top-[68px] xl:top-[64px] md:bottom-auto w-[calc(100vw-20px)] sm:w-[348px] max-h-[68vh] md:max-h-[calc(100vh-84px)] glass-panel-strong rounded-2xl flex flex-col overflow-hidden">
      {/* Header */}
      <div className="px-4 pt-3.5 pb-3 border-b border-white/10">
        <div className="flex items-center justify-between text-[10px] font-bold tracking-[0.14em] text-slate-400 uppercase mb-1.5">
          <span>Gomatha Realtors · Kubera</span>
          <div className="flex items-center gap-0.5">
            <button
              onClick={() => cyclePlot(-1)}
              title="Previous plot (←)"
              className="rounded-lg p-1 text-slate-300 hover:bg-white/10 hover:text-white transition cursor-pointer"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
            </button>
            <button
              onClick={() => cyclePlot(1)}
              title="Next plot (→)"
              className="rounded-lg p-1 text-slate-300 hover:bg-white/10 hover:text-white transition cursor-pointer"
            >
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
            <button
              onClick={() => selectPlot(null)}
              aria-label="Close plot details"
              title="Close (Esc)"
              className="rounded-lg p-1 text-slate-300 hover:bg-white/10 hover:text-white transition cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          <h2 className="font-[family-name:var(--font-space-grotesk)] font-extrabold text-3xl leading-none text-white">
            {plot.id}
          </h2>
          <button
            onClick={() => {
              if (realtorMode) {
                togglePlotStatusLocal(plot.id);
              } else {
                showToast("Enable Realtor Live Edit inside Scene panel to toggle status", "info");
              }
            }}
            title={
              realtorMode
                ? "Click to toggle Available ↔ Sold in real time"
                : "Live plot status"
            }
            className={`px-2.5 py-0.5 rounded-full text-[10.5px] font-extrabold tracking-wider uppercase border transition ${
              status === "available"
                ? "border-emerald-400/60 bg-emerald-500/18 text-emerald-300"
                : "border-rose-400/60 bg-rose-500/18 text-rose-300"
            } ${realtorMode ? "cursor-pointer hover:scale-105 ring-1 ring-amber-400/50" : "cursor-default"}`}
          >
            {status}
            {realtorMode && " ↻"}
          </button>
        </div>

        {/* Facing & Kind Badges */}
        <div className="flex flex-wrap items-center gap-1.5 mt-2.5">
          <span className="inline-flex items-center gap-1 rounded-full border border-amber-400/50 bg-amber-400/10 px-2.5 py-0.5 text-[11px] font-semibold text-amber-200">
            <Compass className="h-3 w-3" />
            Facing {plot.facing}
          </span>
          <span className="rounded-full border border-white/15 bg-white/5 px-2.5 py-0.5 text-[11px] font-medium text-slate-200">
            {plot.kind}
          </span>
          {plot.structure === "guest_house" && (
            <span className="rounded-full border border-orange-400/50 bg-orange-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-orange-200">
              Guest House Built
            </span>
          )}
          {plot.structure === "under_construction" && (
            <span className="rounded-full border border-yellow-400/50 bg-yellow-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-yellow-200">
              Under Construction
            </span>
          )}
        </div>
      </div>

      {/* Scrollable Body */}
      <div className="overflow-y-auto kubera-scroll px-4 py-3 space-y-3">
        {/* Key Specs Grid */}
        <div className="grid grid-cols-2 gap-2">
          {[
            { label: "AREA", value: `${plot.areaSqYd.toFixed(2)} sq yd` },
            { label: "SIZE", value: plot.sizeLabel },
            { label: "PRICE", value: formatINR(totalPrice), accent: true },
            { label: "RATE", value: `₹${plot.ratePerSqYd.toLocaleString("en-IN")} / yd` },
            { label: "ROAD", value: `${plot.roadWidthFt}' wide` },
            { label: "SURVEY", value: plot.phase },
          ].map((item) => (
            <div
              key={item.label}
              className="rounded-xl bg-white/[0.045] border border-white/8 px-2.5 py-2"
            >
              <div className="text-[9.5px] font-bold tracking-wider text-slate-400 uppercase">
                {item.label}
              </div>
              <div
                className={`text-[13px] font-bold mt-0.5 ${
                  item.accent ? "text-amber-300" : "text-white"
                }`}
              >
                {item.value}
              </div>
            </div>
          ))}
        </div>

        {/* Visual Cardinal Dimensions Diagram */}
        <div className="rounded-xl bg-white/[0.035] border border-white/8 p-3">
          <div className="text-[9.5px] font-bold tracking-wider text-slate-400 uppercase mb-2">
            Dimensions (in feet)
          </div>
          <div className="relative h-20 flex items-center justify-center">
            <div className="w-32 h-11 rounded-md border-2 border-dashed border-amber-400/55 bg-amber-400/5 flex items-center justify-center text-[10px] font-bold text-amber-200/80">
              Plot {plot.id}
            </div>
            <span className="absolute top-0 left-1/2 -translate-x-1/2 text-[11px] font-bold text-white">
              N {plot.dimensions.n}&apos;
            </span>
            <span className="absolute bottom-0 left-1/2 -translate-x-1/2 text-[11px] font-bold text-white">
              S {plot.dimensions.s}&apos;
            </span>
            <span className="absolute left-0 top-1/2 -translate-y-1/2 text-[11px] font-bold text-white">
              W {plot.dimensions.w}&apos;
            </span>
            <span className="absolute right-0 top-1/2 -translate-y-1/2 text-[11px] font-bold text-white">
              E {plot.dimensions.e}&apos;
            </span>
          </div>
        </div>

        {/* Expandable EMI & Stamp Duty Calculator */}
        <div className="rounded-xl bg-white/[0.035] border border-white/8 overflow-hidden">
          <button
            onClick={() => setShowEmi(!showEmi)}
            className="w-full px-3 py-2.5 flex items-center justify-between text-xs font-semibold text-slate-200 hover:bg-white/5 transition cursor-pointer"
          >
            <span className="inline-flex items-center gap-1.5">
              <Calculator className="h-3.5 w-3.5 text-amber-300" />
              EMI &amp; Registration Estimator
            </span>
            <span className="text-amber-300 text-[11px]">{showEmi ? "Hide" : "Open"}</span>
          </button>

          {showEmi && (
            <div className="px-3 pb-3 pt-1 space-y-2.5 border-t border-white/8">
              <div className="flex justify-between text-[11px]">
                <span className="text-slate-400">Down Payment ({downPct}%)</span>
                <span className="font-semibold text-white">{formatINR(downAmount)}</span>
              </div>
              <input
                type="range"
                min={10}
                max={70}
                step={5}
                value={downPct}
                onChange={(e) => setDownPct(Number(e.target.value))}
                className="w-full kubera-range-neutral"
              />

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <div className="flex justify-between text-[10.5px] mb-1">
                    <span className="text-slate-400">Tenure</span>
                    <span className="text-white font-semibold">{tenureYr} yr</span>
                  </div>
                  <input
                    type="range"
                    min={3}
                    max={20}
                    step={1}
                    value={tenureYr}
                    onChange={(e) => setTenureYr(Number(e.target.value))}
                    className="w-full kubera-range-neutral"
                  />
                </div>
                <div>
                  <div className="flex justify-between text-[10.5px] mb-1">
                    <span className="text-slate-400">Rate</span>
                    <span className="text-white font-semibold">{interestPct}%</span>
                  </div>
                  <input
                    type="range"
                    min={7}
                    max={14}
                    step={0.1}
                    value={interestPct}
                    onChange={(e) => setInterestPct(Number(e.target.value))}
                    className="w-full kubera-range-neutral"
                  />
                </div>
              </div>

              <div className="rounded-lg bg-amber-400/10 border border-amber-400/25 px-2.5 py-2 flex items-center justify-between">
                <div>
                  <div className="text-[10px] text-amber-200/80 uppercase font-bold">
                    Est. Monthly EMI
                  </div>
                  <div className="text-base font-extrabold text-amber-300">
                    {formatINR(Math.round(emi))}
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-[9.5px] text-slate-400">Est. Reg. (~7.5%)</div>
                  <div className="text-[11px] font-bold text-slate-200">
                    {formatINR(stampDutyEst)}
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Footer Actions */}
      <div className="px-4 py-3 border-t border-white/10 bg-white/[0.02] flex items-center gap-2">
        <button
          onClick={() => {
            toggleComparePlot(plot.id);
            if (!isCompared && comparedPlotIds.length >= 1) {
              setShowCompareBar(true);
            }
          }}
          className={`inline-flex items-center justify-center gap-1 rounded-xl px-2.5 py-2 text-xs font-semibold border transition cursor-pointer ${
            isCompared
              ? "border-sky-400/70 bg-sky-500/20 text-sky-200"
              : "border-white/12 bg-white/5 text-slate-200 hover:bg-white/10"
          }`}
          title="Compare plots side by side"
        >
          <GitCompareArrows className="h-3.5 w-3.5" />
          {isCompared ? "Pinned" : "Compare"}
        </button>

        <button
          onClick={handleCopyLink}
          className="inline-flex items-center justify-center rounded-xl px-3 py-2 text-xs font-semibold border border-white/12 bg-white/5 text-slate-200 hover:bg-white/10 transition cursor-pointer"
        >
          Copy Link
        </button>

        <button
          onClick={handleShare}
          className={`flex-1 whitespace-nowrap inline-flex items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold transition cursor-pointer ${
            status === "available"
              ? "bg-emerald-500 hover:bg-emerald-400 text-[#0b1610] shadow-lg shadow-emerald-500/20"
              : "bg-white/10 hover:bg-white/15 text-white border border-white/12"
          }`}
        >
          <Share2 className="h-3.5 w-3.5 shrink-0" />
          {status === "available" ? "Share" : "Share Plot"}
        </button>
      </div>
    </aside>
  );
}
