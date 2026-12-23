import * as THREE from "three";

export interface SceneLightingState {
  sunPos: [number, number, number];
  sunColor: string;
  sunIntensity: number;
  fillPos: [number, number, number];
  fillColor: string;
  fillIntensity: number;
  hemiSky: string;
  hemiGround: string;
  hemiIntensity: number;
  ambientIntensity: number;
  skyTop: string;
  skyMid: string;
  skyHorizon: string;
  fogColor: string;
  fogNear: number;
  fogFar: number;
  maquetteBg: string;
  exposure: number;
  nightFactor: number; // 0 = bright day, 1 = full evening twilight
  envIntensity: number;
}

interface Keyframe {
  hour: number;
  sunColor: string;
  sunIntensity: number;
  fillColor: string;
  fillIntensity: number;
  hemiSky: string;
  hemiGround: string;
  hemiIntensity: number;
  ambientIntensity: number;
  skyTop: string;
  skyMid: string;
  skyHorizon: string;
  fogColor: string;
  maquetteBg: string;
  exposure: number;
  nightFactor: number;
  envIntensity: number;
}

const KEYFRAMES: Keyframe[] = [
  {
    hour: 6.0,
    sunColor: "#ffb885",
    sunIntensity: 1.5,
    fillColor: "#8fb4e8",
    fillIntensity: 0.45,
    hemiSky: "#a8c0e4",
    hemiGround: "#6f6858",
    hemiIntensity: 0.65,
    ambientIntensity: 0.18,
    skyTop: "#36568b",
    skyMid: "#91a7cc",
    skyHorizon: "#ffd2ad",
    fogColor: "#e6cbb6",
    maquetteBg: "#d4cdc5",
    exposure: 1.0,
    nightFactor: 0.25,
    envIntensity: 0.52,
  },
  {
    hour: 8.0,
    sunColor: "#ffe4be",
    sunIntensity: 2.35,
    fillColor: "#b8d4f5",
    fillIntensity: 0.5,
    hemiSky: "#cce0fa",
    hemiGround: "#8a8f72",
    hemiIntensity: 0.78,
    ambientIntensity: 0.22,
    skyTop: "#2f6ec4",
    skyMid: "#89bce8",
    skyHorizon: "#f1e8d6",
    fogColor: "#dde4e0",
    maquetteBg: "#d4dcc9",
    exposure: 1.05,
    nightFactor: 0.0,
    envIntensity: 0.62,
  },
  {
    hour: 12.0,
    sunColor: "#fff8ed",
    sunIntensity: 2.85,
    fillColor: "#cfe1fa",
    fillIntensity: 0.55,
    hemiSky: "#d8ebff",
    hemiGround: "#8f9a7c",
    hemiIntensity: 0.9,
    ambientIntensity: 0.26,
    skyTop: "#2563c2",
    skyMid: "#77b4ec",
    skyHorizon: "#dce9f5",
    fogColor: "#d7e3dc",
    maquetteBg: "#d5dec8",
    exposure: 1.04,
    nightFactor: 0.0,
    envIntensity: 0.68,
  },
  {
    hour: 16.0,
    sunColor: "#ffdfad",
    sunIntensity: 2.45,
    fillColor: "#b2c8eb",
    fillIntensity: 0.48,
    hemiSky: "#bfd4f2",
    hemiGround: "#8c8168",
    hemiIntensity: 0.76,
    ambientIntensity: 0.22,
    skyTop: "#3362b0",
    skyMid: "#9db4d8",
    skyHorizon: "#f2d6b3",
    fogColor: "#dfd8c8",
    maquetteBg: "#d7d4c4",
    exposure: 1.04,
    nightFactor: 0.06,
    envIntensity: 0.6,
  },
  {
    hour: 17.8,
    sunColor: "#ff9b54",
    sunIntensity: 2.15,
    fillColor: "#6d88bd",
    fillIntensity: 0.45,
    hemiSky: "#8f9ec7",
    hemiGround: "#59483b",
    hemiIntensity: 0.58,
    ambientIntensity: 0.16,
    skyTop: "#1f3266",
    skyMid: "#96728c",
    skyHorizon: "#ffaa68",
    fogColor: "#c89d86",
    maquetteBg: "#b8a99f",
    exposure: 1.04,
    nightFactor: 0.55,
    envIntensity: 0.46,
  },
  {
    hour: 19.2,
    sunColor: "#6d86c4",
    sunIntensity: 0.72,
    fillColor: "#485f99",
    fillIntensity: 0.35,
    hemiSky: "#445c91",
    hemiGround: "#262833",
    hemiIntensity: 0.42,
    ambientIntensity: 0.14,
    skyTop: "#0c1632",
    skyMid: "#1e2e5c",
    skyHorizon: "#6b5478",
    fogColor: "#252c44",
    maquetteBg: "#262d3d",
    exposure: 1.12,
    nightFactor: 0.92,
    envIntensity: 0.32,
  },
  {
    hour: 21.5,
    sunColor: "#8ea8e6",
    sunIntensity: 0.58,
    fillColor: "#394d78",
    fillIntensity: 0.3,
    hemiSky: "#2a3e6b",
    hemiGround: "#181d26",
    hemiIntensity: 0.36,
    ambientIntensity: 0.14,
    skyTop: "#070c1c",
    skyMid: "#121f3d",
    skyHorizon: "#233459",
    fogColor: "#151d30",
    maquetteBg: "#1b212e",
    exposure: 1.18,
    nightFactor: 1.0,
    envIntensity: 0.28,
  },
];

const tmpA = new THREE.Color();
const tmpB = new THREE.Color();

function lerpColor(a: string, b: string, t: number): string {
  tmpA.set(a);
  tmpB.set(b);
  tmpA.lerp(tmpB, t);
  return `#${tmpA.getHexString()}`;
}

function lerp(a: number, b: number, t: number) {
  return a + (b - a) * t;
}

export function computeLightingState(hour: number): SceneLightingState {
  const h = Math.max(6.0, Math.min(21.5, hour));
  let k0 = KEYFRAMES[0];
  let k1 = KEYFRAMES[KEYFRAMES.length - 1];
  for (let i = 0; i < KEYFRAMES.length - 1; i++) {
    if (h >= KEYFRAMES[i].hour && h <= KEYFRAMES[i + 1].hour) {
      k0 = KEYFRAMES[i];
      k1 = KEYFRAMES[i + 1];
      break;
    }
  }
  const span = Math.max(0.001, k1.hour - k0.hour);
  const t = (h - k0.hour) / span;

  // Solar arc: East (+X) at morning → South-Overhead (+Z slightly) at noon → West (-X) evening
  const dayT = Math.max(0, Math.min(1, (h - 6.0) / 12.6));
  const sunAngle = dayT * Math.PI;
  const dist = 78;
  const isNight = h > 18.6;
  let sunPos: [number, number, number];
  if (isNight) {
    // Soft moonlight angled diagonally from NW for crisp architectural night relief
    sunPos = [-36, 46, 28];
  } else {
    const sx = Math.cos(sunAngle) * dist;
    const sy = Math.max(11, Math.sin(sunAngle) * dist * 0.88);
    const sz = 24 + Math.sin(sunAngle) * 16; // slightly south to front-light facades & plots
    sunPos = [sx, sy, sz];
  }

  return {
    sunPos,
    sunColor: lerpColor(k0.sunColor, k1.sunColor, t),
    sunIntensity: lerp(k0.sunIntensity, k1.sunIntensity, t),
    fillPos: [-sunPos[0] * 0.6, 28, -sunPos[2] * 0.7],
    fillColor: lerpColor(k0.fillColor, k1.fillColor, t),
    fillIntensity: lerp(k0.fillIntensity, k1.fillIntensity, t),
    hemiSky: lerpColor(k0.hemiSky, k1.hemiSky, t),
    hemiGround: lerpColor(k0.hemiGround, k1.hemiGround, t),
    hemiIntensity: lerp(k0.hemiIntensity, k1.hemiIntensity, t),
    ambientIntensity: lerp(k0.ambientIntensity, k1.ambientIntensity, t),
    skyTop: lerpColor(k0.skyTop, k1.skyTop, t),
    skyMid: lerpColor(k0.skyMid, k1.skyMid, t),
    skyHorizon: lerpColor(k0.skyHorizon, k1.skyHorizon, t),
    fogColor: lerpColor(k0.fogColor, k1.fogColor, t),
    fogNear: 105,
    fogFar: 255,
    maquetteBg: lerpColor(k0.maquetteBg, k1.maquetteBg, t),
    exposure: lerp(k0.exposure, k1.exposure, t),
    nightFactor: lerp(k0.nightFactor, k1.nightFactor, t),
    envIntensity: lerp(k0.envIntensity, k1.envIntensity, t),
  };
}
