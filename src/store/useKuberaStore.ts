import { create } from "zustand";
import { KUBERA_PLOTS } from "@/data/kuberaLayout";
import type {
  FacingFilter,
  FilterMode,
  GroundStyle,
  InfoModalTab,
  LightingPreset,
  PlotDefinition,
  PlotStatus,
  PlotStyle,
  ViewMode,
} from "@/types/plot";

export type CameraCommand =
  | { type: "hero"; nonce: number }
  | { type: "top"; nonce: number }
  | { type: "zoom"; delta: number; nonce: number }
  | { type: "north"; nonce: number }
  | { type: "focusPlot"; plotId: string; nonce: number }
  | { type: "focusPoint"; target: [number, number, number]; offset: [number, number, number]; nonce: number };

interface ToastState {
  message: string;
  tone: "info" | "success" | "amber";
  id: number;
}

interface KuberaState {
  // Live plot data
  statuses: Record<string, PlotStatus>;
  localOverrides: Record<string, PlotStatus>;
  dataSource: "live-sheet" | "cached-snapshot";
  lastUpdatedAt: string | null;
  isSyncing: boolean;
  realtorMode: boolean;

  // Selection & hover
  selectedPlotId: string | null;
  hoveredPlotId: string | null;
  comparedPlotIds: string[];

  // Filters
  filterMode: FilterMode;
  facingFilter: FacingFilter;
  phaseFilter: "all" | "401-1,2" | "376";
  searchQuery: string;

  // View & scene
  viewMode: ViewMode;
  isTouring: boolean;
  lightingPreset: LightingPreset;
  sunHour: number; // 6..21.5
  groundStyle: GroundStyle;
  plotStyle: PlotStyle;
  showTreesAndPoles: boolean;
  showTraffic: boolean;
  showLabels: boolean;
  showScenePanel: boolean;
  showPlotsDrawer: boolean;
  showLegend: boolean;
  showCompareBar: boolean;

  // Modals
  activeModalTab: InfoModalTab | null;

  // Live camera telemetry
  compassDeg: number; // 0 = North up
  sceneReady: boolean;
  cameraCommand: CameraCommand | null;

  // Toast feedback
  toast: ToastState | null;

  // Actions
  applySyncPayload: (
    statuses: Record<string, PlotStatus>,
    source: "live-sheet" | "cached-snapshot",
    updatedAt: string
  ) => void;
  setSyncing: (val: boolean) => void;
  toggleRealtorMode: () => void;
  togglePlotStatusLocal: (plotId: string) => void;
  resetLocalOverrides: () => void;

  selectPlot: (plotId: string | null, flyTo?: boolean) => void;
  setHoveredPlot: (plotId: string | null) => void;
  toggleComparePlot: (plotId: string) => void;
  clearCompared: () => void;

  setFilterMode: (mode: FilterMode) => void;
  setFacingFilter: (mode: FacingFilter) => void;
  setPhaseFilter: (phase: "all" | "401-1,2" | "376") => void;
  setSearchQuery: (q: string) => void;

  setViewMode: (mode: ViewMode) => void;
  setTouring: (val: boolean) => void;
  setLightingPreset: (preset: LightingPreset) => void;
  setSunHour: (hour: number) => void;
  setGroundStyle: (style: GroundStyle) => void;
  setPlotStyle: (style: PlotStyle) => void;
  toggleTreesAndPoles: () => void;
  toggleTraffic: () => void;
  toggleLabels: () => void;
  setShowScenePanel: (val: boolean) => void;
  setShowPlotsDrawer: (val: boolean) => void;
  setShowLegend: (val: boolean) => void;
  setShowCompareBar: (val: boolean) => void;
  setActiveModalTab: (tab: InfoModalTab | null) => void;

  setCompassDeg: (deg: number) => void;
  setSceneReady: (val: boolean) => void;
  issueCameraCommand: (cmd: CameraCommand) => void;
  showToast: (message: string, tone?: ToastState["tone"]) => void;
  dismissToast: () => void;
}

const PRESET_HOURS: Record<LightingPreset, number> = {
  morning: 7.4,
  day: 11.4,
  golden: 17.5,
  evening: 20.1,
};

const initialStatuses: Record<string, PlotStatus> = Object.fromEntries(
  KUBERA_PLOTS.map((p) => [p.id, p.status])
);

let cmdNonce = 1;
let toastNonce = 1;

export const useKuberaStore = create<KuberaState>((set, get) => ({
  statuses: initialStatuses,
  localOverrides: {},
  dataSource: "cached-snapshot",
  lastUpdatedAt: null,
  isSyncing: false,
  realtorMode: false,

  selectedPlotId: null,
  hoveredPlotId: null,
  comparedPlotIds: [],

  filterMode: "all",
  facingFilter: "all",
  phaseFilter: "all",
  searchQuery: "",

  viewMode: "3d",
  isTouring: false, // Clean hero landing; user can start Tour in 1 click (or toggle easily!)
  lightingPreset: "day",
  sunHour: 11.4,
  groundStyle: "countryside",
  plotStyle: "color_coded",
  showTreesAndPoles: true,
  showTraffic: true,
  showLabels: true,
  showScenePanel: false,
  showPlotsDrawer: false,
  showLegend: true,
  showCompareBar: false,

  activeModalTab: null,

  compassDeg: 0,
  sceneReady: false,
  cameraCommand: null,

  toast: null,

  applySyncPayload: (statuses, source, updatedAt) =>
    set((state) => ({
      statuses: { ...state.statuses, ...statuses },
      dataSource: source,
      lastUpdatedAt: updatedAt,
      isSyncing: false,
    })),

  setSyncing: (val) => set({ isSyncing: val }),

  toggleRealtorMode: () => {
    const next = !get().realtorMode;
    set({ realtorMode: next });
    get().showToast(
      next
        ? "Realtor Live Edit ON — click status badge in any plot card to test real-time updates"
        : "Realtor Live Edit OFF",
      next ? "amber" : "info"
    );
  },

  togglePlotStatusLocal: (plotId) => {
    const state = get();
    const original = state.statuses[plotId] ?? "sold";
    const cur = state.localOverrides[plotId] ?? original;
    const next: PlotStatus = cur === "available" ? "sold" : "available";
    const updatedOverrides = { ...state.localOverrides };
    if (next === original) {
      delete updatedOverrides[plotId];
    } else {
      updatedOverrides[plotId] = next;
    }
    set({ localOverrides: updatedOverrides });
    state.showToast(
      `Plot ${plotId} marked ${next.toUpperCase()} — 3D slab & entrance billboard updated live`,
      next === "available" ? "success" : "info"
    );
  },

  resetLocalOverrides: () => {
    set({ localOverrides: {} });
    get().showToast("Reset local status edits back to live feed", "info");
  },

  selectPlot: (plotId, flyTo = true) => {
    if (plotId === null) {
      set({ selectedPlotId: null });
      if (typeof window !== "undefined" && window.location.hash.startsWith("#plot-")) {
        window.history.replaceState(null, "", window.location.pathname + window.location.search);
      }
      return;
    }
    set({
      selectedPlotId: plotId,
      isTouring: false,
      ...(flyTo
        ? {
            cameraCommand: {
              type: "focusPlot",
              plotId,
              nonce: cmdNonce++,
            },
          }
        : {}),
    });
    if (typeof window !== "undefined") {
      window.history.replaceState(null, "", `#plot-${encodeURIComponent(plotId)}`);
    }
  },

  setHoveredPlot: (plotId) => set({ hoveredPlotId: plotId }),

  toggleComparePlot: (plotId) => {
    const cur = get().comparedPlotIds;
    if (cur.includes(plotId)) {
      const next = cur.filter((id) => id !== plotId);
      set({ comparedPlotIds: next, showCompareBar: next.length > 0 && get().showCompareBar });
    } else if (cur.length >= 3) {
      get().showToast("Compare up to 3 plots at a time — remove one first", "amber");
    } else {
      set({ comparedPlotIds: [...cur, plotId] });
      get().showToast(`Plot ${plotId} added to comparison`, "success");
    }
  },

  clearCompared: () => set({ comparedPlotIds: [], showCompareBar: false }),

  setFilterMode: (mode) => set({ filterMode: mode }),
  setFacingFilter: (mode) => set({ facingFilter: mode }),
  setPhaseFilter: (phase) => set({ phaseFilter: phase }),
  setSearchQuery: (q) => set({ searchQuery: q }),

  setViewMode: (mode) =>
    set({
      viewMode: mode,
      isTouring: false,
      cameraCommand: {
        type: mode === "top" ? "top" : "hero",
        nonce: cmdNonce++,
      },
    }),

  setTouring: (val) => set({ isTouring: val }),

  setLightingPreset: (preset) =>
    set({ lightingPreset: preset, sunHour: PRESET_HOURS[preset] }),

  setSunHour: (hour) => {
    let preset: LightingPreset = "day";
    if (hour < 9.2) preset = "morning";
    else if (hour < 15.8) preset = "day";
    else if (hour < 18.6) preset = "golden";
    else preset = "evening";
    set({ sunHour: hour, lightingPreset: preset });
  },

  setGroundStyle: (style) => set({ groundStyle: style }),
  setPlotStyle: (style) => set({ plotStyle: style }),
  toggleTreesAndPoles: () => set((s) => ({ showTreesAndPoles: !s.showTreesAndPoles })),
  toggleTraffic: () => set((s) => ({ showTraffic: !s.showTraffic })),
  toggleLabels: () => set((s) => ({ showLabels: !s.showLabels })),
  setShowScenePanel: (val) => set({ showScenePanel: val }),
  setShowPlotsDrawer: (val) => set({ showPlotsDrawer: val }),
  setShowLegend: (val) => set({ showLegend: val }),
  setShowCompareBar: (val) => set({ showCompareBar: val }),
  setActiveModalTab: (tab) => set({ activeModalTab: tab }),

  setCompassDeg: (deg) => set({ compassDeg: deg }),
  setSceneReady: (val) => set({ sceneReady: val }),
  issueCameraCommand: (cmd) => set({ cameraCommand: cmd, isTouring: false }),

  showToast: (message, tone = "info") =>
    set({ toast: { message, tone, id: toastNonce++ } }),
  dismissToast: () => set({ toast: null }),
}));

export function getEffectivePlotStatus(
  id: string,
  statuses: Record<string, PlotStatus>,
  overrides: Record<string, PlotStatus>
): PlotStatus {
  return overrides[id] ?? statuses[id] ?? "sold";
}

export function getMergedPlot(
  plot: PlotDefinition,
  statuses: Record<string, PlotStatus>,
  overrides: Record<string, PlotStatus>
): PlotDefinition {
  return {
    ...plot,
    status: getEffectivePlotStatus(plot.id, statuses, overrides),
  };
}

export function formatINR(amount: number): string {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(amount);
}
