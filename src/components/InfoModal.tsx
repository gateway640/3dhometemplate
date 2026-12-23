"use client";

import { useMemo, useRef, useState } from "react";
import {
  BookOpen,
  CheckCircle2,
  Download,
  ExternalLink,
  Film,
  Info,
  MapPin,
  Navigation,
  Upload,
  X,
} from "lucide-react";
import { KUBERA_PLOTS } from "@/data/kuberaLayout";
import {
  NEARBY_PLACES,
  PROJECT_INFO,
  SITE_COORDS,
  SITE_MEDIA_ITEMS,
} from "@/data/kuberaMeta";
import {
  getEffectivePlotStatus,
  useKuberaStore,
} from "@/store/useKuberaStore";
import type { InfoModalTab } from "@/types/plot";

interface UploadedItem {
  name: string;
  size: string;
  url: string;
  type: string;
}

export function InfoModal() {
  const activeModalTab = useKuberaStore((s) => s.activeModalTab);
  const setActiveModalTab = useKuberaStore((s) => s.setActiveModalTab);
  const statuses = useKuberaStore((s) => s.statuses);
  const localOverrides = useKuberaStore((s) => s.localOverrides);

  const [uploadedMedia, setUploadedMedia] = useState<UploadedItem[]>([]);
  const [uploadedDocs, setUploadedDocs] = useState<UploadedItem[]>([]);
  const mediaInputRef = useRef<HTMLInputElement>(null);
  const docInputRef = useRef<HTMLInputElement>(null);

  const stats = useMemo(() => {
    let available = 0;
    let sold = 0;
    const availIds: string[] = [];
    for (const p of KUBERA_PLOTS) {
      if (getEffectivePlotStatus(p.id, statuses, localOverrides) === "available") {
        available++;
        availIds.push(p.id);
      } else {
        sold++;
      }
    }
    return { total: KUBERA_PLOTS.length, available, sold, availIds };
  }, [statuses, localOverrides]);

  if (!activeModalTab) return null;

  const tabs: Array<{ id: InfoModalTab; label: string; icon: typeof Film }> = [
    { id: "videos", label: "Site Videos", icon: Film },
    { id: "location", label: "Location", icon: MapPin },
    { id: "about", label: "About Us", icon: Info },
    { id: "brochure", label: "Brochure", icon: BookOpen },
  ];

  const handleUpload = (
    files: FileList | null,
    target: "media" | "docs"
  ) => {
    if (!files) return;
    const items: UploadedItem[] = Array.from(files).map((f) => ({
      name: f.name,
      size: `${(f.size / (1024 * 1024)).toFixed(2)} MB`,
      url: URL.createObjectURL(f),
      type: f.type,
    }));
    if (target === "media") setUploadedMedia((prev) => [...items, ...prev]);
    else setUploadedDocs((prev) => [...items, ...prev]);
  };

  // Generates a real-time downloadable Brochure Summary HTML reflecting live availability!
  const downloadLiveSummaryBrochure = () => {
    const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<title>Kubera Phase 1 – Live Plot Availability Brochure</title>
<style>
  body { font-family: system-ui, -apple-system, sans-serif; color: #14171d; max-width: 820px; margin: 32px auto; padding: 0 24px; line-height: 1.5; }
  h1 { margin: 0; font-size: 32px; color: #111827; }
  .sub { color: #6b7280; margin: 4px 0 24px; }
  .banner { background: #151920; color: #f5b731; padding: 24px; border-radius: 14px; margin-bottom: 24px; }
  .grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 12px; margin-bottom: 24px; }
  .card { border: 1px solid #e5e7eb; border-radius: 10px; padding: 14px; }
  .label { font-size: 11px; text-transform: uppercase; letter-spacing: 0.08em; color: #6b7280; }
  .val { font-size: 20px; font-weight: 800; margin-top: 4px; }
  .pills { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 8px; }
  .pill { padding: 4px 10px; border-radius: 999px; background: #dcfce7; color: #166534; font-weight: 700; font-size: 12px; }
  table { width: 100%; border-collapse: collapse; margin-top: 16px; font-size: 13px; }
  th, td { border-bottom: 1px solid #e5e7eb; padding: 8px 6px; text-align: left; }
</style>
</head>
<body>
  <div class="banner">
    <h1 style="color:#f5b731">KUBERA — Gomatha Realtors</h1>
    <p style="margin:6px 0 0;color:#e5e7eb">${PROJECT_INFO.locationFull}</p>
    <p style="margin:4px 0 0;font-size:12px;color:#9ca3af">Live Summary Generated: ${new Date().toLocaleString("en-IN")}</p>
  </div>
  <div class="grid">
    <div class="card"><div class="label">Total Plots</div><div class="val">${stats.total}</div></div>
    <div class="card"><div class="label">Available</div><div class="val" style="color:#16a34a">${stats.available}</div></div>
    <div class="card"><div class="label">Sold</div><div class="val" style="color:#dc2626">${stats.sold}</div></div>
    <div class="card"><div class="label">Rate / sq yd</div><div class="val">₹${PROJECT_INFO.ratePerSqYd.toLocaleString("en-IN")}</div></div>
  </div>
  <h3>Available Plot Numbers (${stats.available})</h3>
  <div class="pills">${stats.availIds.map((id) => `<span class="pill">${id}</span>`).join("")}</div>
  <h3>Survey Details</h3>
  <p>${PROJECT_INFO.surveyLine1} &nbsp;|&nbsp; ${PROJECT_INFO.surveyLine2}</p>
  <h3>Project Highlights</h3>
  <ul>${PROJECT_INFO.highlights.map((h) => `<li>${h}</li>`).join("")}</ul>
  <p style="margin-top:32px;font-size:12px;color:#6b7280">Coordinates: ${SITE_COORDS.lat.toFixed(6)}, ${SITE_COORDS.lng.toFixed(6)}</p>
</body>
</html>`;
    const blob = new Blob([html], { type: "text/html" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "Kubera-Live-Plot-Summary.html";
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
  };

  const categories = Array.from(new Set(NEARBY_PLACES.map((n) => n.category)));
  const satelliteUrl = `https://www.google.com/maps?q=${SITE_COORDS.lat},${SITE_COORDS.lng}&t=k&z=17`;
  const directionsUrl = `https://www.google.com/maps/dir/?api=1&destination=${SITE_COORDS.lat},${SITE_COORDS.lng}`;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-black/60 backdrop-blur-sm"
      onClick={(e) => {
        if (e.target === e.currentTarget) setActiveModalTab(null);
      }}
    >
      <div className="w-full max-w-4xl max-h-[88vh] glass-panel-strong rounded-3xl flex flex-col overflow-hidden">
        {/* Modal Header */}
        <div className="px-5 py-4 border-b border-white/10 flex items-center justify-between">
          <div>
            <h2 className="font-[family-name:var(--font-space-grotesk)] font-bold text-lg text-white">
              Kubera · Gomatha Realtors
            </h2>
            <p className="text-xs text-slate-400">{PROJECT_INFO.locationFull}</p>
          </div>
          <button
            onClick={() => setActiveModalTab(null)}
            aria-label="Close project info dialog"
            className="h-9 w-9 rounded-xl bg-white/6 hover:bg-white/12 flex items-center justify-center text-slate-200 transition cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Tabs */}
        <div className="px-5 py-2.5 border-b border-white/10 grid grid-cols-2 sm:grid-cols-4 gap-2 bg-white/[0.02]">
          {tabs.map((t) => {
            const Icon = t.icon;
            const active = activeModalTab === t.id;
            return (
              <button
                key={t.id}
                onClick={() => setActiveModalTab(t.id)}
                className={`py-2 px-3 rounded-xl border text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition cursor-pointer ${
                  active
                    ? "border-amber-400/70 bg-amber-400/16 text-amber-200"
                    : "border-white/8 bg-white/[0.03] text-slate-300 hover:bg-white/8"
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {t.label}
              </button>
            );
          })}
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto kubera-scroll p-5 space-y-5">
          {activeModalTab === "videos" && (
            <>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="font-bold text-sm text-white">Site Videos &amp; Progress Media</h3>
                  <p className="text-xs text-slate-400">
                    Add local site photos or walkthrough videos to preview during client presentations (kept in this browser session only).
                  </p>
                </div>
                <input
                  ref={mediaInputRef}
                  type="file"
                  accept="image/*,video/*"
                  multiple
                  className="hidden"
                  onChange={(e) => handleUpload(e.target.files, "media")}
                />
                <button
                  onClick={() => mediaInputRef.current?.click()}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-[#12151b] font-bold text-xs px-3.5 py-2 transition cursor-pointer"
                >
                  <Upload className="h-3.5 w-3.5" />
                  Upload photos / videos
                </button>
              </div>

              <div className="grid sm:grid-cols-2 gap-4">
                {SITE_MEDIA_ITEMS.map((item) => (
                  <div
                    key={item.id}
                    className="rounded-2xl border border-white/10 bg-white/[0.04] overflow-hidden"
                  >
                    <div className="h-44 bg-gradient-to-br from-[#1f3b2e] via-[#1c2633] to-[#2e241b] flex flex-col items-center justify-center p-5 text-center relative">
                      <span className="absolute top-3 left-3 rounded-full bg-black/50 border border-white/15 px-2.5 py-0.5 text-[10px] font-bold text-amber-300">
                        {item.tag}
                      </span>
                      <span className="absolute top-3 right-3 rounded-full bg-black/50 px-2 py-0.5 text-[10px] font-mono text-white">
                        {item.duration}
                      </span>
                      <Film className="h-9 w-9 text-amber-300/85 mb-2" />
                      <div className="text-sm font-bold text-white">{item.title}</div>
                      <p className="text-[11px] text-slate-300/85 mt-1 max-w-xs">
                        Stream slot ready — drop your MP4 inside <code className="text-amber-200">public/media/</code> instead of base64-inlining for instant load speed.
                      </p>
                    </div>
                    <div className="p-3.5 text-xs text-slate-300 leading-relaxed">
                      {item.description}
                    </div>
                  </div>
                ))}
              </div>

              {uploadedMedia.length > 0 && (
                <div className="space-y-2">
                  <h4 className="text-xs font-bold text-emerald-300 uppercase tracking-wider">
                    Added This Session ({uploadedMedia.length})
                  </h4>
                  <div className="grid sm:grid-cols-2 gap-3">
                    {uploadedMedia.map((u, i) => (
                      <div
                        key={i}
                        className="rounded-xl border border-white/10 bg-white/[0.04] overflow-hidden"
                      >
                        {u.type.startsWith("video/") ? (
                          <video src={u.url} controls className="w-full h-44 object-cover bg-black" />
                        ) : (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={u.url} alt={u.name} className="w-full h-44 object-cover" />
                        )}
                        <div className="px-3 py-2 flex items-center justify-between text-xs">
                          <span className="truncate font-medium text-white">{u.name}</span>
                          <span className="text-slate-400 shrink-0 ml-2">{u.size}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </>
          )}

          {activeModalTab === "location" && (
            <div className="space-y-5">
              {/* Interactive embedded satellite map card */}
              <div className="rounded-2xl border border-white/10 overflow-hidden bg-[#151c24]">
                <iframe
                  title="Kubera Venture Location Map"
                  src={`https://www.openstreetmap.org/export/embed.html?bbox=${SITE_COORDS.lng - 0.015}%2C${SITE_COORDS.lat - 0.009}%2C${SITE_COORDS.lng + 0.015}%2C${SITE_COORDS.lat + 0.009}&layer=mapnik&marker=${SITE_COORDS.lat}%2C${SITE_COORDS.lng}`}
                  className="w-full h-64 border-0 invert-[0.88] hue-rotate-180 contrast-[0.95]"
                  loading="lazy"
                />
                <div className="px-4 py-3 flex flex-wrap items-center justify-between gap-2 bg-white/[0.03] border-t border-white/10">
                  <div>
                    <div className="text-xs font-bold text-white">
                      Chinthalapalem · Kothavalasa Mandal, Vizianagaram Dist
                    </div>
                    <div className="text-[11px] font-mono text-slate-400">
                      {SITE_COORDS.lat.toFixed(6)}, {SITE_COORDS.lng.toFixed(6)}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <a
                      href={satelliteUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-[#12151b] font-bold text-xs px-3 py-2 transition"
                    >
                      <ExternalLink className="h-3.5 w-3.5" />
                      Open Satellite View
                    </a>
                    <a
                      href={directionsUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/6 hover:bg-white/12 text-white font-semibold text-xs px-3 py-2 transition"
                    >
                      <Navigation className="h-3.5 w-3.5 text-emerald-300" />
                      Directions
                    </a>
                  </div>
                </div>
              </div>

              {/* Nearby Places grouped cleanly */}
              <div className="space-y-3">
                <h3 className="text-sm font-bold text-white">Nearby Landmarks &amp; Connectivity</h3>
                <div className="grid sm:grid-cols-2 gap-3">
                  {categories.map((cat) => (
                    <div
                      key={cat}
                      className="rounded-2xl border border-white/8 bg-white/[0.03] p-3.5 space-y-2"
                    >
                      <div className="text-[10.5px] font-bold uppercase tracking-wider text-amber-300">
                        {cat}
                      </div>
                      <div className="space-y-1.5">
                        {NEARBY_PLACES.filter((n) => n.category === cat).map((place) => (
                          <div
                            key={place.name}
                            className="flex items-center justify-between gap-2 text-xs"
                          >
                            <div>
                              <div className="text-slate-100 font-medium">{place.name}</div>
                              <div className="text-[10.5px] text-slate-400">{place.distanceHint}</div>
                            </div>
                            <a
                              href={`https://www.google.com/maps/dir/?api=1&origin=${SITE_COORDS.lat},${SITE_COORDS.lng}&destination=${place.mapsQuery}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="shrink-0 rounded-lg border border-white/12 bg-white/5 hover:bg-white/12 px-2 py-1 text-[10.5px] font-semibold text-sky-300 transition"
                            >
                              Route ↗
                            </a>
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {activeModalTab === "about" && (
            <div className="space-y-5">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {[
                  { label: "Total Plots", value: String(stats.total), tone: "text-white" },
                  { label: "Available Live", value: String(stats.available), tone: "text-emerald-300" },
                  { label: "Sold Out", value: String(stats.sold), tone: "text-rose-300" },
                  {
                    label: "Current Rate",
                    value: `₹${PROJECT_INFO.ratePerSqYd.toLocaleString("en-IN")}`,
                    tone: "text-amber-300",
                  },
                ].map((c) => (
                  <div
                    key={c.label}
                    className="rounded-2xl border border-white/10 bg-white/[0.04] p-3.5"
                  >
                    <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                      {c.label}
                    </div>
                    <div className={`text-2xl font-extrabold mt-1 ${c.tone}`}>{c.value}</div>
                  </div>
                ))}
              </div>

              <div className="rounded-2xl border border-white/10 overflow-hidden">
                <table className="w-full text-xs">
                  <tbody className="divide-y divide-white/8">
                    {[
                      ["Project Name", PROJECT_INFO.brand],
                      ["Developer", PROJECT_INFO.developer],
                      ["Location", PROJECT_INFO.locationFull],
                      ["Survey Numbers", `${PROJECT_INFO.surveyLine1} · ${PROJECT_INFO.surveyLine2}`],
                      ["Plot Series", "1–38, 40–61, 61A, 62–90 (incl. 2A, 8A, 16A, 17A; 39 skipped)"],
                      ["Rate per sq yd", `₹${PROJECT_INFO.ratePerSqYd.toLocaleString("en-IN")} / sq yd`],
                      ["Built / Active Plots", "Plot 9 (Guest House) · Plots 7, 14, 17A, 21 (Under Construction)"],
                    ].map(([k, v]) => (
                      <tr key={k} className="bg-white/[0.02]">
                        <td className="px-4 py-2.5 font-semibold text-slate-400 w-44">{k}</td>
                        <td className="px-4 py-2.5 text-slate-100 font-medium">{v}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="space-y-2">
                <h3 className="text-sm font-bold text-white">Venture Highlights</h3>
                <div className="grid sm:grid-cols-2 gap-2.5">
                  {PROJECT_INFO.highlights.map((h) => (
                    <div
                      key={h}
                      className="rounded-xl border border-white/8 bg-white/[0.03] px-3.5 py-2.5 flex items-start gap-2 text-xs text-slate-200"
                    >
                      <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0 mt-0.5" />
                      <span>{h}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {activeModalTab === "brochure" && (
            <div className="space-y-4">
              <div className="rounded-2xl border border-amber-400/30 bg-gradient-to-br from-amber-400/12 to-white/[0.02] p-5 flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h3 className="font-bold text-base text-white">
                    Kubera Phase 1 — Live Availability Sheet
                  </h3>
                  <p className="text-xs text-slate-300 mt-1 max-w-md">
                    Instantly generated directly from current live plot statuses ({stats.available} available, {stats.sold} sold) — never outdated like static embedded PDFs.
                  </p>
                </div>
                <button
                  onClick={downloadLiveSummaryBrochure}
                  className="inline-flex items-center gap-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-[#12151b] font-bold text-xs px-4 py-2.5 transition cursor-pointer"
                >
                  <Download className="h-4 w-4" />
                  Download Live Brochure
                </button>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
                <span className="text-xs font-semibold text-slate-300">
                  Attach Custom Brochure / Price Sheet (PDF, Word, Excel, Images)
                </span>
                <input
                  ref={docInputRef}
                  type="file"
                  accept=".pdf,.doc,.docx,.xls,.xlsx,image/*"
                  multiple
                  className="hidden"
                  onChange={(e) => handleUpload(e.target.files, "docs")}
                />
                <button
                  onClick={() => docInputRef.current?.click()}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-white/14 bg-white/6 hover:bg-white/12 text-white font-semibold text-xs px-3 py-2 transition cursor-pointer"
                >
                  <Upload className="h-3.5 w-3.5 text-amber-300" />
                  Upload documents
                </button>
              </div>

              {uploadedDocs.length > 0 && (
                <div className="space-y-2">
                  {uploadedDocs.map((d, i) => (
                    <div
                      key={i}
                      className="rounded-xl border border-white/10 bg-white/[0.04] px-3.5 py-2.5 flex items-center justify-between gap-3 text-xs"
                    >
                      <div className="min-w-0">
                        <div className="font-semibold text-white truncate">{d.name}</div>
                        <div className="text-[10.5px] text-slate-400">{d.size} · session local</div>
                      </div>
                      <a
                        href={d.url}
                        download={d.name}
                        className="shrink-0 rounded-lg bg-white/10 hover:bg-white/18 px-3 py-1.5 font-semibold text-amber-200 transition"
                      >
                        Download
                      </a>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
