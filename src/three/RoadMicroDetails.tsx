"use client";

import { useMemo } from "react";
import * as THREE from "three";

function makeStreetSignTex(label: string) {
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 64;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = "#166534";
  ctx.fillRect(0, 0, 256, 64);
  ctx.strokeStyle = "#f8fafc";
  ctx.lineWidth = 4;
  ctx.strokeRect(4, 4, 248, 56);
  ctx.fillStyle = "#ffffff";
  ctx.font = "800 28px 'Inter', system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(label, 128, 34);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/**
 * Authentic minute real-world Indian township road & utility micro-details:
 * - Black & white painted corner kerb blocks at main junctions
 * - Yellow & black striped speed breakers before Entrance Arch & crossroads
 * - Recessed cast-iron storm-drain gully grates along curbs
 * - Green avenue street-name signposts
 * - Twin-pole DP Electrical Transformer Substation Yard beside the Water Tower!
 */
export function RoadMicroDetails() {
  const signs = useMemo(
    () => [
      { pos: [-4.05, 0, 1.4] as [number, number, number], rot: 0, tex: makeStreetSignTex("MAIN AVENUE") },
      { pos: [12.05, 0, 4.75] as [number, number, number], rot: Math.PI / 2, tex: makeStreetSignTex("EAST AVENUE") },
      { pos: [-12.7, 0, -13.4] as [number, number, number], rot: 0, tex: makeStreetSignTex("PHASE 376 RD") },
    ],
    []
  );

  // Yellow & black speed-breaker strips
  const speedBreakers = [
    { pos: [-2.5, 0.082, 27.6] as [number, number, number], w: 2.9, rot: 0 },
    { pos: [-2.5, 0.082, 5.2] as [number, number, number], w: 2.8, rot: 0 },
    { pos: [10.5, 0.082, 5.2] as [number, number, number], w: 2.8, rot: 0 },
  ];

  // Painted black & white kerb strips along Main Avenue edges
  const kerbBlocks: Array<{ x: number; z: number; white: boolean }> = [];
  for (let z = 19.6; z <= 25.0; z += 0.6) {
    kerbBlocks.push({ x: -3.96, z, white: Math.round(z * 10) % 12 === 0 });
    kerbBlocks.push({ x: -1.04, z, white: Math.round(z * 10) % 12 === 0 });
  }

  return (
    <group>
      {/* Yellow/Black Speed Breakers */}
      {speedBreakers.map((sb, i) => (
        <group key={i} position={sb.pos} rotation={[0, sb.rot, 0]}>
          {[-0.9, -0.3, 0.3, 0.9].map((ox, k) => (
            <mesh key={k} position={[ox, 0, 0]} receiveShadow>
              <boxGeometry args={[0.58, 0.042, 0.34]} />
              <meshStandardMaterial
                color={k % 2 === 0 ? "#f5b731" : "#1c2026"}
                roughness={0.78}
              />
            </mesh>
          ))}
        </group>
      ))}

      {/* Painted Black & White Entrance Kerb Blocks */}
      {kerbBlocks.map((kb, i) => (
        <mesh key={i} position={[kb.x, 0.085, kb.z]} receiveShadow>
          <boxGeometry args={[0.14, 0.09, 0.56]} />
          <meshStandardMaterial color={kb.white ? "#f1f5f9" : "#22262c"} roughness={0.82} />
        </mesh>
      ))}

      {/* Cast-iron roadside storm-drain gully grates */}
      {[
        [-3.68, 12.2],
        [-1.32, 12.2],
        [-3.68, -6.5],
        [9.32, 12.2],
        [11.68, 12.2],
        [3.5, 19.65],
      ].map(([gx, gz], i) => (
        <mesh key={i} position={[gx, 0.074, gz]}>
          <boxGeometry args={[0.38, 0.015, 0.55]} />
          <meshStandardMaterial color="#343a40" metalness={0.75} roughness={0.45} />
        </mesh>
      ))}

      {/* Avenue Street Name Signposts */}
      {signs.map((s, i) => (
        <group key={i} position={s.pos} rotation={[0, s.rot, 0]}>
          <mesh position={[0, 0.65, 0]} castShadow>
            <cylinderGeometry args={[0.025, 0.03, 1.3, 6]} />
            <meshStandardMaterial color="#64748b" metalness={0.75} roughness={0.35} />
          </mesh>
          <mesh position={[0, 1.24, 0.03]}>
            <boxGeometry args={[0.92, 0.23, 0.025]} />
            <meshStandardMaterial map={s.tex} roughness={0.4} />
          </mesh>
        </group>
      ))}

      {/* Real-world Twin-Pole Electrical Distribution Transformer Yard beside OHT Water Tower */}
      <group position={[-23.6, 0, 16.5]}>
        <mesh position={[0, 0.08, 0]} receiveShadow>
          <boxGeometry args={[2.6, 0.16, 1.8]} />
          <meshStandardMaterial color="#b5b2a8" roughness={0.9} />
        </mesh>
        {/* Twin vertical concrete H-poles */}
        {[-0.78, 0.78].map((px, i) => (
          <mesh key={i} position={[px, 2.05, 0]} castShadow>
            <boxGeometry args={[0.16, 4.0, 0.16]} />
            <meshStandardMaterial color="#bdbab2" roughness={0.88} />
          </mesh>
        ))}
        {/* Horizontal steel channel cross-arms */}
        {[2.2, 3.35].map((cy, i) => (
          <mesh key={i} position={[0, cy, 0]} castShadow>
            <boxGeometry args={[2.1, 0.1, 0.14]} />
            <meshStandardMaterial color="#495057" metalness={0.72} roughness={0.4} />
          </mesh>
        ))}
        {/* Finned grey 100kVA Oil Transformer Tank sitting on mid deck */}
        <mesh position={[0, 2.58, 0]} castShadow>
          <boxGeometry args={[0.92, 0.68, 0.56]} />
          <meshStandardMaterial color="#6c7884" metalness={0.55} roughness={0.45} />
        </mesh>
        {/* Cooling fins */}
        {[-0.3, -0.1, 0.1, 0.3].map((fx, i) => (
          <mesh key={i} position={[fx, 2.58, 0.31]}>
            <boxGeometry args={[0.04, 0.52, 0.12]} />
            <meshStandardMaterial color="#59636d" metalness={0.6} roughness={0.4} />
          </mesh>
        ))}
        {/* Ceramic HV Bushings */}
        {[-0.3, 0, 0.3].map((bx, i) => (
          <mesh key={i} position={[bx, 3.04, 0]}>
            <cylinderGeometry args={[0.05, 0.065, 0.28, 8]} />
            <meshStandardMaterial color="#6e4836" roughness={0.35} />
          </mesh>
        ))}
        {/* Yellow Danger / Substation Placard */}
        <mesh position={[0.78, 1.3, 0.1]}>
          <boxGeometry args={[0.28, 0.2, 0.02]} />
          <meshStandardMaterial color="#f5b731" roughness={0.45} />
        </mesh>
      </group>
    </group>
  );
}
