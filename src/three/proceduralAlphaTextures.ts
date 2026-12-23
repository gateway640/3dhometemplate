"use client";

import * as THREE from "three";

function createRng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  return [c, c.getContext("2d")!];
}

export interface RealisticTexturePack {
  broadleafClusterMap: THREE.CanvasTexture;
  palmFrondMap: THREE.CanvasTexture;
  grassTuftMap: THREE.CanvasTexture;
  barkMap: THREE.CanvasTexture;
  barkBump: THREE.CanvasTexture;
  gravelMap: THREE.CanvasTexture;
  sandMap: THREE.CanvasTexture;
  solarPanelMap: THREE.CanvasTexture;
  shutterWoodMap: THREE.CanvasTexture;
  tarpBlueMap: THREE.CanvasTexture;
  stoneBlockMap: THREE.CanvasTexture;
  dispose: () => void;
}

let cachedPack: RealisticTexturePack | null = null;

/**
 * Generates high-DPI botanical alpha-cutout textures & ultra-detailed real-world PBR maps
 * (leaves, feathered coconut palm fronds, riverbank reeds, furrowed bark, river sand,
 * crushed granite gravel, solar PV cells, shuttering plywood, and stone masonry).
 */
export function getRealisticTextures(): RealisticTexturePack {
  if (cachedPack) return cachedPack;

  // 1. BOTANICAL BROADLEAF FOLIAGE CLUSTER (alpha-cutout for real dappled tree canopies!)
  const [lfC, lfCtx] = makeCanvas(512, 512);
  const rngL = createRng(9001);
  lfCtx.clearRect(0, 0, 512, 512);

  // Subtle dark twig skeleton radiating from center
  lfCtx.strokeStyle = "#3f2f21";
  lfCtx.lineWidth = 4;
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + (rngL() - 0.5) * 0.4;
    lfCtx.beginPath();
    lfCtx.moveTo(256, 256);
    lfCtx.lineTo(256 + Math.cos(a) * 140, 256 + Math.sin(a) * 140);
    lfCtx.stroke();
  }

  // Paint 135 overlapping natural leaves in 3 lighting tiers (deep inner → mid → sunlit tips)
  for (let tier = 0; tier < 3; tier++) {
    const count = tier === 0 ? 48 : tier === 1 ? 52 : 38;
    for (let i = 0; i < count; i++) {
      const ang = rngL() * Math.PI * 2;
      const maxR = tier === 0 ? 155 : tier === 1 ? 185 : 195;
      const dist = Math.pow(rngL(), 0.72) * maxR;
      const lx = 256 + Math.cos(ang) * dist;
      const ly = 256 + Math.sin(ang) * dist;
      const leafLen = 28 + rngL() * 26;
      const leafW = leafLen * (0.42 + rngL() * 0.16);
      const rot = ang + (rngL() - 0.5) * 1.1;

      lfCtx.save();
      lfCtx.translate(lx, ly);
      lfCtx.rotate(rot);

      const gBase =
        tier === 0
          ? [32 + Math.floor(rngL() * 22), 68 + Math.floor(rngL() * 24), 28 + Math.floor(rngL() * 14)]
          : tier === 1
            ? [56 + Math.floor(rngL() * 28), 106 + Math.floor(rngL() * 28), 38 + Math.floor(rngL() * 16)]
            : [90 + Math.floor(rngL() * 34), 146 + Math.floor(rngL() * 30), 50 + Math.floor(rngL() * 18)];

      const grad = lfCtx.createLinearGradient(-leafLen / 2, 0, leafLen / 2, 0);
      grad.addColorStop(0, `rgb(${gBase[0] - 12},${gBase[1] - 14},${gBase[2] - 8})`);
      grad.addColorStop(0.55, `rgb(${gBase[0]},${gBase[1]},${gBase[2]})`);
      grad.addColorStop(1, `rgb(${gBase[0] + 22},${gBase[1] + 24},${gBase[2] + 10})`);

      lfCtx.fillStyle = grad;
      lfCtx.beginPath();
      lfCtx.moveTo(-leafLen * 0.5, 0);
      lfCtx.quadraticCurveTo(0, -leafW, leafLen * 0.5, 0);
      lfCtx.quadraticCurveTo(0, leafW, -leafLen * 0.5, 0);
      lfCtx.closePath();
      lfCtx.fill();

      // Delicate midrib vein
      lfCtx.strokeStyle = `rgba(${gBase[0] + 35},${gBase[1] + 40},${gBase[2] + 15},0.35)`;
      lfCtx.lineWidth = 1.2;
      lfCtx.beginPath();
      lfCtx.moveTo(-leafLen * 0.44, 0);
      lfCtx.lineTo(leafLen * 0.44, 0);
      lfCtx.stroke();

      lfCtx.restore();
    }
  }
  const broadleafClusterMap = new THREE.CanvasTexture(lfC);
  broadleafClusterMap.colorSpace = THREE.SRGBColorSpace;
  broadleafClusterMap.anisotropy = 8;

  // 2. FEATHERED COCONUT PALM FROND (alpha-cutout pinnate leaflets along curved rachis!)
  const [pfC, pfCtx] = makeCanvas(256, 512);
  const rngP = createRng(9002);
  pfCtx.clearRect(0, 0, 256, 512);

  // Central pale-green stem (rachis)
  const stemGrad = pfCtx.createLinearGradient(0, 500, 0, 12);
  stemGrad.addColorStop(0, "#5e7a34");
  stemGrad.addColorStop(1, "#799e3e");
  pfCtx.strokeStyle = stemGrad;
  pfCtx.lineWidth = 9;
  pfCtx.lineCap = "round";
  pfCtx.beginPath();
  pfCtx.moveTo(128, 506);
  pfCtx.lineTo(128, 18);
  pfCtx.stroke();

  // 42 pairs of tapering sweeping leaflets
  for (let i = 0; i < 42; i++) {
    const t = i / 41; // 0 = base, 1 = tip
    const y = 486 - t * 462;
    const envelope = Math.sin(Math.pow(t, 0.72) * Math.PI);
    const len = 18 + envelope * 102;
    const lw = 5.5 + (1 - t * 0.45) * 4.5;

    for (const side of [-1, 1]) {
      const shade = 0.85 + rngP() * 0.3;
      const r = Math.min(255, Math.floor((48 + t * 24) * shade));
      const g = Math.min(255, Math.floor((104 + t * 34) * shade));
      const b = Math.min(255, Math.floor((34 + t * 14) * shade));
      pfCtx.fillStyle = `rgb(${r},${g},${b})`;

      pfCtx.beginPath();
      pfCtx.moveTo(128, y);
      const tipX = 128 + side * len;
      const tipY = y - 16 - (1 - t) * 14 + (rngP() - 0.5) * 6;
      pfCtx.quadraticCurveTo(128 + side * len * 0.52, y - lw * 1.4, tipX, tipY);
      pfCtx.quadraticCurveTo(128 + side * len * 0.5, y + lw * 0.8, 128, y + 3);
      pfCtx.closePath();
      pfCtx.fill();
    }
  }
  const palmFrondMap = new THREE.CanvasTexture(pfC);
  palmFrondMap.colorSpace = THREE.SRGBColorSpace;
  palmFrondMap.anisotropy = 8;

  // 3. RIVERBANK REEDS & MEADOW GRASS TUFT (alpha cutout)
  const [grC, grCtx] = makeCanvas(256, 256);
  const rngG = createRng(9003);
  grCtx.clearRect(0, 0, 256, 256);
  for (let i = 0; i < 28; i++) {
    const bx = 46 + rngG() * 164;
    const h = 110 + rngG() * 125;
    const bend = (rngG() - 0.5) * 90;
    const w = 4 + rngG() * 5;
    const grad = grCtx.createLinearGradient(bx, 256, bx + bend, 256 - h);
    grad.addColorStop(0, "#3b5927");
    grad.addColorStop(0.55, "#61853b");
    grad.addColorStop(1, rngG() > 0.65 ? "#c2b36e" : "#89ab4e");
    grCtx.fillStyle = grad;
    grCtx.beginPath();
    grCtx.moveTo(bx - w * 0.5, 256);
    grCtx.quadraticCurveTo(bx + bend * 0.3, 256 - h * 0.55, bx + bend, 256 - h);
    grCtx.quadraticCurveTo(bx + bend * 0.3 + w * 0.4, 256 - h * 0.5, bx + w * 0.5, 256);
    grCtx.closePath();
    grCtx.fill();
  }
  const grassTuftMap = new THREE.CanvasTexture(grC);
  grassTuftMap.colorSpace = THREE.SRGBColorSpace;
  grassTuftMap.anisotropy = 4;

  // 4. FURROWED TREE BARK PBR
  const [bkC, bkCtx] = makeCanvas(256, 256);
  const [bkB, bkBCtx] = makeCanvas(256, 256);
  const rngBk = createRng(9004);
  bkCtx.fillStyle = "#5c4430";
  bkCtx.fillRect(0, 0, 256, 256);
  bkBCtx.fillStyle = "#808080";
  bkBCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 420; i++) {
    const x = rngBk() * 256;
    const y = rngBk() * 256;
    const h = 18 + rngBk() * 48;
    const w = 2 + rngBk() * 5;
    const dark = rngBk() > 0.45;
    bkCtx.fillStyle = dark ? "rgba(42,28,18,0.55)" : "rgba(122,98,74,0.42)";
    bkCtx.fillRect(x, y, w, h);
    bkBCtx.fillStyle = dark ? "#303030" : "#cfcfcf";
    bkBCtx.fillRect(x, y, w, h);
  }
  const barkMap = new THREE.CanvasTexture(bkC);
  barkMap.colorSpace = THREE.SRGBColorSpace;
  barkMap.wrapS = barkMap.wrapT = THREE.RepeatWrapping;
  barkMap.repeat.set(1, 2);
  const barkBump = new THREE.CanvasTexture(bkB);
  barkBump.wrapS = barkBump.wrapT = THREE.RepeatWrapping;
  barkBump.repeat.set(1, 2);

  // 5. CRUSHED GRANITE AGGREGATE GRAVEL (construction sites)
  const [gvC, gvCtx] = makeCanvas(256, 256);
  const rngGv = createRng(9005);
  gvCtx.fillStyle = "#767a7e";
  gvCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 6500; i++) {
    const v = Math.floor(68 + rngGv() * 115);
    gvCtx.fillStyle = `rgb(${v},${v + 2},${v + 4})`;
    gvCtx.fillRect(rngGv() * 256, rngGv() * 256, 2 + rngGv() * 3, 2 + rngGv() * 3);
  }
  const gravelMap = new THREE.CanvasTexture(gvC);
  gravelMap.colorSpace = THREE.SRGBColorSpace;
  gravelMap.wrapS = gravelMap.wrapT = THREE.RepeatWrapping;

  // 6. COARSE RIVER SAND (construction mounds & river banks)
  const [snC, snCtx] = makeCanvas(256, 256);
  const rngSn = createRng(9006);
  snCtx.fillStyle = "#ccb48c";
  snCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 8000; i++) {
    const d = Math.floor((rngSn() - 0.5) * 44);
    snCtx.fillStyle = `rgb(${204 + d},${180 + d},${140 + d})`;
    snCtx.fillRect(rngSn() * 256, rngSn() * 256, 2, 2);
  }
  const sandMap = new THREE.CanvasTexture(snC);
  sandMap.colorSpace = THREE.SRGBColorSpace;
  sandMap.wrapS = sandMap.wrapT = THREE.RepeatWrapping;

  // 7. SOLAR PV PANEL CELLS (Guest House & Streetlamps)
  const [spC, spCtx] = makeCanvas(256, 256);
  spCtx.fillStyle = "#162d52";
  spCtx.fillRect(0, 0, 256, 256);
  spCtx.strokeStyle = "#a3bfd9";
  spCtx.lineWidth = 3;
  for (let i = 0; i <= 256; i += 32) {
    spCtx.beginPath();
    spCtx.moveTo(i, 0);
    spCtx.lineTo(i, 256);
    spCtx.stroke();
  }
  for (let j = 0; j <= 256; j += 64) {
    spCtx.beginPath();
    spCtx.moveTo(0, j);
    spCtx.lineTo(256, j);
    spCtx.stroke();
  }
  spCtx.strokeStyle = "#d8dee6";
  spCtx.lineWidth = 10;
  spCtx.strokeRect(5, 5, 246, 246);
  const solarPanelMap = new THREE.CanvasTexture(spC);
  solarPanelMap.colorSpace = THREE.SRGBColorSpace;

  // 8. SHUTTERING PLYWOOD (construction formwork)
  const [swC, swCtx] = makeCanvas(256, 256);
  const rngSw = createRng(9007);
  swCtx.fillStyle = "#8a623c";
  swCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 400; i++) {
    swCtx.fillStyle = rngSw() > 0.5 ? "rgba(62,40,20,0.22)" : "rgba(175,134,88,0.18)";
    swCtx.fillRect(0, rngSw() * 256, 256, 1 + rngSw() * 4);
  }
  const shutterWoodMap = new THREE.CanvasTexture(swC);
  shutterWoodMap.colorSpace = THREE.SRGBColorSpace;

  // 9. BLUE CONSTRUCTION TARPAULIN
  const [tpC, tpCtx] = makeCanvas(128, 128);
  tpCtx.fillStyle = "#1d5ea8";
  tpCtx.fillRect(0, 0, 128, 128);
  tpCtx.strokeStyle = "rgba(255,255,255,0.12)";
  tpCtx.lineWidth = 2;
  for (let k = 0; k < 128; k += 12) {
    tpCtx.beginPath();
    tpCtx.moveTo(k, 0);
    tpCtx.lineTo(k, 128);
    tpCtx.moveTo(0, k);
    tpCtx.lineTo(128, k);
    tpCtx.stroke();
  }
  const tarpBlueMap = new THREE.CanvasTexture(tpC);
  tarpBlueMap.colorSpace = THREE.SRGBColorSpace;

  // 10. ARCHITECTURAL CLADDING STONE (Entrance Arch monumental towers!)
  const [sbC, sbCtx] = makeCanvas(256, 256);
  const rngSb = createRng(9008);
  sbCtx.fillStyle = "#5a5752";
  sbCtx.fillRect(0, 0, 256, 256);
  for (let r = 0; r < 8; r++) {
    const y = r * 32;
    const off = r % 2 === 0 ? 0 : 32;
    for (let c = -1; c < 5; c++) {
      const x = c * 64 + off + 2;
      const tone = 112 + Math.floor((rngSb() - 0.5) * 32);
      sbCtx.fillStyle = `rgb(${tone + 6},${tone + 2},${tone - 4})`;
      sbCtx.fillRect(x, y + 2, 60, 28);
    }
  }
  const stoneBlockMap = new THREE.CanvasTexture(sbC);
  stoneBlockMap.colorSpace = THREE.SRGBColorSpace;
  stoneBlockMap.wrapS = stoneBlockMap.wrapT = THREE.RepeatWrapping;
  stoneBlockMap.repeat.set(1, 2);

  const all = [
    broadleafClusterMap,
    palmFrondMap,
    grassTuftMap,
    barkMap,
    barkBump,
    gravelMap,
    sandMap,
    solarPanelMap,
    shutterWoodMap,
    tarpBlueMap,
    stoneBlockMap,
  ];
  cachedPack = {
    broadleafClusterMap,
    palmFrondMap,
    grassTuftMap,
    barkMap,
    barkBump,
    gravelMap,
    sandMap,
    solarPanelMap,
    shutterWoodMap,
    tarpBlueMap,
    stoneBlockMap,
    dispose: () => {
      all.forEach((t) => t.dispose());
      cachedPack = null;
    },
  };
  return cachedPack;
}
