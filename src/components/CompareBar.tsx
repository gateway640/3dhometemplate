"use client";

import { GitCompareArrows, X } from "lucide-react";
import { PLOT_MAP } from "@/data/kuberaLayout";
import {
  formatINR,
  getEffectivePlotStatus,
  useKuberaStore,
} from "@/store/useKuberaStore";

export function CompareBar() {
  const comparedPlotIds = useKuberaStore((s) => s.comparedPlotIds);
  const showCompareBar = useKuberaStore((s) => s.showCompareBar);
  const setShowCompareBar = useKuberaStore((s) => s.setShowCompareBar);
  const toggleComparePlot = useKuberaStore((s) => s.toggleComparePlot);
  const clearCompared = useKuberaStore((s) => s.clearCompared);
  const selectPlot = useKuberaStore((s) => s.selectPlot);
  const statuses = useKuberaStore((s) => s.statuses);
  const localOverrides = useKuberaStore((s) => s.localOverrides);

  if (comparedPlotIds.length === 0) return null;

  if (!showCompareBar) {
    return (
      <button
        onClick={() => setShowCompareBar(true)}
        className="fixed bottom-12 left-1/2 -translate-x-1/2 z-30 glass-panel-strong rounded-full px-4 py-2 text-xs font-bold text-sky-200 border border-sky-400/50 inline-flex items-center gap-2 hover:bg-sky-500/20 transition cursor-pointer"
      >
        <GitCompareArrows className="h-3.5 w-3.5" />
        Compare {comparedPlotIds.length} Plot{comparedPlotIds.length > 1 ? "s" : ""}
      </button>
    );
  }

  return (
    <div className="fixed bottom-3 left-1/2 -translate-x-1/2 z-40 w-[min(640px,calc(100vw-20px))] glass-panel-strong rounded-2xl overflow-hidden border border-sky-400/35">
      <div className="px-4 py-2.5 border-b border-white/10 flex items-center justify-between">
        <span className="inline-flex items-center gap-1.5 text-xs font-bold text-sky-200">
          <GitCompareArrows className="h-3.5 w-3.5" />
          Side-by-Side Plot Comparison
        </span>
        <div className="flex items-center gap-2">
          <button
            onClick={clearCompared}
            className="text-[11px] font-semibold text-slate-400 hover:text-rose-300 cursor-pointer"
          >
            Clear all
          </button>
          <button
            onClick={() => setShowCompareBar(false)}
            className="rounded-lg p-1 text-slate-300 hover:bg-white/10 cursor-pointer"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-xs">
          <thead>
            <tr className="border-b border-white/8 text-[10.5px] text-slate-400">
              <th className="px-3 py-2 text-left font-semibold">Metric</th>
              {comparedPlotIds.map((id) => (
                <th key={id} className="px-3 py-2 text-left">
                  <div className="flex items-center justify-between gap-2">
                    <button
                      onClick={() => selectPlot(id, true)}
                      className="font-extrabold text-sm text-white hover:text-amber-300 cursor-pointer"
                    >
                      Plot {id}
                    </button>
                    <button
                      onClick={() => toggleComparePlot(id)}
                      className="text-slate-400 hover:text-rose-300 cursor-pointer"
                    >
                      ×
                    </button>
                  </div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-white/6">
            {[
              {
                label: "Status",
                render: (id: string) => {
                  const st = getEffectivePlotStatus(id, statuses, localOverrides);
                  return (
                    <span
                      className={`font-bold uppercase text-[10px] ${
                        st === "available" ? "text-emerald-300" : "text-rose-300"
                      }`}
                    >
                      {st}
                    </span>
                  );
                },
              },
              { label: "Area", render: (id: string) => `${PLOT_MAP[id]?.areaSqYd.toFixed(2)} sq yd` },
              { label: "Price", render: (id: string) => formatINR(Math.round((PLOT_MAP[id]?.areaSqYd ?? 0) * (PLOT_MAP[id]?.ratePerSqYd ?? 13000))) },
              { label: "Facing", render: (id: string) => PLOT_MAP[id]?.facing ?? "—" },
              { label: "Type", render: (id: string) => PLOT_MAP[id]?.kind ?? "—" },
              { label: "Survey", render: (id: string) => PLOT_MAP[id]?.phase ?? "—" },
            ].map((row) => (
              <tr key={row.label}>
                <td className="px-3 py-1.5 text-slate-400 font-medium">{row.label}</td>
                {comparedPlotIds.map((id) => (
                  <td key={id} className="px-3 py-1.5 text-slate-100 font-semibold">
                    {row.render(id)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
