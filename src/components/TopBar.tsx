"use client";

import { useMemo, useRef, useState } from "react";
import {
  BookOpen,
  Film,
  Info,
  LayoutGrid,
  MapPin,
  Pause,
  Play,
  RefreshCw,
  Search,
  SlidersHorizontal,
} from "lucide-react";
import { KUBERA_PLOTS } from "@/data/kuberaLayout";
import {
  getEffectivePlotStatus,
  useKuberaStore,
} from "@/store/useKuberaStore";

export function TopBar({ onManualRefresh }: { onManualRefresh: () => void }) {
  const statuses = useKuberaStore((s) => s.statuses);
  const localOverrides = useKuberaStore((s) => s.localOverrides);
  const dataSource = useKuberaStore((s) => s.dataSource);
  const isSyncing = useKuberaStore((s) => s.isSyncing);

  const filterMode = useKuberaStore((s) => s.filterMode);
  const setFilterMode = useKuberaStore((s) => s.setFilterMode);
  const viewMode = useKuberaStore((s) => s.viewMode);
  const setViewMode = useKuberaStore((s) => s.setViewMode);
  const plotStyle = useKuberaStore((s) => s.plotStyle);
  const setPlotStyle = useKuberaStore((s) => s.setPlotStyle);
  const isTouring = useKuberaStore((s) => s.isTouring);
  const setTouring = useKuberaStore((s) => s.setTouring);
  const showPlotsDrawer = useKuberaStore((s) => s.showPlotsDrawer);
  const setShowPlotsDrawer = useKuberaStore((s) => s.setShowPlotsDrawer);
  const showScenePanel = useKuberaStore((s) => s.showScenePanel);
  const setShowScenePanel = useKuberaStore((s) => s.setShowScenePanel);
  const setActiveModalTab = useKuberaStore((s) => s.setActiveModalTab);
  const selectPlot = useKuberaStore((s) => s.selectPlot);
  const showToast = useKuberaStore((s) => s.showToast);

  const [query, setQuery] = useState("");
  const [searchFocused, setSearchFocused] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const counts = useMemo(() => {
    let available = 0;
    let sold = 0;
    for (const p of KUBERA_PLOTS) {
      if (getEffectivePlotStatus(p.id, statuses, localOverrides) === "available") {
        available++;
      } else {
        sold++;
      }
    }
    return { total: KUBERA_PLOTS.length, available, sold };
  }, [statuses, localOverrides]);

  const overrideCount = Object.keys(localOverrides).length;

  const suggestions = useMemo(() => {
    const q = query.trim().toUpperCase();
    if (!q) return [];
    return KUBERA_PLOTS.filter((p) => p.id.toUpperCase().startsWith(q)).slice(0, 6);
  }, [query]);

  const handleJump = (e: React.FormEvent) => {
    e.preventDefault();
    const q = query.trim().toUpperCase();
    if (!q) return;
    const exact = KUBERA_PLOTS.find((p) => p.id.toUpperCase() === q);
    const match = exact ?? suggestions[0];
    if (match) {
      selectPlot(match.id, true);
      setQuery(match.id);
      setSearchFocused(false);
      inputRef.current?.blur();
    } else {
      showToast(`Plot "${query}" not found (try 1–38, 40–61, 61A, 62–90)`, "amber");
    }
  };

  return (
    <header className="fixed top-2.5 left-2.5 right-2.5 z-30 pointer-events-none">
      <div className="glass-panel rounded-2xl px-3 py-2 flex items-center justify-between gap-2 pointer-events-auto">
        {/* Brand + Live Status */}
        <div className="flex items-center gap-2.5 min-w-0 shrink-0">
          <div className="relative flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-br from-[#f5b731] to-[#d97706] shadow-lg shadow-amber-500/20 shrink-0">
            <span className="font-[family-name:var(--font-space-grotesk)] font-extrabold text-[#14171d] text-sm">
              K
            </span>
            <span
              className={`absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full border-2 border-[#12151b] ${
                isSyncing ? "bg-amber-400 animate-ping" : "bg-emerald-400"
              }`}
            />
          </div>
          <div className="leading-tight min-w-0">
            <div className="flex items-center gap-1.5">
              <h1 className="font-[family-name:var(--font-space-grotesk)] font-bold text-[15px] tracking-tight text-white truncate">
                Kubera
              </h1>
              <button
                onClick={onManualRefresh}
                title={
                  dataSource === "live-sheet"
                    ? "Live synced from sheet · click to refresh"
                    : "Cached live snapshot · click to refresh"
                }
                className="hidden sm:inline-flex items-center gap-1 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-300 hover:bg-emerald-500/20 transition cursor-pointer"
              >
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                {overrideCount > 0
                  ? `LIVE (${overrideCount} ${overrideCount === 1 ? "edit" : "edits"})`
                  : "LIVE"}
                <RefreshCw className={`h-2.5 w-2.5 ${isSyncing ? "animate-spin" : ""}`} />
              </button>
            </div>
            <p className="text-[10.5px] text-slate-400 truncate max-w-[165px] 2xl:max-w-[260px]">
              Gomatha Realtors · Chinthalapalem
            </p>
          </div>
        </div>

        {/* Center Controls (desktop inline) */}
        <div className="hidden xl:flex items-center gap-1.5">
          {/* Plot search jump */}
          <div className="relative">
            <form onSubmit={handleJump} className="relative flex items-center">
              <Search className="h-3.5 w-3.5 text-slate-400 absolute left-2.5 pointer-events-none" />
              <input
                ref={inputRef}
                id="plot-search-input"
                name="plotSearch"
                aria-label="Search plot number"
                type="text"
                value={query}
                onFocus={() => setSearchFocused(true)}
                onBlur={() => setTimeout(() => setSearchFocused(false), 160)}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Go to plot…"
                className="w-[118px] rounded-xl bg-white/6 border border-white/10 pl-8 pr-2 py-1.5 text-xs text-white placeholder:text-slate-400 focus:outline-none focus:border-amber-400/70 focus:bg-white/10 transition"
              />
            </form>
            {searchFocused && suggestions.length > 0 && (
              <div className="absolute top-full left-0 mt-1.5 w-48 glass-panel-strong rounded-xl p-1 z-50">
                {suggestions.map((p) => {
                  const st = getEffectivePlotStatus(p.id, statuses, localOverrides);
                  return (
                    <button
                      key={p.id}
                      type="button"
                      onMouseDown={() => {
                        selectPlot(p.id, true);
                        setQuery(p.id);
                        setSearchFocused(false);
                      }}
                      className="w-full flex items-center justify-between rounded-lg px-2.5 py-1.5 text-xs hover:bg-white/10 transition cursor-pointer"
                    >
                      <span className="font-semibold text-white">Plot {p.id}</span>
                      <span
                        className={`text-[10px] font-bold uppercase ${
                          st === "available" ? "text-emerald-400" : "text-rose-400"
                        }`}
                      >
                        {p.areaSqYd.toFixed(0)} yd · {st === "available" ? "Open" : "Sold"}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          <div className="h-5 w-px bg-white/10 mx-0.5" />

          {/* Tour + Camera Views */}
          <button
            onClick={() => setTouring(!isTouring)}
            className={`inline-flex items-center gap-1 rounded-xl px-2.5 py-1.5 text-xs font-semibold border transition cursor-pointer ${
              isTouring
                ? "border-amber-400/70 bg-amber-400/18 text-amber-300"
                : "border-white/10 bg-white/5 text-slate-200 hover:bg-white/10"
            }`}
          >
            {isTouring ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
            {isTouring ? "Stop" : "Tour"}
          </button>

          <div className="inline-flex rounded-xl bg-white/5 p-0.5 border border-white/10">
            <button
              onClick={() => setViewMode("3d")}
              className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition cursor-pointer ${
                viewMode === "3d"
                  ? "bg-amber-400/20 text-amber-300 border border-amber-400/50"
                  : "text-slate-300 hover:text-white border border-transparent"
              }`}
            >
              3D
            </button>
            <button
              onClick={() => setViewMode("top")}
              className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition cursor-pointer ${
                viewMode === "top"
                  ? "bg-amber-400/20 text-amber-300 border border-amber-400/50"
                  : "text-slate-300 hover:text-white border border-transparent"
              }`}
            >
              Top
            </button>
          </div>

          <div className="h-5 w-px bg-white/10 mx-0.5" />

          {/* Status Filters */}
          <div className="inline-flex items-center gap-1">
            <button
              onClick={() => setFilterMode("all")}
              className={`px-2.5 py-1.5 rounded-xl text-xs font-semibold border transition cursor-pointer ${
                filterMode === "all"
                  ? "border-amber-400/60 bg-amber-400/16 text-amber-200"
                  : "border-white/10 bg-white/5 text-slate-300 hover:bg-white/10"
              }`}
            >
              All ({counts.total})
            </button>
            <button
              onClick={() => setFilterMode("available")}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-semibold border transition cursor-pointer ${
                filterMode === "available"
                  ? "border-emerald-400/70 bg-emerald-500/20 text-emerald-200"
                  : "border-white/10 bg-white/5 text-slate-300 hover:bg-white/10"
              }`}
            >
              <span className="h-2 w-2 rounded-full bg-emerald-400" />
              Available ({counts.available})
            </button>
            <button
              onClick={() => setFilterMode("sold")}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-semibold border transition cursor-pointer ${
                filterMode === "sold"
                  ? "border-rose-400/70 bg-rose-500/20 text-rose-200"
                  : "border-white/10 bg-white/5 text-slate-300 hover:bg-white/10"
              }`}
            >
              <span className="h-2 w-2 rounded-full bg-rose-400" />
              Sold ({counts.sold})
            </button>
          </div>
        </div>

        {/* Right Actions */}
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            onClick={() =>
              setPlotStyle(plotStyle === "real_land" ? "color_coded" : "real_land")
            }
            title="Switch between Deep Color plots and Real Land (soil & turf)"
            className={`whitespace-nowrap px-2 sm:px-2.5 py-1.5 rounded-xl text-[11px] sm:text-xs font-semibold border transition cursor-pointer ${
              plotStyle === "color_coded"
                ? "border-amber-400/55 bg-amber-400/14 text-amber-200 hover:bg-amber-400/22"
                : "border-emerald-400/60 bg-emerald-500/16 text-emerald-200 hover:bg-emerald-500/24"
            }`}
          >
            <span className="sm:hidden">{plotStyle === "real_land" ? "Land" : "Deep"}</span>
            <span className="hidden sm:inline">
              {plotStyle === "real_land" ? "Real Land" : "Deep Colors"}
            </span>
          </button>

          <button
            onClick={() => setShowPlotsDrawer(!showPlotsDrawer)}
            className={`inline-flex items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-xs font-semibold border transition cursor-pointer ${
              showPlotsDrawer
                ? "border-amber-400/70 bg-amber-400/20 text-amber-200"
                : "border-white/10 bg-white/6 text-slate-200 hover:bg-white/12"
            }`}
          >
            <LayoutGrid className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Plots</span>
          </button>

          <button
            onClick={() => setShowScenePanel(!showScenePanel)}
            title="Lighting, Ground Style & Scene Layers"
            className={`inline-flex items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-xs font-semibold border transition cursor-pointer ${
              showScenePanel
                ? "border-amber-400/70 bg-amber-400/20 text-amber-200"
                : "border-white/10 bg-white/6 text-slate-200 hover:bg-white/12"
            }`}
          >
            <SlidersHorizontal className="h-3.5 w-3.5" />
            <span className="hidden md:inline">Scene</span>
          </button>

          {/* Compact info pills (desktop) */}
          <div className="hidden 2xl:flex items-center gap-1 pl-1 border-l border-white/10">
            {[
              { id: "videos" as const, icon: Film, label: "Videos" },
              { id: "location" as const, icon: MapPin, label: "Location" },
              { id: "about" as const, icon: Info, label: "About" },
              { id: "brochure" as const, icon: BookOpen, label: "Brochure" },
            ].map((item) => (
              <button
                key={item.id}
                onClick={() => setActiveModalTab(item.id)}
                className="inline-flex items-center gap-1 rounded-xl px-2.5 py-1.5 text-xs font-medium text-slate-300 border border-transparent hover:border-white/10 hover:bg-white/8 hover:text-white transition cursor-pointer"
              >
                <item.icon className="h-3.5 w-3.5 text-amber-300/90" />
                {item.label}
              </button>
            ))}
          </div>
          <button
            onClick={() => setActiveModalTab("location")}
            className="2xl:hidden inline-flex items-center gap-1 rounded-xl px-2.5 py-1.5 text-xs font-semibold border border-white/10 bg-white/6 text-slate-200 hover:bg-white/12 transition cursor-pointer"
          >
            <Info className="h-3.5 w-3.5 text-amber-300" />
            <span className="hidden sm:inline">Info</span>
          </button>
        </div>
      </div>

      {/* Subtle Secondary Quick Pill Dock for medium screens (<xl) so nothing wraps awkwardly */}
      <div className="xl:hidden mt-1.5 flex items-center gap-1.5 overflow-x-auto pb-0.5 pointer-events-auto no-scrollbar">
        <button
          onClick={() => setFilterMode("all")}
          className={`shrink-0 px-2.5 py-1 rounded-full text-[11px] font-semibold border glass-panel cursor-pointer ${
            filterMode === "all" ? "border-amber-400/70 text-amber-200" : "text-slate-300"
          }`}
        >
          All {counts.total}
        </button>
        <button
          onClick={() => setFilterMode("available")}
          className={`shrink-0 inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold border glass-panel cursor-pointer ${
            filterMode === "available" ? "border-emerald-400/70 text-emerald-200" : "text-slate-300"
          }`}
        >
          <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
          Open {counts.available}
        </button>
        <button
          onClick={() => setFilterMode("sold")}
          className={`shrink-0 inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold border glass-panel cursor-pointer ${
            filterMode === "sold" ? "border-rose-400/70 text-rose-200" : "text-slate-300"
          }`}
        >
          <span className="h-1.5 w-1.5 rounded-full bg-rose-400" />
          Sold {counts.sold}
        </button>
        <button
          onClick={() => setTouring(!isTouring)}
          className={`shrink-0 inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold border glass-panel cursor-pointer ${
            isTouring ? "border-amber-400/70 text-amber-200" : "text-slate-300"
          }`}
        >
          {isTouring ? <Pause className="h-3 w-3" /> : <Play className="h-3 w-3" />}
          {isTouring ? "Stop" : "Tour"}
        </button>
      </div>
    </header>
  );
}
