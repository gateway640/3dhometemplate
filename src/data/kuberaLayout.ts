import type {
  PlotDefinition,
  PlotFacing,
  PlotKind,
  PlotStatus,
  Point2D,
} from "@/types/plot";

export const RATE_PER_SQ_YD = 13000;
export const SCALE_FEET_PER_UNIT = 10; // 1 scene unit = 10 ft

/**
 * Verified Available plot IDs (29 plots) — matches the live Kubera venture status.
 * Remaining 65 plots are Sold (total = 94 plots).
 */
export const AVAILABLE_PLOT_IDS = new Set<string>([
  "29",
  "33",
  "34",
  "37",
  "49",
  "59",
  "60",
  "65",
  "66",
  "68",
  "69",
  "70",
  "71",
  "72",
  "73",
  "74",
  "75",
  "76",
  "77",
  "80",
  "81",
  "82",
  "83",
  "84",
  "86",
  "87",
  "88",
  "89",
  "90",
]);

function rectPoly(x1: number, z1: number, x2: number, z2: number): Point2D[] {
  const minX = Math.min(x1, x2);
  const maxX = Math.max(x1, x2);
  const minZ = Math.min(z1, z2);
  const maxZ = Math.max(z1, z2);
  return [
    [minX, minZ],
    [maxX, minZ],
    [maxX, maxZ],
    [minX, maxZ],
  ];
}

function polyStats(poly: Point2D[]) {
  let minX = Infinity;
  let maxX = -Infinity;
  let minZ = Infinity;
  let maxZ = -Infinity;
  let cx = 0;
  let cz = 0;
  for (const [x, z] of poly) {
    if (x < minX) minX = x;
    if (x > maxX) maxX = x;
    if (z < minZ) minZ = z;
    if (z > maxZ) maxZ = z;
  }
  // Signed area centroid for accurate label placement on triangles/trapezoids
  let signedArea = 0;
  for (let i = 0; i < poly.length; i++) {
    const [x0, z0] = poly[i];
    const [x1, z1] = poly[(i + 1) % poly.length];
    const a = x0 * z1 - x1 * z0;
    signedArea += a;
    cx += (x0 + x1) * a;
    cz += (z0 + z1) * a;
  }
  signedArea *= 0.5;
  if (Math.abs(signedArea) > 1e-5) {
    cx /= 6 * signedArea;
    cz /= 6 * signedArea;
  } else {
    cx = (minX + maxX) * 0.5;
    cz = (minZ + maxZ) * 0.5;
  }
  const width = maxX - minX;
  const depth = maxZ - minZ;
  return {
    areaSqYd: Number(((Math.abs(signedArea) * 100) / 9).toFixed(2)),
    center: [cx, cz] as Point2D,
    bounds: { minX, maxX, minZ, maxZ, width, depth },
  };
}

function edgeLengthFt(a: Point2D, b: Point2D) {
  return Number((Math.hypot(b[0] - a[0], b[1] - a[1]) * SCALE_FEET_PER_UNIT).toFixed(2));
}

function numericSortKey(id: string): number {
  const m = id.match(/^(\d+)([A-Z]?)$/i);
  if (!m) return 9999;
  const base = parseInt(m[1], 10);
  const suf = m[2] ? m[2].toUpperCase().charCodeAt(0) - 64 : 0;
  return base * 10 + suf;
}

interface PlotSpec {
  id: string;
  phase: "401-1,2" | "376";
  polygon: Point2D[];
  facing: PlotFacing;
  kind?: PlotKind;
  roadWidthFt?: number;
  overrideArea?: number;
  overrideDims?: { n: number; e: number; s: number; w: number };
  overrideSize?: string;
  structure?: "none" | "guest_house" | "under_construction";
  constructionStage?: 1 | 2 | 3 | 4;
  labelScale?: number;
}

/**
 * Small chamfer inset per plot so extruded slabs sit cleanly with dark architectural seam gaps
 * (matching the crisp maquette visual language of the reference app).
 */
function buildPlot(spec: PlotSpec): PlotDefinition {
  const stats = polyStats(spec.polygon);
  const status: PlotStatus = AVAILABLE_PLOT_IDS.has(spec.id) ? "available" : "sold";

  let dims = spec.overrideDims;
  if (!dims) {
    if (spec.polygon.length === 4) {
      const [tl, tr, br, bl] = spec.polygon;
      dims = {
        n: edgeLengthFt(tl, tr),
        e: edgeLengthFt(tr, br),
        s: edgeLengthFt(br, bl),
        w: edgeLengthFt(bl, tl),
      };
    } else {
      dims = {
        n: Number((stats.bounds.width * 10).toFixed(1)),
        e: Number((stats.bounds.depth * 10).toFixed(1)),
        s: Number((stats.bounds.width * 10).toFixed(1)),
        w: Number((stats.bounds.depth * 10).toFixed(1)),
      };
    }
  }

  const areaSqYd = spec.overrideArea ?? stats.areaSqYd;
  const fmtDim = (v: number) => (Number.isInteger(v) ? `${v}'` : `${v.toFixed(1).replace(/\.0$/, "")}'`);
  const sizeLabel =
    spec.overrideSize ??
    `${fmtDim(dims.n)} × ${fmtDim(dims.e)}`;

  const minSpan = Math.min(stats.bounds.width, stats.bounds.depth);
  const computedLabelScale =
    spec.labelScale ?? Math.max(0.55, Math.min(1.25, minSpan * 0.36));

  return {
    id: spec.id,
    numericOrder: numericSortKey(spec.id),
    phase: spec.phase,
    status,
    areaSqYd,
    sizeLabel,
    ratePerSqYd: RATE_PER_SQ_YD,
    roadWidthFt: spec.roadWidthFt ?? 30,
    facing: spec.facing,
    kind: spec.kind ?? "Regular",
    dimensions: dims,
    structure: spec.structure ?? "none",
    constructionStage: spec.constructionStage,
    polygon: spec.polygon,
    center: stats.center,
    bounds: stats.bounds,
    labelScale: computedLabelScale,
  };
}

/**
 * Exact coordinate blueprint (1 unit = 10 ft, X = East+, Z = South+, layout centered around X ≈ -8, Z ≈ -2).
 * Every row, column, sub-plot, road junction, canal notch, triangular plot 64, and named parcel
 * matches the real Kubera – Gomatha Realtors layout.
 */
function generatePlots(): PlotDefinition[] {
  const plots: PlotDefinition[] = [];
  const gap = 0.08; // crisp separation seam between adjacent slabs

  const pushRect = (
    id: string,
    phase: "401-1,2" | "376",
    x1: number,
    z1: number,
    x2: number,
    z2: number,
    facing: PlotFacing,
    extra: Partial<Omit<PlotSpec, "id" | "phase" | "polygon" | "facing">> = {}
  ) => {
    plots.push(
      buildPlot({
        id,
        phase,
        polygon: rectPoly(x1 + gap, z1 + gap, x2 - gap, z2 - gap),
        facing,
        ...extra,
      })
    );
  };

  // ---------------------------------------------------------------------------
  // BLOCK E1-NORTH (Survey 401-1,2): East col [1..7] & West col [11..17A]
  // Block X: [12.0, 21.4], split X = 16.8 (4.8 west, 4.6 east)
  // ---------------------------------------------------------------------------
  const e1EastIds = ["1", "2", "2A", "3", "4", "5", "6"];
  const e1RowH = 1.92;
  const e1TopZ = -16.4;
  e1EastIds.forEach((id, i) => {
    const z1 = e1TopZ + i * e1RowH;
    const z2 = z1 + e1RowH;
    pushRect(id, "401-1,2", 16.8, z1, 21.4, z2, i === 0 ? "East & North" : "East", {
      kind: i === 0 ? "Corner" : "Regular",
      overrideArea: 100.0,
      overrideSize: "46' × 19.6'",
      labelScale: 0.62,
    });
  });
  // Plot 7 — large SE corner of E1-N, UNDER CONSTRUCTION (stage 1)
  pushRect("7", "401-1,2", 16.8, e1TopZ + 7 * e1RowH, 21.4, 1.6, "East & South", {
    kind: "Corner",
    overrideArea: 222.0,
    structure: "under_construction",
    constructionStage: 1,
    labelScale: 0.85,
  });

  // West column of E1-N: 17A (top, under construction stage 4), 17, 16A, 16, 15, 14 (under construction stage 2), 13, 12, 11
  plots.push(
    buildPlot({
      id: "17A",
      phase: "401-1,2",
      polygon: [
        [12.0 + gap, -19.0 + gap],
        [16.8 - gap, -17.6 + gap],
        [16.8 - gap, -16.4 - gap],
        [12.0 + gap, -16.4 - gap],
      ],
      facing: "West & North",
      kind: "Corner",
      overrideArea: 100.0,
      overrideSize: "48' × 19'",
      structure: "under_construction",
      constructionStage: 4,
      labelScale: 0.6,
    })
  );
  const e1WestIds = ["17", "16A", "16", "15", "14", "13", "12"];
  e1WestIds.forEach((id, i) => {
    const z1 = e1TopZ + i * e1RowH;
    const z2 = z1 + e1RowH;
    pushRect(id, "401-1,2", 12.0, z1, 16.8, z2, "West", {
      overrideArea: 100.0,
      overrideSize: "48' × 18.8'",
      structure: id === "14" ? "under_construction" : "none",
      constructionStage: id === "14" ? 2 : undefined,
      labelScale: 0.6,
    });
  });
  pushRect("11", "401-1,2", 12.0, e1TopZ + 7 * e1RowH, 16.8, 1.6, "West & South", {
    kind: "Corner",
    overrideArea: 222.0,
    overrideSize: "48' × 41.6'",
    labelScale: 0.85,
  });

  // ---------------------------------------------------------------------------
  // BLOCK E1-SOUTH (Survey 401-1,2): 10, 8A, 8 (north), 9 (Guest House), 59, 60, 61, 61A (south)
  // Cross road is Z = [1.6, 4.6]; South road is Z = [19.4, 22.4]
  // ---------------------------------------------------------------------------
  pushRect("10", "401-1,2", 12.0, 4.6, 15.4, 10.6, "West & North", {
    kind: "Corner",
    overrideArea: 220.0,
    overrideSize: "34' × 58'",
    labelScale: 0.82,
  });
  pushRect("8A", "401-1,2", 15.4, 4.6, 18.4, 10.6, "North", {
    overrideArea: 200.0,
    overrideSize: "30' × 60'",
    labelScale: 0.78,
  });
  pushRect("8", "401-1,2", 18.4, 4.6, 21.4, 10.6, "East & North", {
    kind: "Corner",
    overrideArea: 200.0,
    overrideSize: "30' × 60'",
    labelScale: 0.82,
  });

  // Plot 9 — Iconic Built Guest House (exact card specs: 402.37 sq yd, N 94', E 41', S 84.83', W 40', Facing West)
  plots.push(
    buildPlot({
      id: "9",
      phase: "401-1,2",
      polygon: [
        [12.0 + gap, 10.6 + gap],
        [21.4 - gap, 10.6 + gap],
        [20.5 - gap, 14.6 - gap],
        [12.0 + gap, 14.6 - gap],
      ],
      facing: "West",
      kind: "Regular",
      roadWidthFt: 30,
      overrideArea: 402.37,
      overrideSize: "94' × 41'",
      overrideDims: { n: 94, e: 41, s: 84.83, w: 40 },
      structure: "guest_house",
      labelScale: 0.9,
    })
  );

  // South strip of E1-S: 59, 60 (Available!), 61, 61A (Sold)
  const southE1Widths = [
    { id: "59", w: 2.25, area: 116 },
    { id: "60", w: 2.15, area: 111 },
    { id: "61", w: 2.1, area: 109 },
    { id: "61A", w: 2.0, area: 104 },
  ];
  let curX = 12.0;
  southE1Widths.forEach(({ id, w, area }, idx) => {
    pushRect(id, "401-1,2", curX, 14.6, curX + w, 19.4, idx === 0 ? "West & South" : "South", {
      kind: idx === 0 || idx === 3 ? "Corner" : "Regular",
      overrideArea: area,
      overrideSize: `${Math.round(w * 10)}' × 48'`,
      labelScale: 0.64,
    });
    curX += w;
  });

  // ---------------------------------------------------------------------------
  // BLOCK E2-NORTH (Survey 401-1,2): West [31..38] & East [18..24]
  // Block X: [-1.0, 9.0], split at X = 4.0 (5.0 = 50' deep each)
  // ---------------------------------------------------------------------------
  pushRect("38", "401-1,2", -1.0, -24.1, 4.0, -21.5, "West & North", {
    kind: "Corner",
    overrideArea: 144.0,
    overrideSize: "50' × 26'",
    labelScale: 0.72,
  });
  const e2WestMidIds = ["37", "36", "35", "34", "33", "32"];
  e2WestMidIds.forEach((id, i) => {
    const z1 = -21.5 + i * 3.0;
    pushRect(id, "401-1,2", -1.0, z1, 4.0, z1 + 3.0, "West", {
      overrideArea: 166.67,
      overrideSize: "50' × 30'",
      labelScale: 0.85,
    });
  });
  pushRect("31", "401-1,2", -1.0, -3.5, 4.0, 1.6, "West & South", {
    kind: "Corner",
    overrideArea: 283.0,
    overrideSize: "50' × 51'",
    labelScale: 0.95,
  });

  // East column: 18 (tall), 19, 20, 21 (UNDER CONSTRUCTION stage 3), 22, 23, 24 (tall)
  pushRect("18", "401-1,2", 4.0, -22.8, 9.0, -18.5, "East & North", {
    kind: "Corner",
    overrideArea: 239.0,
    overrideSize: "50' × 43'",
    labelScale: 0.86,
  });
  const e2EastMidIds = ["19", "20", "21", "22", "23"];
  e2EastMidIds.forEach((id, i) => {
    const z1 = -18.5 + i * 3.0;
    pushRect(id, "401-1,2", 4.0, z1, 9.0, z1 + 3.0, "East", {
      overrideArea: 166.67,
      overrideSize: "50' × 30'",
      structure: id === "21" ? "under_construction" : "none",
      constructionStage: id === "21" ? 3 : undefined,
      labelScale: 0.85,
    });
  });
  pushRect("24", "401-1,2", 4.0, -3.5, 9.0, 1.6, "East & South", {
    kind: "Corner",
    overrideArea: 283.0,
    overrideSize: "50' × 51'",
    labelScale: 0.95,
  });

  // ---------------------------------------------------------------------------
  // BLOCK E2-SOUTH (Survey 401-1,2): West [30, 29, 28], East [25, 26, 27], South [56, 57, 58]
  // ---------------------------------------------------------------------------
  pushRect("30", "401-1,2", -1.0, 4.6, 4.0, 8.6, "West & North", {
    kind: "Corner",
    overrideArea: 222.22,
    overrideSize: "50' × 40'",
    labelScale: 0.92,
  });
  // Plot 29 — Exact card verified from reference screenshot!
  pushRect("29", "401-1,2", -1.0, 8.6, 4.0, 11.6, "West", {
    kind: "Regular",
    roadWidthFt: 30,
    overrideArea: 166.67,
    overrideSize: "50' × 30'",
    overrideDims: { n: 50, e: 30, s: 50, w: 30 },
    labelScale: 0.9,
  });
  pushRect("28", "401-1,2", -1.0, 11.6, 4.0, 14.6, "West", {
    overrideArea: 166.67,
    overrideSize: "50' × 30'",
    labelScale: 0.86,
  });

  pushRect("25", "401-1,2", 4.0, 4.6, 9.0, 8.6, "East & North", {
    kind: "Corner",
    overrideArea: 222.22,
    overrideSize: "50' × 40'",
    labelScale: 0.92,
  });
  pushRect("26", "401-1,2", 4.0, 8.6, 9.0, 11.6, "East", {
    overrideArea: 166.67,
    overrideSize: "50' × 30'",
    labelScale: 0.86,
  });
  pushRect("27", "401-1,2", 4.0, 11.6, 9.0, 14.6, "East", {
    overrideArea: 166.67,
    overrideSize: "50' × 30'",
    labelScale: 0.86,
  });

  // South-facing trio 56, 57, 58 directly south of 28/27
  const southE2W = 10.0 / 3;
  ["56", "57", "58"].forEach((id, i) => {
    const x1 = -1.0 + i * southE2W;
    pushRect(id, "401-1,2", x1, 14.6, x1 + southE2W, 19.4, i === 0 ? "West & South" : i === 2 ? "East & South" : "South", {
      kind: i === 0 || i === 2 ? "Corner" : "Regular",
      overrideArea: 177.0,
      overrideSize: "33' × 48'",
      labelScale: 0.78,
    });
  });

  // ---------------------------------------------------------------------------
  // BLOCK E3 (Survey 401-1,2): Single column 40..55 (Plot 39 skipped in layout)
  // Block X: [-8.2, -4.0]
  // ---------------------------------------------------------------------------
  const e3NorthIds = ["40", "41", "42", "43", "44", "45", "46", "47", "48"];
  const e3NZ = -22.2;
  const e3NH = 2.7;
  e3NorthIds.forEach((id, i) => {
    const z1 = e3NZ + i * e3NH;
    const z2 = i === e3NorthIds.length - 1 ? z1 + 3.2 : z1 + e3NH;
    pushRect(id, "401-1,2", -8.2, z1, -4.0, z2, i === 0 ? "East & North" : "East", {
      kind: i === 0 ? "Corner" : "Regular",
      overrideArea: i === e3NorthIds.length - 1 ? 149 : 126,
      labelScale: 0.72,
    });
  });

  // Plot 49 (Available, 140 sq yd) directly across from Mid Cross-Road
  const e3SZ = e3NZ + 8 * e3NH + 3.2; // 2.6
  pushRect("49", "401-1,2", -8.2, e3SZ, -4.0, e3SZ + 3.0, "East", {
    overrideArea: 140.0,
    overrideSize: "42' × 30'",
    labelScale: 0.76,
  });
  const e3SouthIds = ["50", "51", "52", "53", "54"];
  e3SouthIds.forEach((id, i) => {
    const z1 = e3SZ + 3.0 + i * 3.0;
    pushRect(id, "401-1,2", -8.2, z1, -4.0, z1 + 3.0, "East", {
      overrideArea: 140.0,
      overrideSize: "42' × 30'",
      labelScale: 0.76,
    });
  });
  // Plot 55 — tapered wedge at the Entrance Road bend
  plots.push(
    buildPlot({
      id: "55",
      phase: "401-1,2",
      polygon: [
        [-8.2 + gap, 20.6 + gap],
        [-4.0 - gap, 20.6 + gap],
        [-4.0 - gap, 23.8 - gap],
        [-5.2 + gap, 23.0 - gap],
        [-6.9 + gap, 21.6 - gap],
      ],
      facing: "East & South",
      kind: "Corner",
      overrideArea: 92.0,
      overrideSize: "42' × 20' (tapered)",
      labelScale: 0.56,
    })
  );

  // ---------------------------------------------------------------------------
  // SOUTH EDGE BLOCK (Survey 401-1,2): Plot 63 (long wide), Plot 62 (SE corner)
  // Facing North onto Road-South (Z = [19.4, 22.4])
  // ---------------------------------------------------------------------------
  pushRect("63", "401-1,2", -0.6, 22.4, 17.8, 25.8, "North", {
    overrideArea: 695.0,
    overrideSize: "184' × 34'",
    labelScale: 0.9,
  });
  pushRect("62", "401-1,2", 18.0, 22.4, 21.4, 25.8, "North", {
    kind: "Corner",
    overrideArea: 128.0,
    overrideSize: "34' × 34'",
    labelScale: 0.74,
  });

  // ---------------------------------------------------------------------------
  // SURVEY 376 (NW & WEST PHASE): Plots 64..90 (27 plots)
  // Note: WestMain Road X = [-12.6, -8.2]; NW E-W Road Z = [-16.3, -13.5];
  //       SW E-W Road Z = [0.0, 2.8]; FarWest N-S Road X = [-25.0, -22.2]
  // ---------------------------------------------------------------------------
  // Iconic northern spire: 64 (triangle), 65 (248 sq yd, Avail), 66 (159 sq yd, Avail)
  plots.push(
    buildPlot({
      id: "64",
      phase: "376",
      polygon: [
        [-16.4 + gap, -34.8],
        [-12.6 - gap, -28.6 - gap],
        [-16.4 + gap, -28.6 - gap],
      ],
      facing: "East",
      kind: "Irregular",
      roadWidthFt: 30,
      overrideArea: 130.0,
      overrideSize: "Triangular apex",
      labelScale: 0.65,
    })
  );
  plots.push(
    buildPlot({
      id: "65",
      phase: "376",
      polygon: [
        [-16.4 + gap, -28.6 + gap],
        [-12.6 - gap, -28.6 + gap],
        [-12.6 - gap, -24.4 - gap],
        [-16.4 + gap, -24.4 - gap],
      ],
      facing: "East",
      kind: "Irregular",
      roadWidthFt: 30,
      overrideArea: 248.0,
      overrideSize: "38' × 42' (est.)",
      labelScale: 0.78,
    })
  );
  pushRect("66", "376", -16.4, -24.4, -12.6, -21.2, "East", {
    roadWidthFt: 30,
    overrideArea: 159.0,
    overrideSize: "38' × 32'",
    labelScale: 0.74,
  });

  // North Row: 67 (Sold, under 66 corner) + 68..75 (ALL Available!)
  pushRect("67", "376", -16.4, -21.2, -12.6, -16.3, "South", {
    kind: "Corner",
    overrideArea: 162.0,
    overrideSize: "38' × 49'",
    labelScale: 0.76,
  });
  const northRowSpecs = [
    { id: "68", w: 2.75, area: 150 },
    { id: "69", w: 2.35, area: 126 },
    { id: "70", w: 2.35, area: 127 },
    { id: "71", w: 2.8, area: 154 },
    { id: "72", w: 2.25, area: 122 },
    { id: "73", w: 2.45, area: 131 },
    { id: "74", w: 2.6, area: 142 },
    { id: "75", w: 2.75, area: 150 },
  ];
  let nx = -16.4;
  northRowSpecs.forEach(({ id, w, area }) => {
    const x2 = nx;
    const x1 = nx - w;
    pushRect(id, "376", x1, -21.2, x2, -16.3, "South", {
      overrideArea: area,
      overrideSize: `${Math.round(w * 10)}' × 49'`,
      labelScale: 0.62,
    });
    nx = x1;
  });

  // Center block of Survey 376: East col [86..90] & West col [85..81]
  // Block X: [-22.2, -12.6], split X = -17.4 (4.8 each)
  // Block Z: [-13.5, 0.0], 5 rows × 2.7 = 13.5
  const c376East = [
    { id: "86", area: 171 },
    { id: "87", area: 147 },
    { id: "88", area: 147 },
    { id: "89", area: 147 },
    { id: "90", area: 154 },
  ];
  const c376West = [
    { id: "85", area: 152 },
    { id: "84", area: 147 },
    { id: "83", area: 147 },
    { id: "82", area: 147 },
    { id: "81", area: 190 },
  ];
  c376East.forEach(({ id, area }, i) => {
    const z1 = -13.5 + i * 2.7;
    pushRect(id, "376", -17.4, z1, -12.6, z1 + 2.7, i === 0 ? "East & North" : i === 4 ? "East & South" : "East", {
      kind: i === 0 || i === 4 ? "Corner" : "Regular",
      overrideArea: area,
      overrideSize: "48' × 27'",
      labelScale: 0.72,
    });
  });
  c376West.forEach(({ id, area }, i) => {
    const z1 = -13.5 + i * 2.7;
    pushRect(id, "376", -22.2, z1, -17.4, z1 + 2.7, i === 0 ? "West & North" : i === 4 ? "West & South" : "West", {
      kind: i === 0 || i === 4 ? "Corner" : "Regular",
      overrideArea: area,
      overrideSize: "48' × 27'",
      labelScale: 0.72,
    });
  });

  // Far-West block of Survey 376: 76, 77, 78, 79, 80 (facing East onto FarWest N-S Road)
  const fwSpecs = [
    { id: "76", h: 3.3, w: 4.1, area: 185 },
    { id: "77", h: 2.9, w: 4.8, area: 159 },
    { id: "78", h: 2.6, w: 4.4, area: 127 },
    { id: "79", h: 2.4, w: 4.4, area: 117 },
    { id: "80", h: 2.3, w: 4.4, area: 101 },
  ];
  let fz = -13.5;
  fwSpecs.forEach(({ id, h, w, area }, i) => {
    pushRect(id, "376", -25.0 - w, fz, -25.0, fz + h, i === 0 ? "East & North" : i === 4 ? "East & South" : "East", {
      kind: i === 0 || i === 4 ? "Corner" : "Regular",
      overrideArea: area,
      overrideSize: `${Math.round(w * 10)}' × ${Math.round(h * 10)}'`,
      labelScale: 0.68,
    });
    fz += h;
  });

  return plots.sort((a, b) => a.numericOrder - b.numericOrder);
}

export const KUBERA_PLOTS: PlotDefinition[] = generatePlots();

export const PLOT_MAP: Record<string, PlotDefinition> = Object.fromEntries(
  KUBERA_PLOTS.map((p) => [p.id, p])
);

/**
 * Exact center point of the entire layout for hero framing & turntable orbit.
 */
export const LAYOUT_CENTER: [number, number, number] = [-7.5, 0, -1.5];

/**
 * Road asphalt polygons (clean flat slabs slightly below plot top height for zero z-fighting).
 */
export interface RoadRect {
  x1: number;
  z1: number;
  x2: number;
  z2: number;
  axis?: "x" | "z" | "junction";
}

export const INTERNAL_ROADS: RoadRect[] = [
  // Main Central N-S Avenue (between Block E3 and Block E2)
  { x1: -4.0, z1: -24.2, x2: -1.0, z2: 26.2, axis: "z" },
  // East N-S Avenue (between Block E2 and Block E1)
  { x1: 9.0, z1: -22.6, x2: 12.0, z2: 22.4, axis: "z" },
  // WestMain N-S Connector (west of 40..48, meeting 64..66 & 86..90)
  { x1: -12.6, z1: -25.0, x2: -8.2, z2: 2.8, axis: "z" },
  // Far-West N-S Street (between 81..85 and 76..80)
  { x1: -25.0, z1: -16.3, x2: -22.2, z2: 2.8, axis: "z" },
  // Mid E-W Cross Road (between north and south blocks of Phase 401)
  { x1: -4.0, z1: 1.6, x2: 21.8, z2: 4.6, axis: "x" },
  // South E-W Road (between 56..61A and 62..63)
  { x1: -4.0, z1: 19.4, x2: 21.8, z2: 22.4, axis: "x" },
  // NW E-W Street (south of 67..75, north of 85/86 & 76)
  { x1: -36.8, z1: -16.3, x2: -8.2, z2: -13.5, axis: "x" },
  // SW E-W Street (south of 80..90, feeds Named Parcel)
  { x1: -40.8, z1: 0.0, x2: -8.2, z2: 2.8, axis: "x" },
];

/**
 * Smooth Catmull-Rom curve for the Entrance Road extending south from Main Central Avenue
 * towards the Pendurthi–Kothavalasa approach road (fixes jagged ribbon folds in reference app!).
 */
export const ENTRANCE_ROAD_POINTS: Point2D[] = [
  [-2.5, 25.0],
  [-2.5, 28.5],
  [-2.6, 33.0],
  [-3.2, 38.5],
  [-4.6, 44.0],
  [-6.8, 49.5],
  [-9.5, 55.0],
];

/**
 * West Highway / Approach Bypass (inspired by real satellite context).
 */
export const WEST_HIGHWAY_POINTS: Point2D[] = [
  [-22.0, -245.0],
  [-36.0, -152.0],
  [-52.0, -52.0],
  [-54.5, -28.0],
  [-58.0, 0.0],
  [-62.5, 26.0],
  [-68.0, 52.0],
  [-74.0, 82.0],
  [-92.0, 165.0],
  [-110.0, 245.0],
];

/**
 * Named parcel (from layout) — light warm-stone subdivided reserve on the west flank.
 */
export const NAMED_PARCELS: Point2D[][] = [
  // NW parcel box directly west of 76..79
  rectPoly(-36.2, -13.5, -29.8, -5.2),
  rectPoly(-36.2, -5.0, -29.8, 0.0),
  // SW subdivided strips south of SW E-W road
  rectPoly(-41.2, 3.0, -37.0, 12.6),
  rectPoly(-36.8, 3.0, -33.8, 12.6),
  rectPoly(-33.6, 3.0, -22.2, 11.4),
];

/**
 * Outer yellow/gold site boundary perimeter wrapping all 94 plots & named parcel.
 */
export const SITE_PERIMETER: Point2D[] = [
  [-16.8, -36.0],
  [-12.0, -28.5],
  [-12.0, -25.4],
  [-7.4, -25.4],
  [-4.0, -24.7],
  [4.3, -24.6],
  [9.6, -23.3],
  [12.0, -19.6],
  [21.9, -16.8],
  [21.9, 10.6],
  [21.0, 15.0],
  [21.9, 20.0],
  [21.9, 26.4],
  [-0.9, 26.4],
  [-4.2, 24.8],
  [-8.6, 21.2],
  [-8.6, 3.4],
  [-21.8, 3.4],
  [-22.0, 12.2],
  [-42.0, 13.4],
  [-41.5, 2.5],
  [-36.9, 2.5],
  [-37.2, -21.8],
  [-16.9, -21.8],
  [-16.9, -28.8],
];

/**
 * East / NE Site Perimeter Canal / Water Drain Strip (light blue animated water shader).
 */
export const SITE_CANAL_POLYGONS: Point2D[][] = [
  // East flank strip next to Plot 8 & 9 & 1..7
  [
    [22.1, -16.6],
    [23.7, -16.6],
    [23.7, 10.6],
    [22.7, 14.8],
    [23.4, 19.6],
    [21.9, 19.6],
    [21.1, 14.8],
    [22.1, 10.6],
  ],
  // Small iconic blue wedge north-east of Plot 40 / east of Plot 66
  [
    [-12.1, -24.8],
    [-8.2, -22.8],
    [-8.2, -24.8],
  ],
];

/**
 * Wide curved natural river/seasonal canal running NW-to-SE north-east of the venture
 * (inspired by the real satellite photo of Chinthalapalem / Kothavalasa!).
 */
export const OUTER_RIVER_POINTS: Point2D[] = [
  [-250.0, -173.0],
  [-175.0, -132.0],
  [-95.0, -89.0],
  [-34.0, -56.0],
  [-14.0, -45.0],
  [6.0, -35.0],
  [26.0, -24.0],
  [46.0, -13.0],
  [68.0, -2.0],
  [90.0, 10.0],
  [165.0, 51.0],
  [255.0, 100.0],
];

/**
 * White concrete curb platforms beneath each plot cluster for crisp architectural edges.
 */
export const BLOCK_CURB_PADS: Array<{ x1: number; z1: number; x2: number; z2: number }> = [
  { x1: 11.7, z1: -19.2, x2: 21.7, z2: 1.9 }, // E1-N
  { x1: 11.7, z1: 4.3, x2: 21.7, z2: 19.7 }, // E1-S
  { x1: -1.3, z1: -24.4, x2: 9.3, z2: 1.9 }, // E2-N
  { x1: -1.3, z1: 4.3, x2: 9.3, z2: 19.7 }, // E2-S
  { x1: -8.5, z1: -22.5, x2: -3.7, z2: 23.6 }, // E3
  { x1: -0.9, z1: 22.1, x2: 21.7, z2: 26.1 }, // South 62-63
  { x1: -22.5, z1: -13.8, x2: -12.3, z2: 0.3 }, // 376 Center
  { x1: -30.1, z1: -13.8, x2: -24.7, z2: 0.3 }, // 376 Far-West
  { x1: -37.0, z1: -21.5, x2: -12.3, z2: -16.0 }, // 67-75 North
];

/**
 * Roadside illustrative tree positions (neem/mango/palm mix) lining internal avenues cleanly
 * outside plot polygons and road drive lanes.
 */
export interface TreePlacement {
  pos: Point2D;
  scale: number;
  kind: "broadleaf" | "palm" | "ornamental";
  seed: number;
}

export function generateRoadsideTrees(): TreePlacement[] {
  const trees: TreePlacement[] = [];
  let s = 1;
  const add = (x: number, z: number, kind: TreePlacement["kind"] = "broadleaf", scale = 1) => {
    trees.push({ pos: [x, z], scale, kind, seed: s++ * 1.37 });
  };

  // Along Main Central Avenue (west curb x=-3.85, east curb x=-1.15)
  for (let z = -20; z <= 22; z += 4.6) {
    if (Math.abs(z - 3.1) > 2.2 && Math.abs(z - 20.9) > 2.0) {
      add(-3.82, z, z % 9.2 === 0 ? "palm" : "broadleaf", 0.92 + ((s * 17) % 25) / 100);
      add(-1.18, z + 1.8, "broadleaf", 0.88 + ((s * 13) % 22) / 100);
    }
  }

  // Along East Avenue (between E2 & E1: x=9.18 & x=11.82)
  for (let z = -19; z <= 18; z += 4.8) {
    if (Math.abs(z - 3.1) > 2.2) {
      add(9.18, z, "broadleaf", 0.85 + ((s * 11) % 20) / 100);
      add(11.82, z + 2.0, z > 8 && z < 16 ? "ornamental" : "broadleaf", 0.84 + ((s * 19) % 22) / 100);
    }
  }

  // Along WestMain Connector (east curb x=-8.4, west curb x=-12.35)
  for (let z = -22; z <= -1; z += 5.0) {
    if (Math.abs(z - -14.9) > 2.3) {
      add(-8.38, z, "broadleaf", 0.88);
      add(-12.35, z + 1.8, "palm", 0.96);
    }
  }

  // Along NW E-W Street (north curb z=-16.1, south curb z=-13.7)
  for (let x = -34; x <= -14; x += 4.8) {
    add(x, -16.1, "ornamental", 0.8);
    if (Math.abs(x - -23.6) > 2.2) {
      add(x + 1.8, -13.7, "broadleaf", 0.86);
    }
  }

  // Along SW E-W Street
  for (let x = -38; x <= -14; x += 5.2) {
    if (Math.abs(x - -23.6) > 2.2) {
      add(x, 2.55, "broadleaf", 0.88);
    }
  }

  // Along South E-W Road (north of 62/63 — keep center clear of billboard sightline!)
  for (let x = 1; x <= 19; x += 5.2) {
    if (Math.abs(x - 10.5) > 2.4 && Math.abs(x - 6.2) > 2.2) {
      add(x, 22.15, "palm", 0.95);
    }
  }

  // Along Entrance Road avenue (wide welcoming palm avenue clear of arch text!)
  for (let i = 1; i < ENTRANCE_ROAD_POINTS.length; i++) {
    const [x, z] = ENTRANCE_ROAD_POINTS[i];
    if (z < 29.5) continue;
    add(x - 3.2, z, "palm", 1.05 + (i % 2) * 0.12);
    add(x + 3.2, z, "palm", 1.05 + ((i + 1) % 2) * 0.12);
  }

  return trees;
}

export const ROADSIDE_TREES: TreePlacement[] = generateRoadsideTrees();

/**
 * Streetlamp placements with direction the curved arm points (toward the road centerline).
 */
export interface LampPlacement {
  pos: Point2D;
  rotY: number;
}

export const STREET_LAMPS: LampPlacement[] = [
  // Main Central Avenue (positioned cleanly at MIDPOINTS between trees — zero canopy clipping!)
  ...[-17.7, -8.5, 0.2, 9.9, 19.1].map((z) => ({ pos: [-3.92, z] as Point2D, rotY: Math.PI / 2 })),
  ...[-15.9, -6.7, 7.1, 16.3].map((z) => ({ pos: [-1.08, z] as Point2D, rotY: -Math.PI / 2 })),
  // East Avenue (midpoints between 4.8-spaced trees)
  ...[-16.6, -7.0, 7.4, 17.0].map((z) => ({ pos: [9.08, z] as Point2D, rotY: Math.PI / 2 })),
  ...[-14.6, -5.0, 9.4].map((z) => ({ pos: [11.92, z] as Point2D, rotY: -Math.PI / 2 })),
  // WestMain & NW/SW
  ...[-19.5, -9.5, -0.5].map((z) => ({ pos: [-8.3, z] as Point2D, rotY: -Math.PI / 2 })),
  ...[-31.6, -22.0].map((x) => ({ pos: [x, -16.2] as Point2D, rotY: 0 })),
  ...[-35.4, -19.8].map((x) => ({ pos: [x, 2.7] as Point2D, rotY: Math.PI })),
  // South Road
  ...[3.6, 14.0].map((x) => ({ pos: [x, 22.3] as Point2D, rotY: Math.PI })),
  // Entrance Road (clean spacing between palms)
  { pos: [-4.55, 30.8], rotY: Math.PI / 2 },
  { pos: [-0.55, 30.8], rotY: -Math.PI / 2 },
  { pos: [-5.65, 41.2], rotY: Math.PI / 2 },
  { pos: [-1.4, 41.2], rotY: -Math.PI / 2 },
];

/**
 * Surrounding countryside tree clusters (only shown in Countryside ground mode).
 */
export function generateCountrysideTrees(): TreePlacement[] {
  const result: TreePlacement[] = [];
  // Deterministic PRNG so SSR/hydration & layout are 100% consistent
  let seed = 42917;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  };

  for (let i = 0; i < 240; i++) {
    const angle = rand() * Math.PI * 2;
    const dist = 36 + rand() * 78;
    const x = -7 + Math.cos(angle) * dist * 1.15;
    const z = -2 + Math.sin(angle) * dist;

    // Exclude main site box & entrance road corridor
    if (x > -46 && x < 29 && z > -39 && z < 30) continue;
    if (x > -14 && x < 4 && z >= 25 && z < 60) continue;
    // Exclude river centerline rough band
    const riverZ = -35 + (x - 6) * 0.52;
    if (Math.abs(z - riverZ) < 11.5) continue;
    // Exclude west highway rough band
    const hwyX = -58 - (z * 0.17);
    if (Math.abs(x - hwyX) < 5.5) continue;

    result.push({
      pos: [x, z],
      scale: 0.95 + rand() * 1.15,
      kind: rand() > 0.72 ? "palm" : "broadleaf",
      seed: i * 3.17,
    });
  }
  return result;
}

export const COUNTRYSIDE_TREES: TreePlacement[] = generateCountrysideTrees();

/**
 * Directional traffic loop paths (smooth closed splines with zero intersection clipping).
 */
export const TRAFFIC_LOOP_MAIN: Point2D[] = [
  [-6.8, 52.0],
  [-4.0, 42.0],
  [-2.5, 32.0],
  [-1.9, 23.0],
  [-1.9, 10.0],
  [-1.9, 3.8],
  [5.0, 3.8],
  [10.9, 3.8],
  [10.9, 12.0],
  [10.9, 20.5],
  [4.0, 20.5],
  [-3.1, 20.5],
  [-3.1, 32.0],
  [-5.1, 42.0],
  [-8.0, 52.0],
];

export const TRAFFIC_LOOP_NORTH: Point2D[] = [
  [-3.1, -21.0],
  [-3.1, 2.2],
  [9.8, 2.2],
  [9.8, -18.0],
  [9.8, 2.4],
  [-3.1, 2.4],
];

export const TRAFFIC_LOOP_EAST: Point2D[] = [
  [10.1, 21.3],
  [10.1, -17.0],
  [11.0, -17.0],
  [11.0, 21.3],
  [19.5, 21.3],
  [19.5, 20.4],
];

export const TRAFFIC_LOOP_WEST376: Point2D[] = [
  [-35.0, -14.4],
  [-10.9, -14.4],
  [-10.9, 0.8],
  [-24.0, 0.8],
  [-35.0, 0.8],
  [-24.0, 1.9],
  [-10.0, 1.9],
  [-10.0, -15.4],
  [-35.0, -15.4],
];
