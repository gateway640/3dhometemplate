"use client";

import { useEffect, useMemo, useState } from "react";
import {
  ChevronDown,
  ChevronUp,
  Home,
  Maximize2,
  Minimize2,
  Minus,
  Plus,
  RotateCcw,
} from "lucide-react";
import { KUBERA_PLOTS } from "@/data/kuberaLayout";
import {
  getEffectivePlotStatus,
  useKuberaStore,
} from "@/store/useKuberaStore";

export function LegendCard() {
  const showPlotsDrawer = useKuberaStore((s) => s.showPlotsDrawer);
  const showLegend = useKuberaStore((s) => s.showLegend);
  const setShowLegend = useKuberaStore((s) => s.setShowLegend);
  const plotStyle = useKuberaStore((s) => s.plotStyle);
  const statuses = useKuberaStore((s) => s.statuses);
  const localOverrides = useKuberaStore((s) => s.localOverrides);
  const selectPlot = useKuberaStore((s) => s.selectPlot);
  const issueCameraCommand = useKuberaStore((s) => s.issueCameraCommand);

  const availableIds = useMemo(
    () =>
      KUBERA_PLOTS.filter(
        (p) => getEffectivePlotStatus(p.id, statuses, localOverrides) === "available"
      ).map((p) => p.id),
    [statuses, localOverrides]
  );

  // Never overlap the left Plot Explorer drawer!
  if (showPlotsDrawer) return null;

  return (
    <div className="hidden md:block fixed left-2.5 bottom-3 z-20 w-[236px]">
      <div className="glass-panel rounded-2xl overflow-hidden">
        <button
          onClick={() => setShowLegend(!showLegend)}
          className="w-full px-3.5 py-2 flex items-center justify-between text-[11.5px] font-bold text-slate-100 hover:bg-white/5 transition cursor-pointer"
        >
          <span className="inline-flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-emerald-400" />
            Layout Key ({availableIds.length} Available)
          </span>
          {showLegend ? (
            <ChevronDown className="h-3.5 w-3.5 text-slate-400" />
          ) : (
            <ChevronUp className="h-3.5 w-3.5 text-slate-400" />
          )}
        </button>

        {showLegend && (
          <div className="px-3.5 pb-3 pt-1 space-y-2 border-t border-white/8 text-[11px] text-slate-300">
            <div className="grid grid-cols-2 gap-x-2 gap-y-1.5">
              <div className="flex items-center gap-2">
                <span
                  className={`h-2.5 w-2.5 rounded-sm shrink-0 border border-emerald-400 ${
                    plotStyle === "real_land" ? "bg-[#5c8c49]" : "bg-[#62ca85]"
                  }`}
                />
                <span>{plotStyle === "real_land" ? "Open (Turf)" : "Available"}</span>
              </div>
              <div className="flex items-center gap-2">
                <span
                  className={`h-2.5 w-2.5 rounded-sm shrink-0 border border-rose-400 ${
                    plotStyle === "real_land" ? "bg-[#9b6447]" : "bg-[#ea5653]"
                  }`}
                />
                <span>{plotStyle === "real_land" ? "Sold (Earth)" : "Sold out"}</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="h-2.5 w-2.5 rounded-sm bg-[#fbbf24] shrink-0" />
                <span>Selected</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="h-2.5 w-2.5 rounded-sm bg-[#55a8d4] shrink-0" />
                <span>Canal / Water</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="h-2.5 w-2.5 rounded-sm bg-[#d9d7d0] shrink-0" />
                <span>Named parcel</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="h-2.5 w-2.5 rounded-sm bg-[#6c727a] shrink-0" />
                <span>30&apos; Roads</span>
              </div>
            </div>

            <div className="pt-1.5 border-t border-white/8 space-y-1 text-[10.5px]">
              <button
                onClick={() => selectPlot("9", true)}
                className="flex items-center gap-2 text-left text-slate-200 hover:text-amber-300 transition cursor-pointer"
              >
                <span className="h-2.5 w-2.5 rounded-sm bg-[#c96f44] shrink-0" />
                <span>Plot 9 – Guest house built</span>
              </button>
              <button
                onClick={() => selectPlot("7", true)}
                className="flex items-center gap-2 text-left text-slate-200 hover:text-amber-300 transition cursor-pointer"
              >
                <span className="h-2.5 w-2.5 rounded-sm bg-[#e5a93c] shrink-0" />
                <span>Plots 7, 14, 17A, 21 – Constructing</span>
              </button>
            </div>

            <div className="pt-1.5 border-t border-white/8">
              <div className="text-[10px] font-semibold text-emerald-300 mb-1">
                Open Plots ({availableIds.length}):
              </div>
              <div className="relative">
                <div className="flex flex-wrap gap-1 max-h-[68px] overflow-y-auto kubera-scroll pr-1 pb-3">
                  {availableIds.map((id) => (
                    <button
                      key={id}
                      onClick={() => selectPlot(id, true)}
                      className="px-1.5 py-0.5 rounded bg-emerald-500/15 border border-emerald-400/25 text-[10px] font-semibold text-emerald-200 hover:bg-emerald-500/30 transition cursor-pointer"
                    >
                      {id}
                    </button>
                  ))}
                </div>
                <div className="pointer-events-none absolute bottom-0 left-0 right-1 h-4 bg-gradient-to-t from-[#12151b]/95 to-transparent" />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-1.5">
              <button
                onClick={() => {
                  selectPlot(null);
                  useKuberaStore.getState().setShowScenePanel(false);
                  issueCameraCommand({
                    type: "focusPoint",
                    target: [1.5, 2.2, 29.0],
                    offset: [-2.0, 9.5, 21.5],
                    nonce: Date.now(),
                  });
                }}
                className="py-1.5 rounded-xl bg-white/6 hover:bg-white/12 border border-white/10 text-[10px] font-semibold text-amber-200 inline-flex items-center justify-center gap-1 transition cursor-pointer"
              >
                <Home className="h-3 w-3" />
                Arch &amp; Sign
              </button>
              <button
                onClick={() => {
                  selectPlot(null);
                  useKuberaStore.getState().setShowScenePanel(false);
                  issueCameraCommand({
                    type: "focusPoint",
                    target: [-28.5, 5.2, 16.8],
                    offset: [11.5, 10.5, 16.5],
                    nonce: Date.now(),
                  });
                }}
                className="py-1.5 rounded-xl bg-white/6 hover:bg-white/12 border border-white/10 text-[10px] font-semibold text-sky-200 inline-flex items-center justify-center gap-1 transition cursor-pointer"
              >
                Water Tower
              </button>
              <button
                onClick={() => {
                  selectPlot(null);
                  useKuberaStore.getState().setShowScenePanel(false);
                  issueCameraCommand({
                    type: "focusPoint",
                    target: [-36.0, 9.5, -28.0],
                    offset: [22.0, 14.0, 38.0],
                    nonce: Date.now(),
                  });
                }}
                className="py-1.5 rounded-xl bg-white/6 hover:bg-white/12 border border-white/10 text-[10px] font-semibold text-rose-200 inline-flex items-center justify-center gap-1 transition cursor-pointer"
              >
                5G Tower
              </button>
              <button
                onClick={() => {
                  selectPlot(null);
                  useKuberaStore.getState().setShowScenePanel(false);
                  issueCameraCommand({
                    type: "focusPoint",
                    target: [17.0, 1.4, 12.6],
                    offset: [-6.8, 2.8, 6.2],
                    nonce: Date.now(),
                  });
                }}
                className="py-1.5 rounded-xl bg-white/6 hover:bg-white/12 border border-white/10 text-[10px] font-semibold text-emerald-200 inline-flex items-center justify-center gap-1 transition cursor-pointer"
              >
                Guest House
              </button>
              <button
                onClick={() => {
                  selectPlot(null);
                  useKuberaStore.getState().setShowScenePanel(false);
                  issueCameraCommand({
                    type: "focusPoint",
                    target: [19.1, 1.0, -0.7],
                    offset: [-5.8, 2.4, 5.8],
                    nonce: Date.now(),
                  });
                }}
                className="col-span-2 py-1.5 rounded-xl bg-amber-500/12 hover:bg-amber-500/22 border border-amber-400/35 text-[10px] font-semibold text-amber-200 inline-flex items-center justify-center gap-1 transition cursor-pointer"
              >
                Inspect Active Construction &amp; Workers (Plot 7)
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export function NavigationRail() {
  const compassDeg = useKuberaStore((s) => s.compassDeg);
  const viewMode = useKuberaStore((s) => s.viewMode);
  const setViewMode = useKuberaStore((s) => s.setViewMode);
  const selectedPlotId = useKuberaStore((s) => s.selectedPlotId);
  const showScenePanel = useKuberaStore((s) => s.showScenePanel);
  const issueCameraCommand = useKuberaStore((s) => s.issueCameraCommand);
  const [isFs, setIsFs] = useState(false);

  useEffect(() => {
    const onFsChange = () => setIsFs(Boolean(document.fullscreenElement));
    document.addEventListener("fullscreenchange", onFsChange);
    return () => document.removeEventListener("fullscreenchange", onFsChange);
  }, []);

  const toggleFullscreen = async () => {
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch {
      // Ignore if fullscreen blocked by browser container policy
    }
  };

  // Shift rail cleanly left whenever PlotDetailCard OR ScenePopover sits on the right!
  const shiftClass = selectedPlotId
    ? "md:right-[370px]"
    : showScenePanel
      ? "md:right-[314px]"
      : "right-2.5";

  return (
    <div
      className={`fixed right-2.5 ${shiftClass} top-1/2 -translate-y-1/2 z-20 flex flex-col items-center gap-1.5 transition-all duration-300`}
    >
      {/* Live-rotating Compass Rose (click to snap North-up!) */}
      <button
        onClick={() => issueCameraCommand({ type: "north", nonce: Date.now() })}
        title="Live Compass — click to align North-up"
        className="glass-panel h-10 w-10 rounded-full flex items-center justify-center text-white hover:border-amber-400/70 transition cursor-pointer"
      >
        <div
          className="flex flex-col items-center justify-center transition-transform duration-75"
          style={{ transform: `rotate(${-compassDeg}deg)` }}
        >
          <span className="block w-0 h-0 border-l-[4px] border-l-transparent border-r-[4px] border-r-transparent border-b-[7px] border-b-rose-400 -mb-0.5" />
          <span className="text-[9.5px] font-black leading-none text-white">N</span>
        </div>
      </button>

      {/* 2D / 3D Mode Switch */}
      <button
        onClick={() => setViewMode(viewMode === "3d" ? "top" : "3d")}
        title={`Switch to ${viewMode === "3d" ? "Top / 2D" : "3D Perspective"} (key: 2)`}
        className="h-10 w-10 rounded-xl bg-gradient-to-br from-[#f5b731] to-[#d97706] text-[#12151b] font-extrabold text-xs shadow-lg shadow-amber-500/25 hover:brightness-110 transition cursor-pointer"
      >
        {viewMode === "3d" ? "2D" : "3D"}
      </button>

      {/* Zoom & Reset Cluster */}
      <div className="glass-panel rounded-xl p-1 flex flex-col gap-0.5">
        <button
          onClick={() => issueCameraCommand({ type: "zoom", delta: -12, nonce: Date.now() })}
          title="Zoom in"
          className="h-8 w-8 rounded-lg flex items-center justify-center text-slate-200 hover:bg-white/12 hover:text-white transition cursor-pointer"
        >
          <Plus className="h-4 w-4" />
        </button>
        <button
          onClick={() => issueCameraCommand({ type: "zoom", delta: 12, nonce: Date.now() })}
          title="Zoom out"
          className="h-8 w-8 rounded-lg flex items-center justify-center text-slate-200 hover:bg-white/12 hover:text-white transition cursor-pointer"
        >
          <Minus className="h-4 w-4" />
        </button>
        <div className="h-px w-5 bg-white/10 mx-auto my-0.5" />
        <button
          onClick={() =>
            issueCameraCommand({
              type: viewMode === "top" ? "top" : "hero",
              nonce: Date.now(),
            })
          }
          title="Reset camera view (key: R)"
          className="h-8 w-8 rounded-lg flex items-center justify-center text-slate-200 hover:bg-white/12 hover:text-amber-300 transition cursor-pointer"
        >
          <RotateCcw className="h-3.5 w-3.5" />
        </button>
        <button
          onClick={toggleFullscreen}
          title={isFs ? "Exit fullscreen" : "Enter fullscreen"}
          className="h-8 w-8 rounded-lg flex items-center justify-center text-slate-200 hover:bg-white/12 hover:text-white transition cursor-pointer"
        >
          {isFs ? <Minimize2 className="h-3.5 w-3.5" /> : <Maximize2 className="h-3.5 w-3.5" />}
        </button>
      </div>
    </div>
  );
}

export function BottomHintPill() {
  const viewMode = useKuberaStore((s) => s.viewMode);
  const selectedPlotId = useKuberaStore((s) => s.selectedPlotId);
  const activeModalTab = useKuberaStore((s) => s.activeModalTab);

  if (activeModalTab) return null;

  return (
    <div
      className={`hidden sm:flex fixed bottom-3 left-1/2 -translate-x-1/2 z-10 pointer-events-none transition-opacity duration-200 ${
        selectedPlotId ? "opacity-0 lg:opacity-100" : "opacity-100"
      }`}
    >
      <div className="glass-panel rounded-full px-3.5 py-1.5 text-[11px] text-slate-200/90 flex items-center gap-2">
        <span>
          Click any plot ·{" "}
          {viewMode === "top" ? "drag to pan" : "drag to orbit"} · scroll to zoom
        </span>
        <span className="text-white/25">|</span>
        <span className="text-amber-300/90 font-medium">Keys: / Search · T Tour · 2 2D/3D · R Reset</span>
      </div>
    </div>
  );
}
