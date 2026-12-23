"use client";

import React, { Component, useCallback, useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { KUBERA_PLOTS, PLOT_MAP } from "@/data/kuberaLayout";
import { useKuberaStore } from "@/store/useKuberaStore";
import { TopBar } from "./TopBar";
import { PlotsDrawer } from "./PlotsDrawer";
import { PlotDetailCard } from "./PlotDetailCard";
import { BottomHintPill, LegendCard, NavigationRail } from "./LegendAndRail";
import { ScenePopover } from "./ScenePopover";
import { InfoModal } from "./InfoModal";
import { CompareBar } from "./CompareBar";
import type { PlotsApiResponse } from "@/types/plot";

// Dynamic client-only import for crisp zero-SSR-hydration WebGL canvas
const KuberaScene = dynamic(
  () => import("@/three/KuberaScene").then((m) => m.KuberaScene),
  { ssr: false }
);

class WebGLErrorBoundary extends Component<
  { children: React.ReactNode },
  { hasError: boolean; message: string }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: "" };
  }
  static getDerivedStateFromError(error: Error) {
    return { hasError: true, message: error.message || "WebGL initialization error" };
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="fixed inset-0 bg-[#10141a] flex items-center justify-center p-6 text-center">
          <div className="glass-panel-strong rounded-2xl p-6 max-w-md space-y-3">
            <h2 className="font-bold text-lg text-white">3D Viewport Unavailable</h2>
            <p className="text-xs text-slate-300">{this.state.message}</p>
            <button
              onClick={() => window.location.reload()}
              className="rounded-xl bg-amber-400 text-[#12151b] font-bold text-xs px-4 py-2 cursor-pointer"
            >
              Reload 3D Viewer
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

export function KuberaApp() {
  const sceneReady = useKuberaStore((s) => s.sceneReady);
  const toast = useKuberaStore((s) => s.toast);
  const dismissToast = useKuberaStore((s) => s.dismissToast);
  const applySyncPayload = useKuberaStore((s) => s.applySyncPayload);
  const setSyncing = useKuberaStore((s) => s.setSyncing);
  const showToast = useKuberaStore((s) => s.showToast);
  const [mountSplash, setMountSplash] = useState(true);
  const lastFetchAtRef = useRef(0);

  // Unmount loading splash cleanly once faded out so it leaves the DOM/a11y tree
  useEffect(() => {
    if (!sceneReady) return;
    const t = setTimeout(() => setMountSplash(false), 750);
    return () => clearTimeout(t);
  }, [sceneReady]);

  // Live /api/plots polling (strict 30s throttle guard, visibility-aware, zero console noise!)
  const fetchLiveStatuses = useCallback(
    async (manual = false) => {
      const now = Date.now();
      if (!manual && now - lastFetchAtRef.current < 28_000) return;
      lastFetchAtRef.current = now;
      try {
        setSyncing(true);
        const res = await fetch("/api/plots", { cache: "no-store" });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data: PlotsApiResponse = await res.json();
        applySyncPayload(data.statuses, data.source, data.updatedAt);
        if (manual) {
          showToast(
            data.source === "live-sheet"
              ? `Synced ${data.counts.available} available plots live`
              : `Inventory verified (${data.counts.available} available / ${data.counts.sold} sold)`,
            "success"
          );
        }
      } catch {
        setSyncing(false);
        if (manual) {
          showToast("Live refresh offline — keeping current verified snapshot", "amber");
        }
      }
    },
    [applySyncPayload, setSyncing, showToast]
  );

  useEffect(() => {
    fetchLiveStatuses(false);
    const id = setInterval(() => {
      if (document.visibilityState === "visible") {
        fetchLiveStatuses(false);
      }
    }, 30_000);
    return () => clearInterval(id);
  }, [fetchLiveStatuses]);

  // URL deep-link support (#plot-29, #plot-9, etc.)
  useEffect(() => {
    const readHash = () => {
      const m = window.location.hash.match(/^#plot-(.+)$/i);
      if (!m) return;
      const decoded = decodeURIComponent(m[1]);
      const match = KUBERA_PLOTS.find(
        (p) => p.id.toUpperCase() === decoded.toUpperCase()
      );
      if (match) {
        useKuberaStore.getState().selectPlot(match.id, true);
      }
    };
    const timer = setTimeout(readHash, 350);
    window.addEventListener("hashchange", readHash);
    return () => {
      clearTimeout(timer);
      window.removeEventListener("hashchange", readHash);
    };
  }, []);

  // Auto-dismiss toasts
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => dismissToast(), 3600);
    return () => clearTimeout(t);
  }, [toast, dismissToast]);

  // Keyboard shortcuts
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      const inInput = tag === "INPUT" || tag === "TEXTAREA";
      const st = useKuberaStore.getState();

      if (e.key === "Escape") {
        if (st.activeModalTab) st.setActiveModalTab(null);
        else if (st.showScenePanel) st.setShowScenePanel(false);
        else if (st.selectedPlotId) st.selectPlot(null);
        else if (st.showPlotsDrawer) st.setShowPlotsDrawer(false);
        return;
      }
      if (inInput) return;

      if (e.key === "/") {
        e.preventDefault();
        document.getElementById("plot-search-input")?.focus();
      } else if (e.key.toLowerCase() === "r") {
        st.issueCameraCommand({
          type: st.viewMode === "top" ? "top" : "hero",
          nonce: Date.now(),
        });
      } else if (e.key.toLowerCase() === "t") {
        st.setTouring(!st.isTouring);
      } else if (e.key === "2") {
        st.setViewMode(st.viewMode === "3d" ? "top" : "3d");
      } else if (
        (e.key === "ArrowRight" || e.key === "ArrowLeft") &&
        st.selectedPlotId &&
        PLOT_MAP[st.selectedPlotId]
      ) {
        const cur = KUBERA_PLOTS.findIndex((p) => p.id === st.selectedPlotId);
        const dir = e.key === "ArrowRight" ? 1 : -1;
        const next = (cur + dir + KUBERA_PLOTS.length) % KUBERA_PLOTS.length;
        st.selectPlot(KUBERA_PLOTS[next].id, true);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <main className="relative w-screen h-screen overflow-hidden bg-[#10141a]">
      {/* Real-time 3D Viewport */}
      <WebGLErrorBoundary>
        <KuberaScene />
      </WebGLErrorBoundary>

      {/* Smooth Branded Loading Splash (unmounts cleanly after fade-out!) */}
      {mountSplash && (
        <div
          className={`fixed inset-0 z-[100] bg-[#0e1218] flex flex-col items-center justify-center gap-4 transition-opacity duration-700 ${
            sceneReady ? "opacity-0 pointer-events-none" : "opacity-100"
          }`}
        >
          <div className="h-14 w-14 rounded-2xl bg-gradient-to-br from-[#f5b731] to-[#d97706] flex items-center justify-center shadow-2xl shadow-amber-500/25">
            <span className="font-[family-name:var(--font-space-grotesk)] font-extrabold text-[#12151b] text-2xl">
              K
            </span>
          </div>
          <div className="text-center">
            <div className="font-[family-name:var(--font-space-grotesk)] font-bold text-xl text-white tracking-tight">
              Kubera · 3D Digital Twin
            </div>
            <div className="text-xs text-slate-400 mt-1">
              Preparing 94 plots, PBR textures &amp; real-time lighting…
            </div>
          </div>
          <div className="w-44 h-1 rounded-full bg-white/10 overflow-hidden">
            <div className="h-full w-1/2 bg-gradient-to-r from-amber-400 to-emerald-400 rounded-full animate-[pulse_1.1s_ease-in-out_infinite]" />
          </div>
        </div>
      )}

      {/* HUD Overlays */}
      <TopBar onManualRefresh={() => fetchLiveStatuses(true)} />
      <PlotsDrawer />
      <PlotDetailCard />
      <LegendCard />
      <NavigationRail />
      <ScenePopover />
      <InfoModal />
      <CompareBar />
      <BottomHintPill />

      {/* Crisp Toast Notification */}
      {toast && (
        <div
          className={`fixed top-[72px] left-1/2 -translate-x-1/2 z-[60] glass-panel-strong rounded-full px-4 py-2 text-xs font-semibold border shadow-2xl ${
            toast.tone === "success"
              ? "border-emerald-400/50 text-emerald-200"
              : toast.tone === "amber"
                ? "border-amber-400/55 text-amber-200"
                : "border-white/15 text-slate-100"
          }`}
        >
          {toast.message}
        </div>
      )}
    </main>
  );
}
