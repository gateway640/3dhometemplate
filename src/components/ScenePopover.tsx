"use client";

import {
  Car,
  Moon,
  RotateCcw,
  ShieldCheck,
  Sun,
  Sunrise,
  Sunset,
  Tag,
  Trees,
  X,
} from "lucide-react";
import { useKuberaStore } from "@/store/useKuberaStore";
import type { LightingPreset } from "@/types/plot";

function formatClock(hour: number): string {
  const h = Math.floor(hour);
  const m = Math.round((hour - h) * 60);
  const ampm = h >= 12 ? "PM" : "AM";
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}:${String(m === 60 ? 0 : m).padStart(2, "0")} ${ampm}`;
}

export function ScenePopover() {
  const showScenePanel = useKuberaStore((s) => s.showScenePanel);
  const setShowScenePanel = useKuberaStore((s) => s.setShowScenePanel);
  const lightingPreset = useKuberaStore((s) => s.lightingPreset);
  const setLightingPreset = useKuberaStore((s) => s.setLightingPreset);
  const sunHour = useKuberaStore((s) => s.sunHour);
  const setSunHour = useKuberaStore((s) => s.setSunHour);
  const groundStyle = useKuberaStore((s) => s.groundStyle);
  const setGroundStyle = useKuberaStore((s) => s.setGroundStyle);
  const plotStyle = useKuberaStore((s) => s.plotStyle);
  const setPlotStyle = useKuberaStore((s) => s.setPlotStyle);
  const showTreesAndPoles = useKuberaStore((s) => s.showTreesAndPoles);
  const toggleTreesAndPoles = useKuberaStore((s) => s.toggleTreesAndPoles);
  const showTraffic = useKuberaStore((s) => s.showTraffic);
  const toggleTraffic = useKuberaStore((s) => s.toggleTraffic);
  const showLabels = useKuberaStore((s) => s.showLabels);
  const toggleLabels = useKuberaStore((s) => s.toggleLabels);
  const realtorMode = useKuberaStore((s) => s.realtorMode);
  const toggleRealtorMode = useKuberaStore((s) => s.toggleRealtorMode);
  const showPlotsDrawer = useKuberaStore((s) => s.showPlotsDrawer);
  const selectedPlotId = useKuberaStore((s) => s.selectedPlotId);
  const localOverrides = useKuberaStore((s) => s.localOverrides);
  const resetLocalOverrides = useKuberaStore((s) => s.resetLocalOverrides);

  if (!showScenePanel) return null;

  // Never collide with PlotDetailCard OR NavigationRail OR PlotsDrawer!
  const positionClass = selectedPlotId
    ? showPlotsDrawer
      ? "left-2.5 md:left-[324px]"
      : "left-2.5 md:left-auto md:right-[424px]"
    : "right-2.5";

  const presets: Array<{ id: LightingPreset; label: string; icon: typeof Sun }> = [
    { id: "morning", label: "Morning", icon: Sunrise },
    { id: "day", label: "Day", icon: Sun },
    { id: "golden", label: "Golden", icon: Sunset },
    { id: "evening", label: "Evening", icon: Moon },
  ];

  const overrideCount = Object.keys(localOverrides).length;

  return (
    <div
      className={`fixed top-[68px] xl:top-[64px] ${positionClass} z-40 w-[292px] max-w-[calc(100vw-20px)] glass-panel-strong rounded-2xl overflow-hidden transition-all duration-200`}
    >
      <div className="px-3.5 py-2.5 border-b border-white/10 flex items-center justify-between">
        <h3 className="font-[family-name:var(--font-space-grotesk)] font-bold text-sm text-white">
          Scene &amp; Lighting
        </h3>
        <button
          onClick={() => setShowScenePanel(false)}
          aria-label="Close Scene and Lighting panel"
          className="rounded-lg p-1 text-slate-300 hover:bg-white/10 hover:text-white cursor-pointer"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="p-3.5 space-y-4">
        {/* Time of Day Presets */}
        <div className="space-y-2">
          <div className="flex items-center justify-between text-[11px]">
            <span className="font-semibold text-slate-300">Sun Lighting</span>
            <span className="font-mono font-bold text-amber-300">{formatClock(sunHour)}</span>
          </div>
          <div className="grid grid-cols-4 gap-1">
            {presets.map((p) => {
              const Icon = p.icon;
              const active = lightingPreset === p.id;
              return (
                <button
                  key={p.id}
                  onClick={() => setLightingPreset(p.id)}
                  className={`py-2 px-1 rounded-xl border flex flex-col items-center gap-1 text-[10px] font-semibold transition cursor-pointer ${
                    active
                      ? "border-amber-400/75 bg-amber-400/18 text-amber-200"
                      : "border-white/10 bg-white/[0.04] text-slate-300 hover:bg-white/10"
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  {p.label}
                </button>
              );
            })}
          </div>
          <input
            type="range"
            min={6}
            max={21.5}
            step={0.1}
            value={sunHour}
            onChange={(e) => setSunHour(Number(e.target.value))}
            className="w-full kubera-range"
          />
          <div className="flex justify-between text-[9.5px] text-slate-400">
            <span>6 AM</span>
            <span>Noon</span>
            <span>Golden</span>
            <span>9:30 PM</span>
          </div>
        </div>

        {/* Plot Surface Style: Deep Colors vs Real Land */}
        <div className="space-y-1.5">
          <span className="text-[11px] font-semibold text-slate-300">Plot Surface Style</span>
          <div className="grid grid-cols-2 gap-1.5">
            <button
              onClick={() => setPlotStyle("color_coded")}
              className={`py-2 rounded-xl text-xs font-semibold border transition cursor-pointer ${
                plotStyle === "color_coded"
                  ? "border-amber-400/70 bg-amber-400/18 text-amber-200"
                  : "border-white/10 bg-white/[0.04] text-slate-300 hover:bg-white/10"
              }`}
            >
              Deep Colors
            </button>
            <button
              onClick={() => setPlotStyle("real_land")}
              className={`py-2 rounded-xl text-xs font-semibold border transition cursor-pointer ${
                plotStyle === "real_land"
                  ? "border-emerald-400/70 bg-emerald-500/18 text-emerald-200"
                  : "border-white/10 bg-white/[0.04] text-slate-300 hover:bg-white/10"
              }`}
            >
              Real Land
            </button>
          </div>
        </div>

        {/* Ground Environment Mode */}
        <div className="space-y-1.5">
          <span className="text-[11px] font-semibold text-slate-300">Environment Style</span>
          <div className="grid grid-cols-2 gap-1.5">
            <button
              onClick={() => setGroundStyle("countryside")}
              className={`py-2 rounded-xl text-xs font-semibold border transition cursor-pointer ${
                groundStyle === "countryside"
                  ? "border-emerald-400/70 bg-emerald-500/18 text-emerald-200"
                  : "border-white/10 bg-white/[0.04] text-slate-300 hover:bg-white/10"
              }`}
            >
              Countryside
            </button>
            <button
              onClick={() => setGroundStyle("maquette")}
              className={`py-2 rounded-xl text-xs font-semibold border transition cursor-pointer ${
                groundStyle === "maquette"
                  ? "border-amber-400/70 bg-amber-400/18 text-amber-200"
                  : "border-white/10 bg-white/[0.04] text-slate-300 hover:bg-white/10"
              }`}
            >
              Maquette
            </button>
          </div>
        </div>

        {/* Layer Toggles (fixed visual active/inactive states!) */}
        <div className="space-y-1.5">
          <span className="text-[11px] font-semibold text-slate-300">Scene Layers</span>
          <div className="space-y-1.5">
            {[
              {
                label: "Trees & streetlamps",
                active: showTreesAndPoles,
                onClick: toggleTreesAndPoles,
                icon: Trees,
              },
              {
                label: "Animated traffic",
                active: showTraffic,
                onClick: toggleTraffic,
                icon: Car,
              },
              {
                label: "Plot numbers",
                active: showLabels,
                onClick: toggleLabels,
                icon: Tag,
              },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.label}
                  onClick={item.onClick}
                  className={`w-full px-3 py-2 rounded-xl border flex items-center justify-between text-xs font-medium transition cursor-pointer ${
                    item.active
                      ? "border-amber-400/50 bg-amber-400/10 text-white"
                      : "border-white/10 bg-white/[0.03] text-slate-400 hover:bg-white/8"
                  }`}
                >
                  <span className="inline-flex items-center gap-2">
                    <Icon className="h-3.5 w-3.5 text-amber-300" />
                    {item.label}
                  </span>
                  <span
                    className={`h-4 w-7 rounded-full p-0.5 transition ${
                      item.active ? "bg-amber-400" : "bg-white/15"
                    }`}
                  >
                    <span
                      className={`block h-3 w-3 rounded-full bg-[#12151b] transition-transform ${
                        item.active ? "translate-x-3" : "translate-x-0"
                      }`}
                    />
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Realtor Real-Time Demo Mode */}
        <div className="pt-2.5 border-t border-white/10 space-y-2">
          <button
            onClick={toggleRealtorMode}
            className={`w-full px-3 py-2 rounded-xl border flex items-center justify-between text-xs font-semibold transition cursor-pointer ${
              realtorMode
                ? "border-emerald-400/60 bg-emerald-500/16 text-emerald-200"
                : "border-white/10 bg-white/[0.03] text-slate-300 hover:bg-white/8"
            }`}
          >
            <span className="inline-flex items-center gap-2">
              <ShieldCheck className="h-3.5 w-3.5" />
              Realtor Live Edit Mode
            </span>
            <span className="text-[10px] uppercase tracking-wider">
              {realtorMode ? "ON" : "OFF"}
            </span>
          </button>
          <p className="text-[10px] text-slate-400 leading-relaxed">
            When ON, click any plot&apos;s status badge to flip Available ↔ Sold and watch the 3D slab, legend, and entrance billboard update instantly.
          </p>
          {overrideCount > 0 && (
            <button
              onClick={resetLocalOverrides}
              className="w-full py-1.5 rounded-lg border border-white/12 bg-white/5 text-[11px] font-semibold text-slate-200 hover:bg-white/10 inline-flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <RotateCcw className="h-3 w-3" />
              Reset {overrideCount} local edit{overrideCount > 1 ? "s" : ""}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
