import * as THREE from "three";

const MAX_ANISO = 8;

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
  plotAvailableMap: THREE.CanvasTexture;
  plotSoldMap: THREE.CanvasTexture;
  plotDimMap: THREE.CanvasTexture;
  plotSelectedMap: THREE.CanvasTexture;
  plotSurfaceBump: THREE.CanvasTexture;
  namedParcelMap: THREE.CanvasTexture;
  entranceSignMap: THREE.CanvasTexture;
  entranceRoadLabelMap: THREE.CanvasTexture;
  softGlowMap: THREE.CanvasTexture;
  dispose: () => void;
}

let cachedLibrary: TextureLibrary | null = null;

export function getTextureLibrary(): TextureLibrary {
  if (cachedLibrary) return cachedLibrary;

  // 1. ASPHALT PBR (crushed mineral aggregate + subtle tire lanes)
  const [aspC, aspCtx] = makeCanvas(512, 512);
  const [aspB, aspBCtx] = makeCanvas(512, 512);
  const rngA = createRng(101);
  aspCtx.fillStyle = "#525861";
  aspCtx.fillRect(0, 0, 512, 512);
  aspBCtx.fillStyle = "#808080";
  aspBCtx.fillRect(0, 0, 512, 512);

  // Subtle tonal patches
  for (let i = 0; i < 45; i++) {
    const x = rngA() * 512;
    const y = rngA() * 512;
    const r = 30 + rngA() * 90;
    const g = aspCtx.createRadialGradient(x, y, 2, x, y, r);
    const v = rngA() > 0.5 ? 255 : 0;
    g.addColorStop(0, `rgba(${v},${v},${v},0.035)`);
    g.addColorStop(1, "rgba(0,0,0,0)");
    aspCtx.fillStyle = g;
    aspCtx.fillRect(0, 0, 512, 512);
  }
  // Fine mineral grain speckles
  for (let i = 0; i < 24000; i++) {
    const x = rngA() * 512;
    const y = rngA() * 512;
    const s = 1 + rngA() * 1.8;
    const tone = Math.floor(62 + rngA() * 68);
    aspCtx.fillStyle = `rgb(${tone},${tone + 2},${tone + 6})`;
    aspCtx.fillRect(x, y, s, s);
    const bt = Math.floor(90 + rngA() * 85);
    aspBCtx.fillStyle = `rgb(${bt},${bt},${bt})`;
    aspBCtx.fillRect(x, y, s, s);
  }
  const asphaltMap = finalizeTexture(aspC, { repeatX: 2, repeatY: 2 });
  const asphaltBump = finalizeTexture(aspB, { srgb: false, repeatX: 2, repeatY: 2 });

  // 2. CONCRETE / PAVER CURBS
  const [conC, conCtx] = makeCanvas(256, 256);
  const [conB, conBCtx] = makeCanvas(256, 256);
  const rngC = createRng(202);
  conCtx.fillStyle = "#e2e0da";
  conCtx.fillRect(0, 0, 256, 256);
  conBCtx.fillStyle = "#909090";
  conBCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 5500; i++) {
    const x = rngC() * 256;
    const y = rngC() * 256;
    const t = Math.floor(205 + rngC() * 38);
    conCtx.fillStyle = `rgba(${t},${t - 2},${t - 6},0.45)`;
    conCtx.fillRect(x, y, 2, 2);
  }
  // Subtle joint seams
  conCtx.strokeStyle = "rgba(120,118,112,0.22)";
  conCtx.lineWidth = 2;
  conBCtx.strokeStyle = "#484848";
  conBCtx.lineWidth = 2;
  for (let p = 0; p < 256; p += 64) {
    conCtx.beginPath();
    conCtx.moveTo(p, 0);
    conCtx.lineTo(p, 256);
    conCtx.moveTo(0, p);
    conCtx.lineTo(256, p);
    conCtx.stroke();
    conBCtx.beginPath();
    conBCtx.moveTo(p, 0);
    conBCtx.lineTo(p, 256);
    conBCtx.moveTo(0, p);
    conBCtx.lineTo(256, p);
    conBCtx.stroke();
  }
  const concreteMap = finalizeTexture(conC, { repeatX: 6, repeatY: 6 });
  const concreteBump = finalizeTexture(conB, { srgb: false, repeatX: 6, repeatY: 6 });

  // 3. TERRACOTTA EXPOSED BRICK (for under-construction plots)
  const [brC, brCtx] = makeCanvas(512, 512);
  const [brB, brBCtx] = makeCanvas(512, 512);
  const rngB = createRng(303);
  brCtx.fillStyle = "#c8beb2"; // mortar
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
      const red = Math.floor(178 + rngB() * 44);
      const grn = Math.floor(82 + rngB() * 28);
      const blu = Math.floor(54 + rngB() * 22);
      brCtx.fillStyle = `rgb(${red},${grn},${blu})`;
      brCtx.fillRect(bx, by, bw - 6, bh - 6);
      const bt = Math.floor(175 + rngB() * 65);
      brBCtx.fillStyle = `rgb(${bt},${bt},${bt})`;
      brBCtx.fillRect(bx, by, bw - 6, bh - 6);
    }
  }
  const brickMap = finalizeTexture(brC, { repeatX: 2, repeatY: 2 });
  const brickBump = finalizeTexture(brB, { srgb: false, repeatX: 2, repeatY: 2 });

  // 4. TERRACOTTA CLAY ROOF TILES (Mangalore profile for Plot 9 Guest House)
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
      const red = Math.floor(194 + (rngR() - 0.5) * 28);
      const grn = Math.floor(98 + (rngR() - 0.5) * 20);
      const blu = Math.floor(58 + (rngR() - 0.5) * 16);
      const grad = rtCtx.createLinearGradient(x, y, x + tw, y);
      grad.addColorStop(0, `rgb(${Math.max(0, red - 34)},${Math.max(0, grn - 22)},${Math.max(0, blu - 14)})`);
      grad.addColorStop(0.45, `rgb(${Math.min(255, red + 22)},${Math.min(255, grn + 16)},${Math.min(255, blu + 10)})`);
      grad.addColorStop(1, `rgb(${Math.max(0, red - 28)},${Math.max(0, grn - 18)},${Math.max(0, blu - 12)})`);
      rtCtx.fillStyle = grad;
      rtCtx.fillRect(x, y, tw, th);
      // Horizontal lip shadow
      rtCtx.fillStyle = "rgba(45,16,8,0.34)";
      rtCtx.fillRect(x, y + th - 5, tw, 5);

      const bgrad = rtBCtx.createLinearGradient(x, y, x + tw, y);
      bgrad.addColorStop(0, "#404040");
      bgrad.addColorStop(0.5, "#efefef");
      bgrad.addColorStop(1, "#404040");
      rtBCtx.fillStyle = bgrad;
      rtBCtx.fillRect(x, y, tw, th - 3);
      rtBCtx.fillStyle = "#222222";
      rtBCtx.fillRect(x, y + th - 3, tw, 3);
    }
  }
  const roofTileMap = finalizeTexture(rtC, { repeatX: 2.5, repeatY: 1.6 });
  const roofTileBump = finalizeTexture(rtB, { srgb: false, repeatX: 2.5, repeatY: 1.6 });

  // 5. CREAM STUCCO PLASTER
  const [stC, stCtx] = makeCanvas(256, 256);
  const [stB, stBCtx] = makeCanvas(256, 256);
  const rngS = createRng(505);
  stCtx.fillStyle = "#f4ede1";
  stCtx.fillRect(0, 0, 256, 256);
  stBCtx.fillStyle = "#888888";
  stBCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 6000; i++) {
    const x = rngS() * 256;
    const y = rngS() * 256;
    const d = (rngS() - 0.5) * 14;
    stCtx.fillStyle = `rgb(${244 + d},${237 + d},${224 + d})`;
    stCtx.fillRect(x, y, 2, 2);
    const bt = Math.floor(110 + rngS() * 55);
    stBCtx.fillStyle = `rgb(${bt},${bt},${bt})`;
    stBCtx.fillRect(x, y, 2, 2);
  }
  const stuccoMap = finalizeTexture(stC, { repeatX: 2, repeatY: 1 });
  const stuccoBump = finalizeTexture(stB, { srgb: false, repeatX: 2, repeatY: 1 });

  // 6. GRANITE STONE (entrance pillars & plinth)
  const [grC, grCtx] = makeCanvas(256, 256);
  const rngG = createRng(606);
  grCtx.fillStyle = "#77746f";
  grCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 9000; i++) {
    const x = rngG() * 256;
    const y = rngG() * 256;
    const t = rngG();
    grCtx.fillStyle = t > 0.72 ? "#a8a39a" : t > 0.3 ? "#5f5d58" : "#3f3e3b";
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
  gtCtx.fillStyle = "#7a955c";
  gtCtx.fillRect(0, 0, 1024, 1024);
  gtBCtx.fillStyle = "#808080";
  gtBCtx.fillRect(0, 0, 512, 512);

  // Subtle large field patches wrapped across all 9 toroidal offsets so edges match 100% seamlessly
  for (let i = 0; i < 42; i++) {
    const x = rngT() * 1024;
    const y = rngT() * 1024;
    const r = 80 + rngT() * 175;
    const kind = rngT();
    const col =
      kind > 0.65
        ? "rgba(104, 134, 72, 0.28)"
        : kind > 0.35
          ? "rgba(146, 132, 92, 0.20)"
          : "rgba(84, 114, 62, 0.26)";
    for (const ox of [-1024, 0, 1024]) {
      for (const oy of [-1024, 0, 1024]) {
        const px = x + ox;
        const py = y + oy;
        if (px + r < 0 || px - r > 1024 || py + r < 0 || py - r > 1024) continue;
        const grad = gtCtx.createRadialGradient(px, py, 10, px, py, r);
        grad.addColorStop(0, col);
        grad.addColorStop(1, "rgba(0,0,0,0)");
        gtCtx.fillStyle = grad;
        gtCtx.fillRect(0, 0, 1024, 1024);
      }
    }
  }
  // Fine meadow blade noise
  for (let i = 0; i < 42000; i++) {
    const x = rngT() * 1024;
    const y = rngT() * 1024;
    const w = 1 + rngT() * 2.5;
    const h = 1 + rngT() * 3.5;
    const pick = rngT();
    gtCtx.fillStyle =
      pick > 0.66
        ? "rgba(136,162,92,0.28)"
        : pick > 0.33
          ? "rgba(88,116,58,0.24)"
          : "rgba(162,148,104,0.18)";
    gtCtx.fillRect(x, y, w, h);
  }
  for (let i = 0; i < 16000; i++) {
    const x = rngT() * 512;
    const y = rngT() * 512;
    const t = Math.floor(85 + rngT() * 90);
    gtBCtx.fillStyle = `rgb(${t},${t},${t})`;
    gtBCtx.fillRect(x, y, 2, 2);
  }
  const grassTerrainMap = finalizeTexture(gtC, { repeatX: 9, repeatY: 9 });
  const grassTerrainBump = finalizeTexture(gtB, { srgb: false, repeatX: 14, repeatY: 14 });

  // 8. PLOT SLAB TEXTURES (tactile architectural satin stone + subtle lush micro-grain)
  const makePlotTex = (baseHex: string, lightRgba: string, darkRgba: string, seed: number) => {
    const [c, ctx] = makeCanvas(256, 256);
    const rng = createRng(seed);
    ctx.fillStyle = baseHex;
    ctx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 18; i++) {
      const x = rng() * 256;
      const y = rng() * 256;
      const r = 24 + rng() * 75;
      const g = ctx.createRadialGradient(x, y, 2, x, y, r);
      g.addColorStop(0, rng() > 0.5 ? lightRgba : darkRgba);
      g.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 256, 256);
    }
    for (let i = 0; i < 4500; i++) {
      const x = rng() * 256;
      const y = rng() * 256;
      ctx.fillStyle = rng() > 0.5 ? "rgba(255,255,255,0.045)" : "rgba(0,0,0,0.045)";
      ctx.fillRect(x, y, 2, 2);
    }
    return finalizeTexture(c, { repeatX: 0.35, repeatY: 0.35 });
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
  const plotSurfaceBump = finalizeTexture(pbC, { srgb: false, repeatX: 0.6, repeatY: 0.6 });

  // Named parcel warm travertine stone
  const namedParcelMap = makePlotTex("#d8d6cf", "rgba(255,252,245,0.22)", "rgba(120,115,105,0.12)", 806);

  // 9. ENTRANCE ARCH SIGNAGE ("KUBERA · GOMATHA REALTORS")
  const [esC, esCtx] = makeCanvas(1024, 256);
  esCtx.fillStyle = "#161920";
  esCtx.fillRect(0, 0, 1024, 256);
  // Subtle gold trim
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

  // 11. SOFT RADIAL GLOW SPRITE (for warm streetlamp pools & headlight halos)
  const [sgC, sgCtx] = makeCanvas(256, 256);
  const sg = sgCtx.createRadialGradient(128, 128, 4, 128, 128, 128);
  sg.addColorStop(0, "rgba(255, 240, 195, 0.95)");
  sg.addColorStop(0.28, "rgba(255, 214, 128, 0.45)");
  sg.addColorStop(0.65, "rgba(255, 190, 90, 0.12)");
  sg.addColorStop(1, "rgba(255, 180, 70, 0)");
  sgCtx.fillStyle = sg;
  sgCtx.fillRect(0, 0, 256, 256);
  const softGlowMap = finalizeTexture(sgC, { wrap: THREE.ClampToEdgeWrapping });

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
    namedParcelMap,
    entranceSignMap,
    entranceRoadLabelMap,
    softGlowMap,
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
    namedParcelMap,
    entranceSignMap,
    entranceRoadLabelMap,
    softGlowMap,
    dispose: () => {
      allTex.forEach((t) => t.dispose());
      cachedLibrary = null;
    },
  };
  return cachedLibrary;
}

/**
 * Generates an ultra-crisp high-DPI plot number decal texture with bold halo outline.
 */
const labelTexCache = new Map<string, THREE.CanvasTexture>();

export function getPlotLabelTexture(plotId: string, isSelected: boolean): THREE.CanvasTexture {
  const key = `${plotId}_${isSelected ? "sel" : "std"}`;
  const existing = labelTexCache.get(key);
  if (existing) return existing;

  const [canvas, ctx] = makeCanvas(256, 160);
  ctx.clearRect(0, 0, 256, 160);
  const fontSize = plotId.length >= 3 ? 96 : plotId.length === 2 ? 114 : 124;
  ctx.font = `900 ${fontSize}px 'Inter', system-ui, -apple-system, sans-serif`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.lineJoin = "round";
  ctx.miterLimit = 2;

  // Crisp bright halo border (just like reference app, way sharper!)
  ctx.lineWidth = 22;
  ctx.strokeStyle = isSelected ? "#fff9e2" : "rgba(255,255,255,0.94)";
  ctx.strokeText(plotId, 128, 84);

  // Inner sharp glyph
  ctx.fillStyle = isSelected ? "#141108" : "#151a20";
  ctx.fillText(plotId, 128, 84);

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

  // Background panel with crisp slate border
  ctx.fillStyle = "#f2f4f2";
  ctx.beginPath();
  ctx.roundRect(0, 0, W, H, 18);
  ctx.fill();

  // Header band
  const headerGrad = ctx.createLinearGradient(0, 0, W, 0);
  headerGrad.addColorStop(0, "#151920");
  headerGrad.addColorStop(1, "#252b35");
  ctx.fillStyle = headerGrad;
  ctx.beginPath();
  ctx.roundRect(0, 0, W, 118, [18, 18, 0, 0]);
  ctx.fill();

  // Gold accent strip under header
  ctx.fillStyle = "#f5b731";
  ctx.fillRect(0, 114, W, 10);

  ctx.fillStyle = "#f5b731";
  ctx.font = "900 54px 'Space Grotesk', 'Inter', system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("KUBERA · PLOT STATUS", W / 2, 58);

  // Live Key badges row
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

  // Divider
  ctx.strokeStyle = "rgba(17,24,39,0.14)";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(40, 224);
  ctx.lineTo(W - 40, 224);
  ctx.stroke();

  // Subtitle
  ctx.fillStyle = "#1f2937";
  ctx.font = "800 31px 'Inter', system-ui, sans-serif";
  ctx.fillText(`Live Available Plots (${availableIds.length}):`, 40, 266);

  // Wrap live plot list cleanly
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

  // Footer live badge
  ctx.fillStyle = "#111827";
  ctx.fillRect(0, H - 56, W, 56);
  ctx.fillStyle = "#22c55e";
  ctx.beginPath();
  ctx.arc(48, H - 28, 8, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#e5e7eb";
  ctx.font = "700 22px 'Inter', system-ui, sans-serif";
  ctx.fillText("LIVE STATUS  ·  GOMATHA REALTORS  ·  ₹13,000 / SQ YD", 68, H - 27);

  // Outer frame
  ctx.strokeStyle = "#1f2937";
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.roundRect(5, 5, W - 10, H - 10, 16);
  ctx.stroke();
}

/**
 * Generates compact rounded pill banner sprite for structures ("GUEST HOUSE" / "UNDER CONSTRUCTION").
 */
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
