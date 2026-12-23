"use client";

import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import {
  STREET_LAMPS,
  TRAFFIC_LOOP_EAST,
  TRAFFIC_LOOP_MAIN,
  TRAFFIC_LOOP_NORTH,
  TRAFFIC_LOOP_WEST376,
} from "@/data/kuberaLayout";
import { getTextureLibrary } from "./textures";
import { getRealisticTextures } from "./proceduralAlphaTextures";
import type { Point2D } from "@/types/plot";

/**
 * Modern tapered octagonal solar-ready LED streetlamp poles with concrete plinth collar,
 * finned LED housing, tilted solar PV module, and warm dusk/evening light pools!
 */
export function RealisticStreetLamps({ nightFactor }: { nightFactor: number }) {
  const tex = useMemo(() => getTextureLibrary(), []);
  const rTex = useMemo(() => getRealisticTextures(), []);

  return (
    <group>
      {STREET_LAMPS.map((lamp, idx) => (
        <group
          key={idx}
          position={[lamp.pos[0], 0.07, lamp.pos[1]]}
          rotation={[0, lamp.rotY, 0]}
        >
          {/* Concrete mounting plinth collar */}
          <mesh position={[0, 0.1, 0]} castShadow receiveShadow>
            <cylinderGeometry args={[0.09, 0.12, 0.2, 8]} />
            <meshStandardMaterial color="#b4b0a8" roughness={0.88} />
          </mesh>
          {/* Tapered octagonal galvanized steel shaft */}
          <mesh position={[0, 1.0, 0]} castShadow>
            <cylinderGeometry args={[0.028, 0.055, 1.8, 8]} />
            <meshStandardMaterial color="#96a0ab" metalness={0.84} roughness={0.32} />
          </mesh>
          {/* Curved overhang swan-neck bracket */}
          <mesh position={[0.26, 1.85, 0]} rotation={[0, 0, -0.22]} castShadow>
            <boxGeometry args={[0.52, 0.038, 0.04]} />
            <meshStandardMaterial color="#7b8591" metalness={0.8} roughness={0.34} />
          </mesh>
          {/* Tilted crystalline solar PV module */}
          <mesh position={[-0.02, 1.98, 0]} rotation={[0.24, 0, 0.12]} castShadow>
            <boxGeometry args={[0.32, 0.022, 0.22]} />
            <meshStandardMaterial
              map={rTex.solarPanelMap}
              metalness={0.68}
              roughness={0.18}
            />
          </mesh>
          {/* Battery control box */}
          <mesh position={[0.06, 1.52, 0]}>
            <boxGeometry args={[0.09, 0.16, 0.1]} />
            <meshStandardMaterial color="#495057" metalness={0.6} roughness={0.42} />
          </mesh>
          {/* Finned LED luminaire head */}
          <mesh position={[0.48, 1.78, 0]}>
            <boxGeometry args={[0.22, 0.048, 0.12]} />
            <meshStandardMaterial color="#2f353d" metalness={0.7} roughness={0.4} />
          </mesh>
          <mesh position={[0.48, 1.752, 0]}>
            <boxGeometry args={[0.18, 0.015, 0.09]} />
            <meshStandardMaterial
              color="#fff9e6"
              emissive="#ffd275"
              emissiveIntensity={0.15 + nightFactor * 3.8}
              toneMapped={false}
            />
          </mesh>
          {nightFactor > 0.15 && (
            <>
              <mesh position={[0.56, 0.024, 0]} rotation={[-Math.PI / 2, 0, 0]}>
                <planeGeometry args={[4.2, 4.2]} />
                <meshBasicMaterial
                  map={tex.softGlowMap}
                  color="#ffd285"
                  transparent
                  opacity={nightFactor * 0.68}
                  blending={THREE.AdditiveBlending}
                  depthWrite={false}
                />
              </mesh>
              <sprite position={[0.48, 1.72, 0]} scale={[1.25, 1.25, 1]}>
                <spriteMaterial
                  map={tex.softGlowMap}
                  color="#ffe099"
                  transparent
                  opacity={nightFactor * 0.85}
                  blending={THREE.AdditiveBlending}
                  depthWrite={false}
                />
              </sprite>
            </>
          )}
        </group>
      ))}
    </group>
  );
}

/**
 * Builds sculpted aerodynamic side-profile car chassis via ExtrudeGeometry!
 */
function buildCarBodyGeo(kind: "sedan" | "suv" | "hatch"): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  if (kind === "suv") {
    shape.moveTo(-0.66, 0.1);
    shape.lineTo(0.66, 0.1);
    shape.lineTo(0.68, 0.28);
    shape.lineTo(0.56, 0.34);
    shape.lineTo(0.28, 0.37);
    shape.lineTo(0.12, 0.58);
    shape.lineTo(-0.52, 0.58);
    shape.lineTo(-0.64, 0.38);
    shape.lineTo(-0.68, 0.14);
  } else if (kind === "hatch") {
    shape.moveTo(-0.52, 0.1);
    shape.lineTo(0.54, 0.1);
    shape.lineTo(0.56, 0.25);
    shape.lineTo(0.42, 0.32);
    shape.lineTo(0.2, 0.35);
    shape.lineTo(0.05, 0.53);
    shape.lineTo(-0.4, 0.53);
    shape.lineTo(-0.52, 0.33);
  } else {
    // Sleek sedan
    shape.moveTo(-0.66, 0.1);
    shape.lineTo(0.66, 0.1);
    shape.lineTo(0.69, 0.23);
    shape.lineTo(0.54, 0.3);
    shape.lineTo(0.28, 0.32);
    shape.lineTo(0.08, 0.52);
    shape.lineTo(-0.32, 0.52);
    shape.lineTo(-0.52, 0.34);
    shape.lineTo(-0.66, 0.28);
  }
  shape.closePath();

  const width = kind === "suv" ? 0.56 : 0.5;
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: width,
    bevelEnabled: true,
    bevelThickness: 0.035,
    bevelSize: 0.03,
    bevelSegments: 2,
  });
  // Rotate so vehicle faces +Z (matches lookAt forward axis cleanly!)
  geo.translate(0, 0, -width / 2);
  geo.rotateY(Math.PI / 2);
  return geo;
}

/**
 * Reusable static sculpted vehicle component (used BOTH for animated traffic
 * AND for the parked silver SUV inside Plot 9 Guest House driveway!).
 */
export function SculptedVehicleMesh({
  kind,
  color,
  nightFactor = 0,
  parked = false,
}: {
  kind: "sedan" | "suv" | "hatch" | "bus";
  color: string;
  nightFactor?: number;
  parked?: boolean;
}) {
  const tex = useMemo(() => getTextureLibrary(), []);
  const bodyGeo = useMemo(
    () => (kind === "bus" ? null : buildCarBodyGeo(kind)),
    [kind]
  );

  if (kind === "bus") {
    return (
      <group>
        {/* Main Executive Shuttle Bus Shell */}
        <mesh position={[0, 0.44, 0]} castShadow>
          <boxGeometry args={[0.78, 0.68, 2.38]} />
          <meshStandardMaterial color="#f4f6f8" metalness={0.35} roughness={0.28} />
        </mesh>
        {/* Kubera Green Corporate Livery Band */}
        <mesh position={[0, 0.32, 0]}>
          <boxGeometry args={[0.79, 0.22, 2.4]} />
          <meshStandardMaterial color="#16803d" roughness={0.36} />
        </mesh>
        <mesh position={[0, 0.445, 0]}>
          <boxGeometry args={[0.792, 0.04, 2.4]} />
          <meshStandardMaterial color="#f5b731" metalness={0.45} roughness={0.3} />
        </mesh>
        {/* Panoramic Tinted Glass Ribbon */}
        <mesh position={[0, 0.62, 0.02]}>
          <boxGeometry args={[0.795, 0.24, 2.18]} />
          <meshPhysicalMaterial color="#1e3c5c" metalness={0.5} roughness={0.08} clearcoat={1} />
        </mesh>
        {/* Roof AC Pod */}
        <mesh position={[0, 0.82, 0.1]} castShadow>
          <boxGeometry args={[0.48, 0.1, 0.82]} />
          <meshStandardMaterial color="#e5e9ee" roughness={0.45} />
        </mesh>
        {/* 4 Wheels with Alloy Hubs */}
        {[
          [-0.38, 0.13, 0.72],
          [0.38, 0.13, 0.72],
          [-0.38, 0.13, -0.72],
          [0.38, 0.13, -0.72],
        ].map(([wx, wy, wz], i) => (
          <group key={i} position={[wx, wy, wz]} rotation={[0, 0, Math.PI / 2]}>
            <mesh>
              <cylinderGeometry args={[0.13, 0.13, 0.09, 14]} />
              <meshStandardMaterial color="#181a1f" roughness={0.86} />
            </mesh>
            <mesh>
              <cylinderGeometry args={[0.075, 0.075, 0.098, 10]} />
              <meshStandardMaterial color="#cbd5e1" metalness={0.85} roughness={0.22} />
            </mesh>
          </group>
        ))}
        {/* Headlights & Taillights */}
        {[-0.26, 0.26].map((hx, i) => (
          <mesh key={`bh${i}`} position={[hx, 0.24, 1.2]}>
            <boxGeometry args={[0.14, 0.08, 0.03]} />
            <meshBasicMaterial color={nightFactor > 0.15 ? "#fff7cf" : "#e2e8f0"} toneMapped={false} />
          </mesh>
        ))}
        {[-0.26, 0.26].map((tx, i) => (
          <mesh key={`bt${i}`} position={[tx, 0.25, -1.2]}>
            <boxGeometry args={[0.14, 0.08, 0.03]} />
            <meshBasicMaterial color={nightFactor > 0.15 ? "#ff3b3b" : "#b91c1c"} toneMapped={false} />
          </mesh>
        ))}
        {!parked && nightFactor > 0.15 && (
          <mesh position={[0, 0.035, 2.95]} rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[1.9, 3.8]} />
            <meshBasicMaterial
              map={tex.softGlowMap}
              color="#fff1b8"
              transparent
              opacity={nightFactor * 0.72}
              blending={THREE.AdditiveBlending}
              depthWrite={false}
            />
          </mesh>
        )}
      </group>
    );
  }

  const zOff = kind === "hatch" ? 0.42 : 0.46;
  const wOff = kind === "suv" ? 0.305 : 0.275;
  const headZ = kind === "hatch" ? 0.56 : 0.71;
  const tailZ = kind === "hatch" ? -0.55 : -0.68;

  return (
    <group>
      {/* Clearcoat metallic sculpted body */}
      {bodyGeo && (
        <mesh geometry={bodyGeo} castShadow receiveShadow>
          <meshPhysicalMaterial
            color={color}
            metalness={0.58}
            roughness={0.24}
            clearcoat={0.85}
            clearcoatRoughness={0.14}
          />
        </mesh>
      )}
      {/* Glossy cabin glass band */}
      <mesh position={[0, kind === "suv" ? 0.46 : 0.42, kind === "hatch" ? -0.14 : -0.12]}>
        <boxGeometry args={[wOff * 2.02, kind === "suv" ? 0.17 : 0.145, kind === "hatch" ? 0.54 : 0.58]} />
        <meshPhysicalMaterial color="#1f3b59" metalness={0.65} roughness={0.08} clearcoat={1} />
      </mesh>
      {/* Side mirrors */}
      {[-wOff - 0.03, wOff + 0.03].map((mx, i) => (
        <mesh key={i} position={[mx, 0.36, 0.16]}>
          <boxGeometry args={[0.07, 0.045, 0.08]} />
          <meshStandardMaterial color={color} metalness={0.5} roughness={0.3} />
        </mesh>
      ))}
      {/* SUV Roof rails */}
      {kind === "suv" &&
        [-0.2, 0.2].map((rx, i) => (
          <mesh key={i} position={[rx, 0.625, -0.18]}>
            <boxGeometry args={[0.03, 0.03, 0.62]} />
            <meshStandardMaterial color="#adb5bd" metalness={0.85} roughness={0.25} />
          </mesh>
        ))}

      {/* 4 Rubber tires with metallic alloy rims */}
      {[
        [-wOff, 0.105, zOff * 0.85],
        [wOff, 0.105, zOff * 0.85],
        [-wOff, 0.105, -zOff * 0.9],
        [wOff, 0.105, -zOff * 0.9],
      ].map(([wx, wy, wz], i) => (
        <group key={i} position={[wx, wy, wz]} rotation={[0, 0, Math.PI / 2]}>
          <mesh>
            <cylinderGeometry args={[0.105, 0.105, 0.075, 14]} />
            <meshStandardMaterial color="#15171c" roughness={0.88} />
          </mesh>
          <mesh>
            <cylinderGeometry args={[0.062, 0.062, 0.084, 10]} />
            <meshStandardMaterial color="#d2dbe4" metalness={0.88} roughness={0.2} />
          </mesh>
        </group>
      ))}

      {/* LED headlights & taillight bar */}
      {[-0.18, 0.18].map((hx, i) => (
        <mesh key={`h${i}`} position={[hx, 0.23, headZ]}>
          <boxGeometry args={[0.11, 0.06, 0.025]} />
          <meshBasicMaterial color={!parked && nightFactor > 0.15 ? "#fff7cf" : "#e2e8f0"} toneMapped={false} />
        </mesh>
      ))}
      <mesh position={[0, 0.25, tailZ]}>
        <boxGeometry args={[wOff * 1.65, 0.045, 0.025]} />
        <meshBasicMaterial color={!parked && nightFactor > 0.15 ? "#ff3838" : "#991b1b"} toneMapped={false} />
      </mesh>

      {/* Evening headlight projection cones & subtle taillight ground glow */}
      {!parked && nightFactor > 0.15 && (
        <>
          <mesh position={[0, 0.035, headZ + 1.55]} rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[1.65, 3.3]} />
            <meshBasicMaterial
              map={tex.softGlowMap}
              color="#fff1b8"
              transparent
              opacity={nightFactor * 0.78}
              blending={THREE.AdditiveBlending}
              depthWrite={false}
            />
          </mesh>
          <mesh position={[0, 0.035, tailZ - 0.5]} rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[1.1, 1.25]} />
            <meshBasicMaterial
              map={tex.softGlowMap}
              color="#ff3838"
              transparent
              opacity={nightFactor * 0.55}
              blending={THREE.AdditiveBlending}
              depthWrite={false}
            />
          </mesh>
        </>
      )}
    </group>
  );
}

interface VehicleDef {
  id: string;
  path: Point2D[];
  offset: number;
  speed: number;
  color: string;
  kind: "sedan" | "suv" | "hatch" | "bus";
}

const VEHICLES: VehicleDef[] = [
  { id: "v1", path: TRAFFIC_LOOP_MAIN, offset: 0.02, speed: 0.034, color: "#1d5fd6", kind: "sedan" },
  { id: "v2", path: TRAFFIC_LOOP_MAIN, offset: 0.28, speed: 0.034, color: "#e8981e", kind: "hatch" },
  { id: "v3", path: TRAFFIC_LOOP_MAIN, offset: 0.54, speed: 0.034, color: "#c92a2a", kind: "suv" },
  { id: "v4", path: TRAFFIC_LOOP_MAIN, offset: 0.79, speed: 0.034, color: "#edf2f7", kind: "sedan" },
  { id: "v5", path: TRAFFIC_LOOP_NORTH, offset: 0.1, speed: 0.04, color: "#5b21b6", kind: "hatch" },
  { id: "v6", path: TRAFFIC_LOOP_NORTH, offset: 0.62, speed: 0.04, color: "#16803d", kind: "bus" },
  { id: "v7", path: TRAFFIC_LOOP_EAST, offset: 0.25, speed: 0.03, color: "#0284c7", kind: "suv" },
  { id: "v8", path: TRAFFIC_LOOP_WEST376, offset: 0.08, speed: 0.032, color: "#334155", kind: "sedan" },
  { id: "v9", path: TRAFFIC_LOOP_WEST376, offset: 0.58, speed: 0.032, color: "#d97706", kind: "hatch" },
];

function MovingSculptedVehicle({
  def,
  nightFactor,
}: {
  def: VehicleDef;
  nightFactor: number;
}) {
  const ref = useRef<THREE.Group>(null);
  const progress = useRef(def.offset);

  const curve = useMemo(
    () =>
      new THREE.CatmullRomCurve3(
        def.path.map(([x, z]) => new THREE.Vector3(x, 0.075, z)),
        true,
        "catmullrom",
        0.25
      ),
    [def.path]
  );

  const posTmp = useMemo(() => new THREE.Vector3(), []);
  const nextTmp = useMemo(() => new THREE.Vector3(), []);

  useFrame((_, delta) => {
    if (!ref.current) return;
    progress.current = (progress.current + delta * def.speed) % 1;
    curve.getPointAt(progress.current, posTmp);
    curve.getPointAt((progress.current + 0.012) % 1, nextTmp);
    ref.current.position.copy(posTmp);
    ref.current.lookAt(nextTmp.x, posTmp.y, nextTmp.z);
  });

  return (
    <group ref={ref}>
      <SculptedVehicleMesh kind={def.kind} color={def.color} nightFactor={nightFactor} />
    </group>
  );
}

export function RealisticTraffic({ nightFactor }: { nightFactor: number }) {
  return (
    <group>
      {VEHICLES.map((v) => (
        <MovingSculptedVehicle key={v.id} def={v} nightFactor={nightFactor} />
      ))}
    </group>
  );
}
