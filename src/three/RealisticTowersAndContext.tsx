"use client";

import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { getTextureLibrary } from "./textures";
import { getRealisticTextures } from "./proceduralAlphaTextures";

/**
 * Helper to draw a steel strut cylinder cleanly between any two 3D points (true lattice truss!)
 */
function TrussBar({
  a,
  b,
  radius = 0.04,
  color = "#7c8691",
}: {
  a: [number, number, number];
  b: [number, number, number];
  radius?: number;
  color?: string;
}) {
  const { mid, quat, len } = useMemo(() => {
    const va = new THREE.Vector3(...a);
    const vb = new THREE.Vector3(...b);
    const dir = new THREE.Vector3().subVectors(vb, va);
    const length = dir.length();
    const midpoint = new THREE.Vector3().addVectors(va, vb).multiplyScalar(0.5);
    const quaternion = new THREE.Quaternion().setFromUnitVectors(
      new THREE.Vector3(0, 1, 0),
      dir.clone().normalize()
    );
    return { mid: midpoint, quat: quaternion, len: length };
  }, [a, b]);

  return (
    <mesh position={mid} quaternion={quat} castShadow>
      <cylinderGeometry args={[radius, radius, len, 6]} />
      <meshStandardMaterial color={color} metalness={0.72} roughness={0.38} />
    </mesh>
  );
}

/**
 * Iconic Real-World Indian Gated-Layout Overhead Water Storage Tank (OHT) Tower
 * Positioned cleanly on the NE utility corner beside Plot 18/38 & Canal (zero plot overlap).
 */
export function OverheadWaterTankTower({
  position = [-28.5, 0, 16.8] as [number, number, number],
  nightFactor,
}: {
  position?: [number, number, number];
  nightFactor: number;
}) {
  const tex = useMemo(() => getTextureLibrary(), []);

  // 8 RCC Staging columns arranged in a circle
  const stagingH = 6.2;
  const ringR = 1.68;
  const colAngles = useMemo(() => Array.from({ length: 8 }, (_, i) => (i / 8) * Math.PI * 2), []);
  const ringLevels = [2.0, 4.1, stagingH];

  return (
    <group position={position}>
      {/* Concrete foundation pad & compound apron */}
      <mesh position={[0, 0.08, 0]} receiveShadow castShadow>
        <cylinderGeometry args={[2.55, 2.75, 0.16, 16]} />
        <meshStandardMaterial map={tex.concreteMap} color="#cac6be" roughness={0.88} />
      </mesh>

      {/* Low utility pump room tucked between staging columns */}
      <group position={[0, 0.16, 0]}>
        <mesh position={[0, 0.72, 0]} castShadow receiveShadow>
          <boxGeometry args={[1.65, 1.44, 1.55]} />
          <meshStandardMaterial map={tex.stuccoMap} color="#e6dfd1" roughness={0.85} />
        </mesh>
        <mesh position={[0, 1.49, 0]} castShadow>
          <boxGeometry args={[1.85, 0.1, 1.75]} />
          <meshStandardMaterial color="#58616c" roughness={0.72} />
        </mesh>
        {/* Pump room steel door */}
        <mesh position={[0, 0.58, 0.79]}>
          <boxGeometry args={[0.58, 1.05, 0.04]} />
          <meshStandardMaterial color="#2a5d8a" metalness={0.5} roughness={0.45} />
        </mesh>
      </group>

      {/* 8 RCC Columns */}
      {colAngles.map((a, i) => (
        <mesh
          key={i}
          position={[Math.cos(a) * ringR, stagingH * 0.5 + 0.16, Math.sin(a) * ringR]}
          castShadow
        >
          <cylinderGeometry args={[0.14, 0.17, stagingH, 8]} />
          <meshStandardMaterial color="#d2cec6" roughness={0.86} />
        </mesh>
      ))}

      {/* 3 Horizontal Ring Tie-Beams */}
      {ringLevels.map((y, i) => (
        <mesh key={i} position={[0, y, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow>
          <torusGeometry args={[ringR, 0.1, 8, 24]} />
          <meshStandardMaterial color="#c9c5bd" roughness={0.85} />
        </mesh>
      ))}

      {/* Vertical supply & overflow standpipes */}
      <mesh position={[0.42, stagingH * 0.52, 0.92]}>
        <cylinderGeometry args={[0.09, 0.09, stagingH + 0.3, 8]} />
        <meshStandardMaterial color="#2b5f8e" metalness={0.45} roughness={0.42} />
      </mesh>
      <mesh position={[-0.38, stagingH * 0.52, 0.95]}>
        <cylinderGeometry args={[0.06, 0.06, stagingH + 0.3, 8]} />
        <meshStandardMaterial color="#6c757d" metalness={0.6} roughness={0.4} />
      </mesh>

      {/* Caged Steel Access Ladder climbing south side */}
      <group position={[0, stagingH * 0.52, ringR + 0.34]}>
        {[-0.18, 0.18].map((lx, i) => (
          <mesh key={i} position={[lx, 0, 0]}>
            <cylinderGeometry args={[0.025, 0.025, stagingH + 2.8, 6]} />
            <meshStandardMaterial color="#4a5058" metalness={0.75} roughness={0.35} />
          </mesh>
        ))}
        {Array.from({ length: 14 }, (_, r) => (
          <mesh key={r} position={[0, -stagingH * 0.48 + r * 0.65, 0]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.018, 0.018, 0.36, 5]} />
            <meshStandardMaterial color="#4a5058" metalness={0.75} roughness={0.4} />
          </mesh>
        ))}
      </group>

      {/* Flared conical tank bottom */}
      <mesh position={[0, stagingH + 0.65, 0]} castShadow>
        <cylinderGeometry args={[2.38, 1.72, 1.05, 24]} />
        <meshStandardMaterial color="#eceae3" roughness={0.72} />
      </mesh>

      {/* Main Elevated Cylindrical Water Tank Drum */}
      <mesh position={[0, stagingH + 2.15, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[2.38, 2.38, 2.1, 24]} />
        <meshStandardMaterial color="#f2f3f0" roughness={0.68} />
      </mesh>
      {/* Signature Royal-Blue Accent Band around tank */}
      <mesh position={[0, stagingH + 2.25, 0]}>
        <cylinderGeometry args={[2.405, 2.405, 0.56, 24, 1, true]} />
        <meshStandardMaterial color="#1e6ba8" roughness={0.55} side={THREE.DoubleSide} />
      </mesh>
      <mesh position={[0, stagingH + 1.88, 0]}>
        <cylinderGeometry args={[2.405, 2.405, 0.14, 24, 1, true]} />
        <meshStandardMaterial color="#f5b731" roughness={0.42} side={THREE.DoubleSide} />
      </mesh>

      {/* Top Walkthrough Balcony + Handrail Safety Ring */}
      <mesh position={[0, stagingH + 3.22, 0]} castShadow>
        <cylinderGeometry args={[2.68, 2.44, 0.14, 24]} />
        <meshStandardMaterial color="#dcd9d0" roughness={0.82} />
      </mesh>
      <mesh position={[0, stagingH + 3.68, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[2.62, 0.035, 6, 28]} />
        <meshStandardMaterial color="#3c434d" metalness={0.75} roughness={0.35} />
      </mesh>

      {/* Conical Dome Roof + Lightning Arrestor + Aviation Beacon */}
      <mesh position={[0, stagingH + 3.78, 0]} castShadow>
        <coneGeometry args={[2.52, 1.0, 24]} />
        <meshStandardMaterial color="#e6e4dd" roughness={0.74} />
      </mesh>
      <mesh position={[0, stagingH + 4.72, 0]}>
        <cylinderGeometry args={[0.025, 0.04, 1.1, 6]} />
        <meshStandardMaterial color="#adb5bd" metalness={0.9} roughness={0.2} />
      </mesh>
      <mesh position={[0, stagingH + 5.28, 0]}>
        <sphereGeometry args={[0.1, 10, 10]} />
        <meshStandardMaterial
          color="#ff3b3b"
          emissive="#ff2a2a"
          emissiveIntensity={0.4 + nightFactor * 3.5}
          toneMapped={false}
        />
      </mesh>
    </group>
  );
}

/**
 * True Tapered 4-Leg X-Braced Steel Lattice 5G Telecom Cell Tower
 * with dual circular maintenance platforms, sector panel antennas, circular microwave drums,
 * ground shelter cabin, and pulsing red aviation obstruction beacon!
 */
export function TelecomCellTower({
  position = [-36.0, 0, -28.0] as [number, number, number],
  nightFactor,
}: {
  position?: [number, number, number];
  nightFactor: number;
}) {
  const beaconRef = useRef<THREE.MeshStandardMaterial>(null);
  const height = 18.5;
  const tiers = 6;
  const baseHalf = 1.65;
  const topHalf = 0.42;

  const { legs, braces } = useMemo(() => {
    const legList: Array<{ a: [number, number, number]; b: [number, number, number] }> = [];
    const braceList: Array<{ a: [number, number, number]; b: [number, number, number] }> = [];

    const corners = (y: number) => {
      const t = y / height;
      const h = baseHalf + (topHalf - baseHalf) * t;
      return [
        [-h, y, -h] as [number, number, number],
        [h, y, -h] as [number, number, number],
        [h, y, h] as [number, number, number],
        [-h, y, h] as [number, number, number],
      ];
    };

    for (let i = 0; i < tiers; i++) {
      const y0 = (i / tiers) * height;
      const y1 = ((i + 1) / tiers) * height;
      const c0 = corners(y0);
      const c1 = corners(y1);
      for (let s = 0; s < 4; s++) {
        const sn = (s + 1) % 4;
        legList.push({ a: c0[s], b: c1[s] });
        // X-braces + horizontal girt on every face
        braceList.push({ a: c0[s], b: c1[sn] });
        braceList.push({ a: c0[sn], b: c1[s] });
        braceList.push({ a: c1[s], b: c1[sn] });
      }
    }
    return { legs: legList, braces: braceList };
  }, []);

  useFrame(({ clock }) => {
    if (!beaconRef.current) return;
    const blink = Math.sin(clock.elapsedTime * 3.2) > 0.25 ? 1 : 0.15;
    beaconRef.current.emissiveIntensity = (0.6 + nightFactor * 4.5) * blink;
  });

  return (
    <group position={position}>
      {/* Concrete equipment compound pad */}
      <mesh position={[0, 0.1, 0]} receiveShadow castShadow>
        <boxGeometry args={[5.8, 0.2, 5.8]} />
        <meshStandardMaterial color="#b4b0a7" roughness={0.9} />
      </mesh>
      {/* BTS Shelter Cabinet */}
      <mesh position={[1.65, 0.9, 1.4]} castShadow>
        <boxGeometry args={[1.6, 1.4, 1.4]} />
        <meshStandardMaterial color="#d8dde2" roughness={0.62} />
      </mesh>
      <mesh position={[2.46, 0.8, 1.4]}>
        <boxGeometry args={[0.04, 0.6, 0.4]} />
        <meshStandardMaterial color="#3c444e" metalness={0.6} roughness={0.4} />
      </mesh>

      {/* Painted red/white aviation warning sections (lower/upper alternating steel!) */}
      {legs.map((l, i) => (
        <TrussBar
          key={`l${i}`}
          a={l.a}
          b={l.b}
          radius={0.075}
          color={Math.floor(i / 4) % 2 === 1 ? "#d14138" : "#d8dee4"}
        />
      ))}
      {braces.map((b, i) => (
        <TrussBar
          key={`b${i}`}
          a={b.a}
          b={b.b}
          radius={0.032}
          color={Math.floor(i / 12) % 2 === 1 ? "#cc4b42" : "#9aa4b0"}
        />
      ))}

      {/* Upper & Mid Maintenance Platforms + Sector 5G Panel Antennas */}
      {[13.0, 17.6].map((py, idx) => (
        <group key={idx} position={[0, py, 0]}>
          <mesh>
            <cylinderGeometry args={[1.22, 1.18, 0.1, 14]} />
            <meshStandardMaterial color="#68727d" metalness={0.75} roughness={0.4} />
          </mesh>
          <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 0.35, 0]}>
            <torusGeometry args={[1.2, 0.035, 6, 18]} />
            <meshStandardMaterial color="#8d97a3" metalness={0.78} roughness={0.35} />
          </mesh>
          {/* 3 Directional White 5G Panel Antenna Arrays */}
          {[0, 2.09, 4.18].map((ang, k) => (
            <group key={k} rotation={[0, ang, 0]} position={[Math.sin(ang) * 1.18, 0.35, Math.cos(ang) * 1.18]}>
              <mesh castShadow>
                <boxGeometry args={[0.34, 1.55, 0.14]} />
                <meshStandardMaterial color="#f1f5f9" roughness={0.35} />
              </mesh>
              <mesh position={[0.28, -0.1, -0.18]} rotation={[Math.PI / 2, 0, -0.3]}>
                <cylinderGeometry args={[0.34, 0.34, 0.16, 14]} />
                <meshStandardMaterial color="#e5eaef" roughness={0.38} />
              </mesh>
            </group>
          ))}
        </group>
      ))}

      {/* Lightning Spire & Blinking Red Aviation Beacon */}
      <mesh position={[0, height + 1.35, 0]}>
        <cylinderGeometry args={[0.025, 0.055, 2.7, 6]} />
        <meshStandardMaterial color="#cbd5e1" metalness={0.85} roughness={0.25} />
      </mesh>
      <mesh position={[0, height + 2.72, 0]}>
        <sphereGeometry args={[0.14, 10, 10]} />
        <meshStandardMaterial
          ref={beaconRef}
          color="#ff3b3b"
          emissive="#ff1e1e"
          emissiveIntensity={2.5}
          toneMapped={false}
        />
      </mesh>
    </group>
  );
}

/**
 * High-Tension Power Transmission Lattice Pylon + Sagging Catenary Wires
 * running across the rolling countryside ridge north-east of the river!
 */
export function HighTensionTransmissionLine() {
  const towerPositions: [number, number, number][] = useMemo(
    () => [
      [-48.0, 2.5, -58.0],
      [-4.0, 1.6, -54.0],
      [42.0, 1.8, -46.0],
    ],
    []
  );

  // Build sagging catenary cables connecting consecutive towers
  const cables = useMemo(() => {
    const out: THREE.BufferGeometry[] = [];
    const armHeights = [10.8, 13.8];
    const armOffsets = [-2.9, 2.9];
    for (let i = 0; i < towerPositions.length - 1; i++) {
      const p0 = towerPositions[i];
      const p1 = towerPositions[i + 1];
      for (const ah of armHeights) {
        for (const ao of armOffsets) {
          const start = new THREE.Vector3(p0[0], p0[1] + ah, p0[2] + ao);
          const end = new THREE.Vector3(p1[0], p1[1] + ah, p1[2] + ao);
          const mid = new THREE.Vector3().addVectors(start, end).multiplyScalar(0.5);
          mid.y -= 2.6; // authentic parabolic wire sag!
          const curve = new THREE.QuadraticBezierCurve3(start, mid, end);
          out.push(new THREE.TubeGeometry(curve, 24, 0.04, 4, false));
        }
      }
    }
    return out;
  }, [towerPositions]);

  return (
    <group>
      {towerPositions.map((pos, idx) => (
        <TransmissionPylon key={idx} position={pos} />
      ))}
      {cables.map((geo, i) => (
        <mesh key={i} geometry={geo}>
          <meshStandardMaterial color="#1f252d" roughness={0.6} />
        </mesh>
      ))}
    </group>
  );
}

function TransmissionPylon({ position }: { position: [number, number, number] }) {
  const H = 16.0;
  const tiers = 5;
  const { bars } = useMemo(() => {
    const list: Array<{ a: [number, number, number]; b: [number, number, number]; r: number }> = [];
    const corners = (y: number) => {
      const t = y / H;
      const w = 1.55 + (0.35 - 1.55) * t;
      return [
        [-w, y, -w] as [number, number, number],
        [w, y, -w] as [number, number, number],
        [w, y, w] as [number, number, number],
        [-w, y, w] as [number, number, number],
      ];
    };
    for (let i = 0; i < tiers; i++) {
      const c0 = corners((i / tiers) * H);
      const c1 = corners(((i + 1) / tiers) * H);
      for (let s = 0; s < 4; s++) {
        const sn = (s + 1) % 4;
        list.push({ a: c0[s], b: c1[s], r: 0.07 });
        list.push({ a: c0[s], b: c1[sn], r: 0.032 });
        list.push({ a: c0[sn], b: c1[s], r: 0.032 });
      }
    }
    return { bars: list };
  }, []);

  return (
    <group position={position}>
      {bars.map((b, i) => (
        <TrussBar key={i} a={b.a} b={b.b} radius={b.r} color="#8c96a2" />
      ))}
      {/* Twin wide cross-arms with ceramic insulator discs */}
      {[10.8, 13.8].map((ay, i) => (
        <group key={i} position={[0, ay, 0]}>
          <mesh castShadow>
            <boxGeometry args={[0.38, 0.28, 6.4]} />
            <meshStandardMaterial color="#7d8794" metalness={0.7} roughness={0.42} />
          </mesh>
          {[-2.9, 2.9].map((oz, k) => (
            <mesh key={k} position={[0, -0.35, oz]}>
              <cylinderGeometry args={[0.1, 0.14, 0.6, 8]} />
              <meshStandardMaterial color="#584336" roughness={0.4} />
            </mesh>
          ))}
        </group>
      ))}
    </group>
  );
}

/**
 * High-Mast Stadium / Venture Floodlight Tower beside Entrance Plaza & Central Avenue
 * illuminating the entire venture gateway at Golden Hour & Evening!
 */
export function HighMastLightTower({
  position = [-8.2, 0, 27.6] as [number, number, number],
  nightFactor,
}: {
  position?: [number, number, number];
  nightFactor: number;
}) {
  const tex = useMemo(() => getTextureLibrary(), []);

  return (
    <group position={position}>
      <mesh position={[0, 0.18, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.55, 0.65, 0.36, 12]} />
        <meshStandardMaterial color="#9ea3a8" roughness={0.86} />
      </mesh>
      <mesh position={[0, 4.9, 0]} castShadow>
        <cylinderGeometry args={[0.09, 0.21, 9.6, 10]} />
        <meshStandardMaterial color="#adb5bd" metalness={0.82} roughness={0.32} />
      </mesh>
      {/* Circular luminaire crown holding 6 high-output LED floodlights */}
      <mesh position={[0, 9.65, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.78, 0.05, 8, 20]} />
        <meshStandardMaterial color="#495057" metalness={0.8} roughness={0.35} />
      </mesh>
      {Array.from({ length: 6 }, (_, i) => {
        const ang = (i / 6) * Math.PI * 2;
        return (
          <mesh
            key={i}
            position={[Math.cos(ang) * 0.78, 9.55, Math.sin(ang) * 0.78]}
            rotation={[0.55, ang, 0]}
          >
            <boxGeometry args={[0.38, 0.12, 0.24]} />
            <meshStandardMaterial
              color="#fff9e6"
              emissive="#ffe29c"
              emissiveIntensity={0.25 + nightFactor * 4.0}
              toneMapped={false}
            />
          </mesh>
        );
      })}
      {nightFactor > 0.12 && (
        <>
          <sprite position={[0, 9.5, 0]} scale={[3.8, 3.8, 1]}>
            <spriteMaterial
              map={tex.softGlowMap}
              color="#ffe5a3"
              transparent
              opacity={nightFactor * 0.78}
              blending={THREE.AdditiveBlending}
              depthWrite={false}
            />
          </sprite>
          <mesh position={[0, 0.08, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[16, 16]} />
            <meshBasicMaterial
              map={tex.softGlowMap}
              color="#ffd68a"
              transparent
              opacity={nightFactor * 0.42}
              blending={THREE.AdditiveBlending}
              depthWrite={false}
            />
          </mesh>
        </>
      )}
    </group>
  );
}

/**
 * Real-world Surrounding Countryside Context Houses, Farm Sheds, & Distant Temple Gopuram
 * scattered authentically across the surrounding Andhra landscape (never inside the venture!).
 */
export function SurroundingVillageContext({ nightFactor }: { nightFactor: number }) {
  const tex = useMemo(() => getTextureLibrary(), []);
  const rTex = useMemo(() => getRealisticTextures(), []);

  const houses = useMemo(
    () => [
      { pos: [-56, 0.4, 24] as [number, number, number], rot: 0.22, w: 3.4, d: 2.6, h: 1.5, roof: "#a84c2e", wall: "#f2ebd9" },
      { pos: [-54, 0.2, 8] as [number, number, number], rot: -0.1, w: 4.1, d: 2.8, h: 1.65, roof: "#96462d", wall: "#e5e0d4" },
      { pos: [-62, 1.0, -14] as [number, number, number], rot: 0.18, w: 3.6, d: 2.4, h: 1.45, roof: "#6e7782", wall: "#e8e3d6" },
      { pos: [44, 0.8, 18] as [number, number, number], rot: -0.4, w: 3.8, d: 2.6, h: 1.5, roof: "#b05332", wall: "#f4efe4" },
      { pos: [50, 1.3, 30] as [number, number, number], rot: 0.35, w: 4.4, d: 3.0, h: 1.8, roof: "#8d4329", wall: "#ebe2d2" },
      { pos: [36, 0.3, 38] as [number, number, number], rot: -0.15, w: 3.0, d: 2.4, h: 1.4, roof: "#7c858e", wall: "#e4e0d8" },
      { pos: [-28, 0.9, 48] as [number, number, number], rot: 0.25, w: 3.6, d: 2.6, h: 1.5, roof: "#a44b2c", wall: "#f0e8d6" },
      { pos: [16, 0.6, 52] as [number, number, number], rot: -0.25, w: 4.2, d: 2.8, h: 1.55, roof: "#9c482d", wall: "#ece4d4" },
    ],
    []
  );

  return (
    <group>
      {houses.map((h, i) => (
        <group key={i} position={h.pos} rotation={[0, h.rot, 0]}>
          {/* Granite plinth & compound wall hint */}
          <mesh position={[0, 0.12, 0]} receiveShadow>
            <boxGeometry args={[h.w + 0.5, 0.24, h.d + 0.5]} />
            <meshStandardMaterial color="#8f8b82" roughness={0.9} />
          </mesh>
          <mesh position={[0, h.h * 0.5 + 0.16, 0]} castShadow receiveShadow>
            <boxGeometry args={[h.w, h.h, h.d]} />
            <meshStandardMaterial map={tex.stuccoMap} color={h.wall} roughness={0.86} />
          </mesh>
          {/* Overhanging pitched roof with fascia */}
          <mesh position={[0, h.h + 0.18, 0]} castShadow>
            <boxGeometry args={[h.w + 0.48, 0.12, h.d + 0.48]} />
            <meshStandardMaterial color="#dcd3c2" roughness={0.8} />
          </mesh>
          <mesh position={[0, h.h + 0.72, 0]} rotation={[0, Math.PI / 4, 0]} castShadow>
            <coneGeometry args={[Math.max(h.w, h.d) * 0.78, 1.15, 4]} />
            <meshStandardMaterial
              map={h.roof === "#6e7782" || h.roof === "#7c858e" ? rTex.gravelMap : tex.roofTileMap}
              color={h.roof}
              roughness={0.76}
            />
          </mesh>
          {/* Front door, twin recessed windows & chajja */}
          <mesh position={[0, 0.65, h.d * 0.51]}>
            <planeGeometry args={[0.52, 0.92]} />
            <meshStandardMaterial color="#59331d" roughness={0.55} />
          </mesh>
          {[-h.w * 0.28, h.w * 0.28].map((wx, k) => (
            <group key={k} position={[wx, h.h * 0.52 + 0.18, h.d * 0.51]}>
              <mesh>
                <planeGeometry args={[0.62, 0.44]} />
                <meshStandardMaterial
                  color={nightFactor > 0.2 ? "#ffdda0" : "#557fa3"}
                  emissive="#ffca6d"
                  emissiveIntensity={nightFactor * 1.9}
                  roughness={0.22}
                />
              </mesh>
              <mesh position={[0, 0.26, 0.08]}>
                <boxGeometry args={[0.76, 0.06, 0.2]} />
                <meshStandardMaterial color="#e5dcd0" roughness={0.78} />
              </mesh>
            </group>
          ))}
        </group>
      ))}

      {/* Ornate Stepped South-Indian Dravidian Temple Gopuram on the Eastern Ridge */}
      <group position={[66, 2.5, -18]}>
        {/* Wide stone mandapa base */}
        <mesh position={[0, 0.7, 0]} castShadow receiveShadow>
          <boxGeometry args={[4.4, 1.4, 3.2]} />
          <meshStandardMaterial map={rTex.stoneBlockMap} color="#dfd2bd" roughness={0.85} />
        </mesh>
        {/* Central dark arched gateway entrance */}
        <mesh position={[-2.21, 0.62, 0]} rotation={[0, -Math.PI / 2, 0]}>
          <planeGeometry args={[1.1, 1.05]} />
          <meshStandardMaterial color="#1f1a16" roughness={0.95} />
        </mesh>
        {[
          { y: 2.0, w: 3.6, d: 2.6, h: 1.25, col: "#e7cfa7" },
          { y: 3.2, w: 2.95, d: 2.1, h: 1.05, col: "#dfaa72" },
          { y: 4.25, w: 2.35, d: 1.65, h: 0.92, col: "#d18952" },
          { y: 5.15, w: 1.75, d: 1.25, h: 0.78, col: "#c26d3c" },
        ].map((tier, idx) => (
          <group key={idx} position={[0, tier.y, 0]}>
            <mesh castShadow>
              <boxGeometry args={[tier.w, tier.h, tier.d]} />
              <meshStandardMaterial color={tier.col} roughness={0.82} />
            </mesh>
            {/* Sculpted horizontal cornice ledge */}
            <mesh position={[0, tier.h * 0.45, 0]}>
              <boxGeometry args={[tier.w + 0.28, 0.16, tier.d + 0.26]} />
              <meshStandardMaterial color="#f0e2c6" roughness={0.78} />
            </mesh>
          </group>
        ))}
        {/* Curved barrel-vault shikhara crown */}
        <mesh position={[0, 5.82, 0]} rotation={[0, 0, Math.PI / 2]} castShadow>
          <cylinderGeometry args={[0.56, 0.56, 1.95, 14, 1, false, 0, Math.PI]} />
          <meshStandardMaterial color="#d48342" roughness={0.72} />
        </mesh>
        {/* 5 gleaming gold kalasam finials */}
        {[-0.68, -0.34, 0, 0.34, 0.68].map((kx, i) => (
          <mesh key={i} position={[kx, 6.52, 0]}>
            <coneGeometry args={[0.095, 0.52, 8]} />
            <meshStandardMaterial color="#f5b731" metalness={0.84} roughness={0.2} />
          </mesh>
        ))}
      </group>
    </group>
  );
}
