import * as THREE from "three";
import type { PlotStatus, PlotStyle } from "@/types/plot";

const MAX_ANISO = 16;

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d")!;
  return [canvas, ctx];
}

function finalizeTexture(
  canvas: HTMLCanvasElement,
  {
    srgb = true,
    repeatX = 1,
    repeatY = 1,
    wrap = THREE.RepeatWrapping,
  }: { srgb?: boolean; repeatX?: number; repeatY?: number; wrap?: THREE.Wrapping } = {}
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.wrapS = wrap;
  tex.wrapT = wrap;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = MAX_ANISO;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.needsUpdate = true;
  return tex;
}

// Deterministic pseudo-random generator for clean reproducible textures
function createRng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/**
 * Draws a soft radial blotch wrapped toroidally across all 9 tile offsets for 100% seamless tiling.
 */
function paintToroidalBlotch(
  ctx: CanvasRenderingContext2D,
  size: number,
  x: number,
  y: number,
  r: number,
  rgbaInner: string
) {
  for (const ox of [-size, 0, size]) {
    for (const oy of [-size, 0, size]) {
      const px = x + ox;
      const py = y + oy;
      if (px + r < 0 || px - r > size || py + r < 0 || py - r > size) continue;
      const g = ctx.createRadialGradient(px, py, r * 0.08, px, py, r);
      g.addColorStop(0, rgbaInner);
      g.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, size, size);
    }
  }
}

export interface TextureLibrary {
  asphaltMap: THREE.CanvasTexture;
  asphaltBump: THREE.CanvasTexture;
  concreteMap: THREE.CanvasTexture;
  concreteBump: THREE.CanvasTexture;
  brickMap: THREE.CanvasTexture;
  brickBump: THREE.CanvasTexture;
  roofTileMap: THREE.CanvasTexture;
  roofTileBump: THREE.CanvasTexture;
  stuccoMap: THREE.CanvasTexture;
  stuccoBump: THREE.CanvasTexture;
  graniteMap: THREE.CanvasTexture;
  grassTerrainMap: THREE.CanvasTexture;
  grassTerrainBump: THREE.CanvasTexture;
  // Color-coded mode plot maps
  plotAvailableMap: THREE.CanvasTexture;
  plotSoldMap: THREE.CanvasTexture;
  plotDimMap: THREE.CanvasTexture;
  plotSelectedMap: THREE.CanvasTexture;
  plotSurfaceBump: THREE.CanvasTexture;
  // Real-land mode authentic Andhra soil / turf plot maps
  landAvailableMap: THREE.CanvasTexture;
  landSoldMap: THREE.CanvasTexture;
  landDimMap: THREE.CanvasTexture;
  landSelectedMap: THREE.CanvasTexture;
  landSurfaceBump: THREE.CanvasTexture;
  namedParcelMap: THREE.CanvasTexture;
  entranceSignMap: THREE.CanvasTexture;
  entranceRoadLabelMap: THREE.CanvasTexture;
  softGlowMap: THREE.CanvasTexture;
  openStakeMap: THREE.CanvasTexture;
  dispose: () => void;
}

let cachedLibrary: TextureLibrary | null = null;

export function getTextureLibrary(): TextureLibrary {
  if (cachedLibrary) return cachedLibrary;

  // 1. ASPHALT PBR (weathered crushed aggregate + subtle micro-cracks & tire polish)
  const [aspC, aspCtx] = makeCanvas(512, 512);
  const [aspB, aspBCtx] = makeCanvas(512, 512);
  const rngA = createRng(101);
  aspCtx.fillStyle = "#484e57";
  aspCtx.fillRect(0, 0, 512, 512);
  aspBCtx.fillStyle = "#808080";
  aspBCtx.fillRect(0, 0, 512, 512);

  for (let i = 0; i < 36; i++) {
    paintToroidalBlotch(
      aspCtx,
      512,
      rngA() * 512,
      rngA() * 512,
      36 + rngA() * 88,
      rngA() > 0.5 ? "rgba(255,255,255,0.045)" : "rgba(0,0,0,0.06)"
    );
  }
  for (let i = 0; i < 32000; i++) {
    const x = rngA() * 512;
    const y = rngA() * 512;
    const s = 1 + rngA() * 1.6;
    const tone = Math.floor(54 + rngA() * 72);
    aspCtx.fillStyle = `rgb(${tone},${tone + 2},${tone + 5})`;
    aspCtx.fillRect(x, y, s, s);
    const bt = Math.floor(86 + rngA() * 94);
    aspBCtx.fillStyle = `rgb(${bt},${bt},${bt})`;
    aspBCtx.fillRect(x, y, s, s);
  }
  const asphaltMap = finalizeTexture(aspC, { repeatX: 2, repeatY: 2 });
  const asphaltBump = finalizeTexture(aspB, { srgb: false, repeatX: 2, repeatY: 2 });

  // 2. CONCRETE / PAVER CURBS
  const [conC, conCtx] = makeCanvas(512, 512);
  const [conB, conBCtx] = makeCanvas(512, 512);
  const rngC = createRng(202);
  conCtx.fillStyle = "#dcd9d2";
  conCtx.fillRect(0, 0, 512, 512);
  conBCtx.fillStyle = "#909090";
  conBCtx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 12000; i++) {
    const x = rngC() * 512;
    const y = rngC() * 512;
    const t = Math.floor(198 + rngC() * 44);
    conCtx.fillStyle = `rgba(${t},${t - 2},${t - 6},0.48)`;
    conCtx.fillRect(x, y, 2, 2);
  }
  conCtx.strokeStyle = "rgba(110,108,102,0.24)";
  conCtx.lineWidth = 2;
  conBCtx.strokeStyle = "#484848";
  conBCtx.lineWidth = 2;
  for (let p = 0; p < 512; p += 64) {
    conCtx.beginPath();
    conCtx.moveTo(p, 0);
    conCtx.lineTo(p, 512);
    conCtx.moveTo(0, p);
    conCtx.lineTo(512, p);
    conCtx.stroke();
    conBCtx.beginPath();
    conBCtx.moveTo(p, 0);
    conBCtx.lineTo(p, 512);
    conBCtx.moveTo(0, p);
    conBCtx.lineTo(512, p);
    conBCtx.stroke();
  }
  const concreteMap = finalizeTexture(conC, { repeatX: 4, repeatY: 4 });
  const concreteBump = finalizeTexture(conB, { srgb: false, repeatX: 4, repeatY: 4 });

  // 3. TERRACOTTA EXPOSED BRICK
  const [brC, brCtx] = makeCanvas(512, 512);
  const [brB, brBCtx] = makeCanvas(512, 512);
  const rngB = createRng(303);
  brCtx.fillStyle = "#c4b9ab";
  brCtx.fillRect(0, 0, 512, 512);
  brBCtx.fillStyle = "#3a3a3a";
  brBCtx.fillRect(0, 0, 512, 512);
  const rows = 16;
  const cols = 8;
  const bh = 512 / rows;
  const bw = 512 / cols;
  for (let r = 0; r < rows; r++) {
    const offset = r % 2 === 0 ? 0 : bw * 0.5;
    for (let c = -1; c <= cols; c++) {
      const bx = c * bw + offset + 3;
      const by = r * bh + 3;
      const red = Math.floor(174 + rngB() * 48);
      const grn = Math.floor(78 + rngB() * 30);
      const blu = Math.floor(50 + rngB() * 24);
      brCtx.fillStyle = `rgb(${red},${grn},${blu})`;
      brCtx.fillRect(bx, by, bw - 6, bh - 6);
      const bt = Math.floor(172 + rngB() * 68);
      brBCtx.fillStyle = `rgb(${bt},${bt},${bt})`;
      brBCtx.fillRect(bx, by, bw - 6, bh - 6);
    }
  }
  const brickMap = finalizeTexture(brC, { repeatX: 2, repeatY: 2 });
  const brickBump = finalizeTexture(brB, { srgb: false, repeatX: 2, repeatY: 2 });

  // 4. TERRACOTTA CLAY ROOF TILES (Mangalore profile)
  const [rtC, rtCtx] = makeCanvas(512, 512);
  const [rtB, rtBCtx] = makeCanvas(512, 512);
  const rngR = createRng(404);
  const tileCols = 14;
  const tileRows = 10;
  const tw = 512 / tileCols;
  const th = 512 / tileRows;
  for (let r = 0; r < tileRows; r++) {
    for (let c = 0; c < tileCols; c++) {
      const x = c * tw;
      const y = r * th;
      const red = Math.floor(188 + (rngR() - 0.5) * 32);
      const grn = Math.floor(92 + (rngR() - 0.5) * 24);
      const blu = Math.floor(52 + (rngR() - 0.5) * 18);
      const grad = rtCtx.createLinearGradient(x, y, x + tw, y);
      grad.addColorStop(0, `rgb(${Math.max(0, red - 36)},${Math.max(0, grn - 24)},${Math.max(0, blu - 16)})`);
      grad.addColorStop(0.45, `rgb(${Math.min(255, red + 22)},${Math.min(255, grn + 16)},${Math.min(255, blu + 10)})`);
      grad.addColorStop(1, `rgb(${Math.max(0, red - 30)},${Math.max(0, grn - 20)},${Math.max(0, blu - 12)})`);
      rtCtx.fillStyle = grad;
      rtCtx.fillRect(x, y, tw, th);
      rtCtx.fillStyle = "rgba(42,14,6,0.38)";
      rtCtx.fillRect(x, y + th - 5, tw, 5);

      const bgrad = rtBCtx.createLinearGradient(x, y, x + tw, y);
      bgrad.addColorStop(0, "#383838");
      bgrad.addColorStop(0.5, "#f2f2f2");
      bgrad.addColorStop(1, "#383838");
      rtBCtx.fillStyle = bgrad;
      rtBCtx.fillRect(x, y, tw, th - 3);
      rtBCtx.fillStyle = "#1e1e1e";
      rtBCtx.fillRect(x, y + th - 3, tw, 3);
    }
  }
  const roofTileMap = finalizeTexture(rtC, { repeatX: 2.8, repeatY: 1.8 });
  const roofTileBump = finalizeTexture(rtB, { srgb: false, repeatX: 2.8, repeatY: 1.8 });

  // 5. CREAM STUCCO PLASTER
  const [stC, stCtx] = makeCanvas(256, 256);
  const [stB, stBCtx] = makeCanvas(256, 256);
  const rngS = createRng(505);
  stCtx.fillStyle = "#f2eadc";
  stCtx.fillRect(0, 0, 256, 256);
  stBCtx.fillStyle = "#888888";
  stBCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 6500; i++) {
    const x = rngS() * 256;
    const y = rngS() * 256;
    const d = (rngS() - 0.5) * 16;
    stCtx.fillStyle = `rgb(${242 + d},${234 + d},${220 + d})`;
    stCtx.fillRect(x, y, 2, 2);
    const bt = Math.floor(108 + rngS() * 60);
    stBCtx.fillStyle = `rgb(${bt},${bt},${bt})`;
    stBCtx.fillRect(x, y, 2, 2);
  }
  const stuccoMap = finalizeTexture(stC, { repeatX: 2, repeatY: 1 });
  const stuccoBump = finalizeTexture(stB, { srgb: false, repeatX: 2, repeatY: 1 });

  // 6. GRANITE STONE
  const [grC, grCtx] = makeCanvas(256, 256);
  const rngG = createRng(606);
  grCtx.fillStyle = "#76736e";
  grCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 9500; i++) {
    const x = rngG() * 256;
    const y = rngG() * 256;
    const t = rngG();
    grCtx.fillStyle = t > 0.72 ? "#aba69d" : t > 0.3 ? "#5f5d58" : "#3d3c39";
    grCtx.fillRect(x, y, 1.8, 1.8);
  }
  grCtx.strokeStyle = "rgba(35,34,32,0.35)";
  grCtx.lineWidth = 2;
  for (let y = 0; y < 256; y += 42) {
    grCtx.beginPath();
    grCtx.moveTo(0, y);
    grCtx.lineTo(256, y);
    grCtx.stroke();
  }
  const graniteMap = finalizeTexture(grC, { repeatX: 2, repeatY: 2 });

  // 7. COUNTRYSIDE TERRAIN (TOROIDAL SEAMLESS WRAP — ZERO checkerboard seams!)
  const [gtC, gtCtx] = makeCanvas(1024, 1024);
  const [gtB, gtBCtx] = makeCanvas(512, 512);
  const rngT = createRng(707);
  gtCtx.fillStyle = "#718d54";
  gtCtx.fillRect(0, 0, 1024, 1024);
  gtBCtx.fillStyle = "#808080";
  gtBCtx.fillRect(0, 0, 512, 512);

  for (let i = 0; i < 46; i++) {
    const kind = rngT();
    const col =
      kind > 0.65
        ? "rgba(96, 128, 66, 0.28)"
        : kind > 0.35
          ? "rgba(142, 124, 84, 0.22)"
          : "rgba(74, 104, 52, 0.28)";
    paintToroidalBlotch(gtC.getContext("2d")!, 1024, rngT() * 1024, rngT() * 1024, 85 + rngT() * 185, col);
  }
  for (let i = 0; i < 48000; i++) {
    const x = rngT() * 1024;
    const y = rngT() * 1024;
    const w = 1 + rngT() * 2.5;
    const h = 1 + rngT() * 3.5;
    const pick = rngT();
    gtCtx.fillStyle =
      pick > 0.66
        ? "rgba(128,156,86,0.28)"
        : pick > 0.33
          ? "rgba(80,108,52,0.26)"
          : "rgba(156,138,94,0.20)";
    gtCtx.fillRect(x, y, w, h);
  }
  for (let i = 0; i < 18000; i++) {
    const x = rngT() * 512;
    const y = rngT() * 512;
    const t = Math.floor(80 + rngT() * 96);
    gtBCtx.fillStyle = `rgb(${t},${t},${t})`;
    gtBCtx.fillRect(x, y, 2, 2);
  }
  const grassTerrainMap = finalizeTexture(gtC, { repeatX: 11, repeatY: 11 });
  const grassTerrainBump = finalizeTexture(gtB, { srgb: false, repeatX: 16, repeatY: 16 });

  // 8A. COLOR-CODED MODE PLOT SLAB TEXTURES (for classic green/red maquette toggle)
  const makePlotTex = (baseHex: string, lightRgba: string, darkRgba: string, seed: number) => {
    const [c, ctx] = makeCanvas(256, 256);
    const rng = createRng(seed);
    ctx.fillStyle = baseHex;
    ctx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 18; i++) {
      paintToroidalBlotch(
        ctx,
        256,
        rng() * 256,
        rng() * 256,
        28 + rng() * 72,
        rng() > 0.5 ? lightRgba : darkRgba
      );
    }
    for (let i = 0; i < 4500; i++) {
      ctx.fillStyle = rng() > 0.5 ? "rgba(255,255,255,0.045)" : "rgba(0,0,0,0.045)";
      ctx.fillRect(rng() * 256, rng() * 256, 2, 2);
    }
    return finalizeTexture(c, { repeatX: 0.25, repeatY: 0.25 });
  };

  const plotAvailableMap = makePlotTex("#5dc47f", "rgba(180,255,205,0.16)", "rgba(24,96,52,0.12)", 801);
  const plotSoldMap = makePlotTex("#e65552", "rgba(255,190,180,0.13)", "rgba(130,22,22,0.14)", 802);
  const plotDimMap = makePlotTex("#d5d6d2", "rgba(255,255,255,0.12)", "rgba(95,98,100,0.12)", 803);
  const plotSelectedMap = makePlotTex("#f6bf28", "rgba(255,250,200,0.28)", "rgba(185,112,0,0.15)", 804);

  const [pbC, pbCtx] = makeCanvas(256, 256);
  const rngPB = createRng(805);
  pbCtx.fillStyle = "#808080";
  pbCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 7000; i++) {
    const t = Math.floor(108 + rngPB() * 44);
    pbCtx.fillStyle = `rgb(${t},${t},${t})`;
    pbCtx.fillRect(rngPB() * 256, rngPB() * 256, 2, 2);
  }
  const plotSurfaceBump = finalizeTexture(pbC, { srgb: false, repeatX: 0.45, repeatY: 0.45 });

  // 8B. REAL-LAND MODE AUTHENTIC ANDHRA PLOTTED LAND TEXTURES!
  // Available = Fresh lush leveled green-turf residential plot land (natural grass + subtle loam specks + mower grading bands)
  const [laC, laCtx] = makeCanvas(512, 512);
  const rngLA = createRng(1201);
  laCtx.fillStyle = "#5c8c49";
  laCtx.fillRect(0, 0, 512, 512);
  // Subtle freshly-graded grass mowing bands
  for (let y = 0; y < 512; y += 64) {
    laCtx.fillStyle = (y / 64) % 2 === 0 ? "rgba(148,196,104,0.09)" : "rgba(38,68,26,0.07)";
    laCtx.fillRect(0, y, 512, 64);
  }
  for (let i = 0; i < 42; i++) {
    const pick = rngLA();
    paintToroidalBlotch(
      laCtx,
      512,
      rngLA() * 512,
      rngLA() * 512,
      36 + rngLA() * 92,
      pick > 0.62
        ? "rgba(122, 174, 82, 0.28)"
        : pick > 0.25
          ? "rgba(56, 98, 42, 0.26)"
          : "rgba(156, 132, 86, 0.16)" // subtle warm earth peeking through grass
    );
  }
  // Thousands of fine grass blades & occasional clover/pebble flecks
  for (let i = 0; i < 36000; i++) {
    const x = rngLA() * 512;
    const y = rngLA() * 512;
    const pick = rngLA();
    laCtx.fillStyle =
      pick > 0.72
        ? "rgba(146,192,98,0.42)"
        : pick > 0.38
          ? "rgba(62,102,42,0.38)"
          : pick > 0.08
            ? "rgba(92,138,58,0.34)"
            : "rgba(176,144,102,0.28)";
    laCtx.fillRect(x, y, 1.4, 2.8);
  }
  const landAvailableMap = finalizeTexture(laC, { repeatX: 0.16, repeatY: 0.16 });

  // Sold = Authentic leveled Andhra red-brown laterite earth ("erramatti") with pebbles, subtle grader tracks & sparse dry weeds!
  const [lsC, lsCtx] = makeCanvas(512, 512);
  const rngLS = createRng(1202);
  lsCtx.fillStyle = "#9b6447";
  lsCtx.fillRect(0, 0, 512, 512);
  // Subtle site-grader tire / leveling furrows
  for (let x = 0; x < 512; x += 48) {
    lsCtx.fillStyle = (x / 48) % 2 === 0 ? "rgba(62,32,18,0.08)" : "rgba(214,162,124,0.07)";
    lsCtx.fillRect(x, 0, 22, 512);
  }
  for (let i = 0; i < 48; i++) {
    const pick = rngLS();
    paintToroidalBlotch(
      lsCtx,
      512,
      rngLS() * 512,
      rngLS() * 512,
      34 + rngLS() * 96,
      pick > 0.62
        ? "rgba(178, 118, 82, 0.28)"
        : pick > 0.28
          ? "rgba(104, 58, 38, 0.26)"
          : pick > 0.12
            ? "rgba(196, 152, 112, 0.22)" // sandy silt patch
            : "rgba(108, 128, 66, 0.18)" // sparse dry weed tuft
    );
  }
  // Fine red-earth clods, quartz sand specks & tiny rounded pebbles
  for (let i = 0; i < 38000; i++) {
    const x = rngLS() * 512;
    const y = rngLS() * 512;
    const sz = rngLS() > 0.96 ? 3.2 : 1.7;
    const pick = rngLS();
    lsCtx.fillStyle =
      pick > 0.72
        ? "rgba(186,132,96,0.45)"
        : pick > 0.36
          ? "rgba(112,64,42,0.42)"
          : pick > 0.08
            ? "rgba(154,96,68,0.36)"
            : "rgba(216,196,172,0.36)"; // pale stone pebble
    lsCtx.fillRect(x, y, sz, sz);
  }
  const landSoldMap = finalizeTexture(lsC, { repeatX: 0.16, repeatY: 0.16 });

  // Filtered-out muted pale dry limestone/sand soil
  const [ldC, ldCtx] = makeCanvas(512, 512);
  const rngLD = createRng(1203);
  ldCtx.fillStyle = "#b8b3a6";
  ldCtx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 24; i++) {
    paintToroidalBlotch(
      ldCtx,
      512,
      rngLD() * 512,
      rngLD() * 512,
      40 + rngLD() * 90,
      rngLD() > 0.5 ? "rgba(220,214,200,0.2)" : "rgba(130,126,116,0.18)"
    );
  }
  for (let i = 0; i < 16000; i++) {
    ldCtx.fillStyle = rngLD() > 0.5 ? "rgba(255,255,255,0.08)" : "rgba(65,62,56,0.09)";
    ldCtx.fillRect(rngLD() * 512, rngLD() * 512, 2, 2);
  }
  const landDimMap = finalizeTexture(ldC, { repeatX: 0.16, repeatY: 0.16 });

  // Selected golden sun-lit land
  const [lseC, lseCtx] = makeCanvas(512, 512);
  const rngLSE = createRng(1204);
  lseCtx.fillStyle = "#d9a938";
  lseCtx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 28; i++) {
    paintToroidalBlotch(
      lseCtx,
      512,
      rngLSE() * 512,
      rngLSE() * 512,
      36 + rngLSE() * 88,
      rngLSE() > 0.5 ? "rgba(255,244,178,0.28)" : "rgba(168,108,18,0.22)"
    );
  }
  for (let i = 0; i < 18000; i++) {
    lseCtx.fillStyle = rngLSE() > 0.5 ? "rgba(255,252,220,0.18)" : "rgba(120,76,12,0.16)";
    lseCtx.fillRect(rngLSE() * 512, rngLSE() * 512, 2, 2);
  }
  const landSelectedMap = finalizeTexture(lseC, { repeatX: 0.16, repeatY: 0.16 });

  // Crisp soil / pebble / grass micro-bump map for real raking sunlight across plots!
  const [lbC, lbCtx] = makeCanvas(512, 512);
  const rngLB = createRng(1205);
  lbCtx.fillStyle = "#808080";
  lbCtx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 42000; i++) {
    const v = Math.floor(62 + rngLB() * 132);
    const sz = rngLB() > 0.94 ? 3 : 1.8;
    lbCtx.fillStyle = `rgb(${v},${v},${v})`;
    lbCtx.fillRect(rngLB() * 512, rngLB() * 512, sz, sz);
  }
  const landSurfaceBump = finalizeTexture(lbC, { srgb: false, repeatX: 0.28, repeatY: 0.28 });

  // Named parcel realistic compacted gravel/concrete reserve slab
  const namedParcelMap = makePlotTex("#d0cdc3", "rgba(255,252,245,0.2)", "rgba(104,100,92,0.15)", 806);

  // 9. ENTRANCE ARCH SIGNAGE
  const [esC, esCtx] = makeCanvas(1024, 256);
  esCtx.fillStyle = "#161920";
  esCtx.fillRect(0, 0, 1024, 256);
  esCtx.strokeStyle = "#f5b731";
  esCtx.lineWidth = 8;
  esCtx.strokeRect(14, 14, 996, 228);
  esCtx.fillStyle = "#f5b731";
  esCtx.font = "800 108px 'Space Grotesk', 'Inter', system-ui, sans-serif";
  esCtx.textAlign = "center";
  esCtx.textBaseline = "middle";
  esCtx.fillText("K U B E R A", 512, 108);
  esCtx.fillStyle = "#e7e9ee";
  esCtx.font = "600 32px 'Inter', system-ui, sans-serif";
  esCtx.fillText("GOMATHA REALTORS  ·  OPEN PLOTS", 512, 192);
  const entranceSignMap = finalizeTexture(esC, { wrap: THREE.ClampToEdgeWrapping });

  // 10. ENTRANCE ROAD YELLOW PAVEMENT LABEL
  const [erC, erCtx] = makeCanvas(256, 1024);
  erCtx.fillStyle = "rgba(245, 192, 42, 0.94)";
  erCtx.beginPath();
  erCtx.roundRect(18, 22, 220, 980, 26);
  erCtx.fill();
  erCtx.strokeStyle = "#1c1f26";
  erCtx.lineWidth = 10;
  erCtx.stroke();
  erCtx.save();
  erCtx.translate(128, 512);
  erCtx.rotate(Math.PI / 2);
  erCtx.fillStyle = "#14171d";
  erCtx.font = "900 84px 'Inter', system-ui, sans-serif";
  erCtx.textAlign = "center";
  erCtx.textBaseline = "middle";
  erCtx.fillText("ENTRANCE ROAD", 0, 2);
  erCtx.restore();
  const entranceRoadLabelMap = finalizeTexture(erC, { wrap: THREE.ClampToEdgeWrapping });

  // 11. SOFT RADIAL GLOW SPRITE
  const [sgC, sgCtx] = makeCanvas(256, 256);
  const sg = sgCtx.createRadialGradient(128, 128, 4, 128, 128, 128);
  sg.addColorStop(0, "rgba(255, 240, 195, 0.95)");
  sg.addColorStop(0.28, "rgba(255, 214, 128, 0.45)");
  sg.addColorStop(0.65, "rgba(255, 190, 90, 0.12)");
  sg.addColorStop(1, "rgba(255, 180, 70, 0)");
  sgCtx.fillStyle = sg;
  sgCtx.fillRect(0, 0, 256, 256);
  const softGlowMap = finalizeTexture(sgC, { wrap: THREE.ClampToEdgeWrapping });

  // 12. REAL-ESTATE "OPEN" TIMBER STAKE PLACARD (for featured available land plots!)
  const [osC, osCtx] = makeCanvas(256, 128);
  osCtx.fillStyle = "#14532d";
  osCtx.beginPath();
  osCtx.roundRect(6, 6, 244, 116, 18);
  osCtx.fill();
  osCtx.strokeStyle = "#4ade80";
  osCtx.lineWidth = 8;
  osCtx.stroke();
  osCtx.fillStyle = "#f0fdf4";
  osCtx.font = "900 58px 'Inter', system-ui, sans-serif";
  osCtx.textAlign = "center";
  osCtx.textBaseline = "middle";
  osCtx.fillText("OPEN", 128, 66);
  const openStakeMap = finalizeTexture(osC, { wrap: THREE.ClampToEdgeWrapping });

  const allTex = [
    asphaltMap,
    asphaltBump,
    concreteMap,
    concreteBump,
    brickMap,
    brickBump,
    roofTileMap,
    roofTileBump,
    stuccoMap,
    stuccoBump,
    graniteMap,
    grassTerrainMap,
    grassTerrainBump,
    plotAvailableMap,
    plotSoldMap,
    plotDimMap,
    plotSelectedMap,
    plotSurfaceBump,
    landAvailableMap,
    landSoldMap,
    landDimMap,
    landSelectedMap,
    landSurfaceBump,
    namedParcelMap,
    entranceSignMap,
    entranceRoadLabelMap,
    softGlowMap,
    openStakeMap,
  ];

  cachedLibrary = {
    asphaltMap,
    asphaltBump,
    concreteMap,
    concreteBump,
    brickMap,
    brickBump,
    roofTileMap,
    roofTileBump,
    stuccoMap,
    stuccoBump,
    graniteMap,
    grassTerrainMap,
    grassTerrainBump,
    plotAvailableMap,
    plotSoldMap,
    plotDimMap,
    plotSelectedMap,
    plotSurfaceBump,
    landAvailableMap,
    landSoldMap,
    landDimMap,
    landSelectedMap,
    landSurfaceBump,
    namedParcelMap,
    entranceSignMap,
    entranceRoadLabelMap,
    softGlowMap,
    openStakeMap,
    dispose: () => {
      allTex.forEach((t) => t.dispose());
      cachedLibrary = null;
    },
  };
  return cachedLibrary;
}

/**
 * Generates ultra-crisp 512×320 plot number badges tailored to Plot Style:
 * - "real_land": Architectural dark translucent capsule pill with color-coded emerald/red/gold rim + crisp white text
 * - "color_coded": Bold dark glyph with thick white halo (faithful to reference app!)
 */
const labelTexCache = new Map<string, THREE.CanvasTexture>();

export function getPlotLabelTexture(
  plotId: string,
  isSelected: boolean,
  status: PlotStatus = "sold",
  plotStyle: PlotStyle = "real_land",
  isFilteredOut = false
): THREE.CanvasTexture {
  const key = `${plotId}_${isSelected ? "sel" : "std"}_${status}_${plotStyle}_${isFilteredOut ? "dim" : "on"}`;
  const existing = labelTexCache.get(key);
  if (existing) return existing;

  const [canvas, ctx] = makeCanvas(512, 320);
  ctx.clearRect(0, 0, 512, 320);

  if (plotStyle === "real_land") {
    // Crisp floating architectural badge capsule for razor-sharp reading over grass & red soil
    const pillW = plotId.length >= 3 ? 370 : plotId.length === 2 ? 310 : 250;
    const pillH = 210;
    const px = (512 - pillW) * 0.5;
    const py = (320 - pillH) * 0.5;

    ctx.fillStyle = isSelected
      ? "rgba(245, 183, 49, 0.96)"
      : isFilteredOut
        ? "rgba(38, 42, 48, 0.42)"
        : status === "available"
          ? "rgba(10, 48, 28, 0.84)"
          : "rgba(62, 18, 18, 0.78)";
    ctx.beginPath();
    ctx.roundRect(px, py, pillW, pillH, 999);
    ctx.fill();

    ctx.lineWidth = isSelected ? 18 : 13;
    ctx.strokeStyle = isSelected
      ? "#fff9d8"
      : isFilteredOut
        ? "rgba(210, 212, 214, 0.45)"
        : status === "available"
          ? "#4ade80"
          : "#f87171";
    ctx.stroke();

    const fontSize = plotId.length >= 3 ? 128 : plotId.length === 2 ? 148 : 160;
    ctx.font = `900 ${fontSize}px 'Inter', system-ui, -apple-system, sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = isSelected
      ? "#141108"
      : isFilteredOut
        ? "rgba(240,242,245,0.68)"
        : "#ffffff";
    ctx.fillText(plotId, 256, 166);
  } else {
    const fontSize = plotId.length >= 3 ? 186 : plotId.length === 2 ? 216 : 238;
    ctx.font = `900 ${fontSize}px 'Inter', system-ui, -apple-system, sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.lineJoin = "round";
    ctx.miterLimit = 2;

    ctx.lineWidth = 42;
    ctx.strokeStyle = isSelected ? "#fff9e2" : "rgba(255,255,255,0.94)";
    ctx.strokeText(plotId, 256, 166);

    ctx.fillStyle = isSelected ? "#141108" : "#151a20";
    ctx.fillText(plotId, 256, 166);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = MAX_ANISO;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.needsUpdate = true;
  labelTexCache.set(key, tex);
  return tex;
}

/**
 * Draws the live-synced KUBERA · PLOT STATUS billboard canvas texture.
 */
export function paintBillboardCanvas(
  canvas: HTMLCanvasElement,
  availableIds: string[],
  soldCount: number
) {
  const ctx = canvas.getContext("2d")!;
  const W = canvas.width;
  const H = canvas.height;
  ctx.clearRect(0, 0, W, H);

  ctx.fillStyle = "#f2f4f2";
  ctx.beginPath();
  ctx.roundRect(0, 0, W, H, 18);
  ctx.fill();

  const headerGrad = ctx.createLinearGradient(0, 0, W, 0);
  headerGrad.addColorStop(0, "#151920");
  headerGrad.addColorStop(1, "#252b35");
  ctx.fillStyle = headerGrad;
  ctx.beginPath();
  ctx.roundRect(0, 0, W, 118, [18, 18, 0, 0]);
  ctx.fill();

  ctx.fillStyle = "#f5b731";
  ctx.fillRect(0, 114, W, 10);

  ctx.fillStyle = "#f5b731";
  ctx.font = "900 54px 'Space Grotesk', 'Inter', system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("KUBERA · PLOT STATUS", W / 2, 58);

  ctx.textAlign = "left";
  ctx.fillStyle = "#16a34a";
  ctx.beginPath();
  ctx.roundRect(40, 152, 46, 46, 8);
  ctx.fill();
  ctx.fillStyle = "#111827";
  ctx.font = "800 36px 'Inter', system-ui, sans-serif";
  ctx.fillText(`AVAILABLE (${availableIds.length})`, 104, 177);

  ctx.fillStyle = "#dc2626";
  ctx.beginPath();
  ctx.roundRect(442, 152, 46, 46, 8);
  ctx.fill();
  ctx.fillStyle = "#111827";
  ctx.fillText(`SOLD (${soldCount})`, 506, 177);

  ctx.strokeStyle = "rgba(17,24,39,0.14)";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(40, 224);
  ctx.lineTo(W - 40, 224);
  ctx.stroke();

  ctx.fillStyle = "#1f2937";
  ctx.font = "800 31px 'Inter', system-ui, sans-serif";
  ctx.fillText(`Live Available Plots (${availableIds.length}):`, 40, 266);

  ctx.fillStyle = "#15803d";
  ctx.font = "800 32px 'Inter', system-ui, sans-serif";
  const maxWidth = W - 80;
  let line = "";
  let y = 324;
  const lineH = 44;

  const list = availableIds.length > 0 ? availableIds : ["All plots currently booked"];
  for (let i = 0; i < list.length; i++) {
    const token = i < list.length - 1 ? `${list[i]}, ` : list[i];
    const test = line + token;
    if (ctx.measureText(test).width > maxWidth && line.length > 0) {
      ctx.fillText(line.trimEnd(), 40, y);
      line = token;
      y += lineH;
      if (y > H - 90) break;
    } else {
      line = test;
    }
  }
  if (line && y <= H - 80) {
    ctx.fillText(line.trimEnd(), 40, y);
  }

  ctx.fillStyle = "#111827";
  ctx.fillRect(0, H - 56, W, 56);
  ctx.fillStyle = "#22c55e";
  ctx.beginPath();
  ctx.arc(48, H - 28, 8, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#e5e7eb";
  ctx.font = "700 22px 'Inter', system-ui, sans-serif";
  ctx.fillText("LIVE STATUS  ·  GOMATHA REALTORS  ·  ₹13,000 / SQ YD", 68, H - 27);

  ctx.strokeStyle = "#1f2937";
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.roundRect(5, 5, W - 10, H - 10, 16);
  ctx.stroke();
}

const bannerTexCache = new Map<string, THREE.CanvasTexture>();

export function getBannerTexture(text: string, variant: "guest" | "construction"): THREE.CanvasTexture {
  const key = `${text}_${variant}`;
  const existing = bannerTexCache.get(key);
  if (existing) return existing;

  const [c, ctx] = makeCanvas(512, 96);
  ctx.fillStyle = variant === "guest" ? "#f59e0b" : "#facc15";
  ctx.beginPath();
  ctx.roundRect(10, 12, 492, 72, 36);
  ctx.fill();
  ctx.strokeStyle = "#18181b";
  ctx.lineWidth = 6;
  ctx.stroke();

  ctx.fillStyle = "#111318";
  ctx.font = "900 33px 'Inter', system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(text, 256, 50);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = MAX_ANISO;
  tex.needsUpdate = true;
  bannerTexCache.set(key, tex);
  return tex;
}
