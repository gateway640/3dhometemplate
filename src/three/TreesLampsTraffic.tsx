"use client";

import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import {
  COUNTRYSIDE_TREES,
  ROADSIDE_TREES,
  STREET_LAMPS,
  TRAFFIC_LOOP_EAST,
  TRAFFIC_LOOP_MAIN,
  TRAFFIC_LOOP_NORTH,
  TRAFFIC_LOOP_WEST376,
  type TreePlacement,
} from "@/data/kuberaLayout";
import { getTextureLibrary } from "./textures";
import type { GroundStyle, Point2D } from "@/types/plot";

/**
 * Multi-layered realistic broadleaf Neem/Mango tree (zero stray pink blossom orbs!)
 * using instanced foliage clusters + tapered branching trunks.
 */
function TreeForest({
  trees,
  windRef,
}: {
  trees: TreePlacement[];
  windRef: React.MutableRefObject<number>;
}) {
  const trunksRef = useRef<THREE.InstancedMesh>(null);
  const crownARef = useRef<THREE.InstancedMesh>(null);
  const crownBRef = useRef<THREE.InstancedMesh>(null);
  const crownCRef = useRef<THREE.InstancedMesh>(null);

  const broadleaf = useMemo(() => trees.filter((t) => t.kind !== "palm"), [trees]);
  const palms = useMemo(() => trees.filter((t) => t.kind === "palm"), [trees]);

  const populateBroadleaf = useMemo(() => {
    const dummy = new THREE.Object3D();
    const colorA = new THREE.Color();
    const colorB = new THREE.Color();
    const colorC = new THREE.Color();

    return () => {
      if (!trunksRef.current || !crownARef.current || !crownBRef.current || !crownCRef.current) {
        return;
      }
      broadleaf.forEach((t, i) => {
        const [x, z] = t.pos;
        const sc = t.scale * 0.92;
        const isOrn = t.kind === "ornamental";

        dummy.position.set(x, 0.54 * sc, z);
        dummy.rotation.set(0, t.seed, 0);
        dummy.scale.set(sc, sc, sc);
        dummy.updateMatrix();
        trunksRef.current!.setMatrixAt(i, dummy.matrix);

        dummy.position.set(x, 1.2 * sc, z);
        dummy.scale.set(sc * (isOrn ? 0.86 : 1.1), sc * 0.72, sc * (isOrn ? 0.86 : 1.0));
        dummy.updateMatrix();
        crownARef.current!.setMatrixAt(i, dummy.matrix);

        dummy.position.set(
          x + Math.cos(t.seed) * 0.28 * sc,
          1.5 * sc,
          z + Math.sin(t.seed) * 0.22 * sc
        );
        dummy.scale.set(sc * 0.72, sc * 0.58, sc * 0.7);
        dummy.updateMatrix();
        crownBRef.current!.setMatrixAt(i, dummy.matrix);

        dummy.position.set(
          x - Math.sin(t.seed) * 0.28 * sc,
          1.3 * sc,
          z + Math.cos(t.seed) * 0.24 * sc
        );
        dummy.scale.set(sc * 0.62, sc * 0.52, sc * 0.6);
        dummy.updateMatrix();
        crownCRef.current!.setMatrixAt(i, dummy.matrix);

        const hueShift = Math.sin(t.seed * 3.1) * 0.025;
        // All-natural lush Andhra foliage greens (no distracting pink sphere!)
        colorA.setHSL(0.29 + hueShift, 0.44, isOrn ? 0.28 : 0.29);
        colorB.setHSL(0.265 + hueShift, 0.48, isOrn ? 0.37 : 0.39);
        colorC.setHSL(0.305 + hueShift, 0.42, isOrn ? 0.34 : 0.33);

        crownARef.current!.setColorAt(i, colorA);
        crownBRef.current!.setColorAt(i, colorB);
        crownCRef.current!.setColorAt(i, colorC);
      });

      trunksRef.current.instanceMatrix.needsUpdate = true;
      crownARef.current.instanceMatrix.needsUpdate = true;
      crownBRef.current.instanceMatrix.needsUpdate = true;
      crownCRef.current.instanceMatrix.needsUpdate = true;
      if (crownARef.current.instanceColor) crownARef.current.instanceColor.needsUpdate = true;
      if (crownBRef.current.instanceColor) crownBRef.current.instanceColor.needsUpdate = true;
      if (crownCRef.current.instanceColor) crownCRef.current.instanceColor.needsUpdate = true;
    };
  }, [broadleaf]);

  const bindDone = useRef(false);
  useFrame(() => {
    if (!bindDone.current && trunksRef.current) {
      populateBroadleaf();
      bindDone.current = true;
    }
    const sway = Math.sin(windRef.current * 1.1) * 0.014;
    if (crownBRef.current) crownBRef.current.rotation.z = sway * 0.1;
  });

  return (
    <group>
      {broadleaf.length > 0 && (
        <>
          <instancedMesh
            ref={trunksRef}
            args={[undefined, undefined, broadleaf.length]}
            castShadow
            receiveShadow
          >
            <cylinderGeometry args={[0.07, 0.115, 1.08, 7]} />
            <meshStandardMaterial color="#684a31" roughness={0.92} />
          </instancedMesh>
          <instancedMesh
            ref={crownARef}
            args={[undefined, undefined, broadleaf.length]}
            castShadow
            receiveShadow
          >
            <dodecahedronGeometry args={[0.56, 1]} />
            <meshStandardMaterial roughness={0.86} />
          </instancedMesh>
          <instancedMesh
            ref={crownBRef}
            args={[undefined, undefined, broadleaf.length]}
            castShadow
          >
            <dodecahedronGeometry args={[0.5, 1]} />
            <meshStandardMaterial roughness={0.84} />
          </instancedMesh>
          <instancedMesh
            ref={crownCRef}
            args={[undefined, undefined, broadleaf.length]}
            castShadow
          >
            <dodecahedronGeometry args={[0.46, 1]} />
            <meshStandardMaterial roughness={0.85} />
          </instancedMesh>
        </>
      )}

      {palms.map((p, i) => (
        <PalmTree key={i} pos={p.pos} scale={p.scale} seed={p.seed} />
      ))}
    </group>
  );
}

/**
 * Arched curved-frond tropical coconut palm (replaces flat ruler planks!).
 */
function PalmTree({ pos, scale, seed }: { pos: Point2D; scale: number; seed: number }) {
  const crownRef = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    if (!crownRef.current) return;
    crownRef.current.rotation.z = Math.sin(clock.elapsedTime * 1.1 + seed) * 0.035;
  });

  const frondAngles = [0, 0.78, 1.57, 2.35, 3.14, 3.92, 4.71, 5.49];
  return (
    <group position={[pos[0], 0, pos[1]]} scale={[scale, scale, scale]}>
      <mesh position={[0.04, 1.0, 0]} rotation={[0.03, seed, 0.05]} castShadow>
        <cylinderGeometry args={[0.052, 0.11, 2.0, 7]} />
        <meshStandardMaterial color="#7d6449" roughness={0.92} />
      </mesh>
      <group ref={crownRef} position={[0.1, 1.98, 0]}>
        {frondAngles.map((ang, i) => (
          <group key={i} rotation={[0, ang, 0]}>
            {/* Inner rising segment */}
            <mesh position={[0, 0.09, 0.28]} rotation={[-0.28, 0, 0]} castShadow>
              <coneGeometry args={[0.14, 0.62, 4]} />
              <meshStandardMaterial color={i % 2 === 0 ? "#3c7c37" : "#4b8e3f"} roughness={0.84} />
            </mesh>
            {/* Outer drooping tip segment */}
            <mesh position={[0, -0.08, 0.72]} rotation={[2.08, 0, 0]} castShadow>
              <coneGeometry args={[0.13, 0.62, 4]} />
              <meshStandardMaterial color={i % 2 === 0 ? "#2f6b2c" : "#3f8035"} roughness={0.85} />
            </mesh>
          </group>
        ))}
      </group>
    </group>
  );
}

/**
 * Modern solar-ready LED streetlamps positioned cleanly between trees (zero canopy clipping!).
 */
function StreetLamps({ nightFactor }: { nightFactor: number }) {
  const tex = useMemo(() => getTextureLibrary(), []);

  return (
    <group>
      {STREET_LAMPS.map((lamp, idx) => (
        <group
          key={idx}
          position={[lamp.pos[0], 0.07, lamp.pos[1]]}
          rotation={[0, lamp.rotY, 0]}
        >
          <mesh position={[0, 0.85, 0]} castShadow>
            <cylinderGeometry args={[0.028, 0.05, 1.7, 8]} />
            <meshStandardMaterial color="#9aa1ab" metalness={0.78} roughness={0.35} />
          </mesh>
          <mesh position={[0.24, 1.66, 0]} rotation={[0, 0, -0.18]} castShadow>
            <boxGeometry args={[0.48, 0.038, 0.038]} />
            <meshStandardMaterial color="#808894" metalness={0.78} roughness={0.36} />
          </mesh>
          <mesh position={[0, 1.75, 0]} rotation={[0.22, 0, 0]}>
            <boxGeometry args={[0.26, 0.022, 0.18]} />
            <meshStandardMaterial color="#1d3557" metalness={0.65} roughness={0.22} />
          </mesh>
          <mesh position={[0.44, 1.6, 0]}>
            <boxGeometry args={[0.18, 0.045, 0.1]} />
            <meshStandardMaterial
              color="#fff8e1"
              emissive="#ffd275"
              emissiveIntensity={0.12 + nightFactor * 3.8}
              toneMapped={false}
            />
          </mesh>
          {nightFactor > 0.15 && (
            <>
              <mesh position={[0.52, 0.022, 0]} rotation={[-Math.PI / 2, 0, 0]}>
                <planeGeometry args={[3.8, 3.8]} />
                <meshBasicMaterial
                  map={tex.softGlowMap}
                  color="#ffd285"
                  transparent
                  opacity={nightFactor * 0.65}
                  blending={THREE.AdditiveBlending}
                  depthWrite={false}
                />
              </mesh>
              <sprite position={[0.44, 1.56, 0]} scale={[1.15, 1.15, 1]}>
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

interface VehicleDef {
  id: string;
  path: Point2D[];
  offset: number;
  speed: number;
  color: string;
  kind: "sedan" | "suv" | "hatch" | "bus";
}

const VEHICLES: VehicleDef[] = [
  { id: "v1", path: TRAFFIC_LOOP_MAIN, offset: 0.02, speed: 0.036, color: "#2d6cdf", kind: "sedan" },
  { id: "v2", path: TRAFFIC_LOOP_MAIN, offset: 0.28, speed: 0.036, color: "#f59e0b", kind: "hatch" },
  { id: "v3", path: TRAFFIC_LOOP_MAIN, offset: 0.54, speed: 0.036, color: "#dc2626", kind: "suv" },
  { id: "v4", path: TRAFFIC_LOOP_MAIN, offset: 0.79, speed: 0.036, color: "#f3f4f6", kind: "sedan" },
  { id: "v5", path: TRAFFIC_LOOP_NORTH, offset: 0.1, speed: 0.042, color: "#6d28d9", kind: "hatch" },
  { id: "v6", path: TRAFFIC_LOOP_NORTH, offset: 0.62, speed: 0.042, color: "#15803d", kind: "bus" },
  { id: "v7", path: TRAFFIC_LOOP_EAST, offset: 0.25, speed: 0.032, color: "#0ea5e9", kind: "suv" },
  { id: "v8", path: TRAFFIC_LOOP_WEST376, offset: 0.08, speed: 0.034, color: "#475569", kind: "sedan" },
  { id: "v9", path: TRAFFIC_LOOP_WEST376, offset: 0.58, speed: 0.034, color: "#eab308", kind: "hatch" },
];

function MovingVehicle({
  def,
  nightFactor,
}: {
  def: VehicleDef;
  nightFactor: number;
}) {
  const ref = useRef<THREE.Group>(null);
  const progress = useRef(def.offset);
  const tex = useMemo(() => getTextureLibrary(), []);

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

  const isBus = def.kind === "bus";
  const isSuv = def.kind === "suv";
  const bodyLen = isBus ? 2.25 : isSuv ? 1.25 : def.kind === "sedan" ? 1.22 : 1.0;
  const bodyW = isBus ? 0.72 : isSuv ? 0.58 : 0.52;
  const lowerH = isBus ? 0.42 : 0.2;
  const upperH = isBus ? 0.34 : isSuv ? 0.24 : 0.19;

  return (
    <group ref={ref}>
      <mesh position={[0, lowerH * 0.5 + 0.09, 0]} castShadow>
        <boxGeometry args={[bodyW, lowerH, bodyLen]} />
        <meshStandardMaterial color={def.color} metalness={0.55} roughness={0.28} />
      </mesh>
      <mesh
        position={[0, lowerH + upperH * 0.5 + 0.085, isBus ? 0 : -0.06]}
        castShadow
      >
        <boxGeometry args={[bodyW * (isBus ? 0.96 : 0.88), upperH, isBus ? bodyLen * 0.95 : bodyLen * 0.58]} />
        <meshStandardMaterial
          color={isBus ? "#f4f6f8" : def.color}
          metalness={0.4}
          roughness={0.26}
        />
      </mesh>
      {/* Prominent sky-tinted reflective side & front/rear windows */}
      <mesh position={[0, lowerH + upperH * 0.5 + 0.085, isBus ? 0 : -0.06]}>
        <boxGeometry args={[bodyW * (isBus ? 0.985 : 0.91), upperH * 0.68, isBus ? bodyLen * 0.90 : bodyLen * 0.60]} />
        <meshStandardMaterial color="#3b6e9e" metalness={0.78} roughness={0.12} />
      </mesh>

      {/* Four wheels */}
      {[
        [-bodyW * 0.48, 0.1, bodyLen * 0.3],
        [bodyW * 0.48, 0.1, bodyLen * 0.3],
        [-bodyW * 0.48, 0.1, -bodyLen * 0.3],
        [bodyW * 0.48, 0.1, -bodyLen * 0.3],
      ].map(([wx, wy, wz], i) => (
        <mesh key={i} position={[wx, wy, wz]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.1, 0.1, 0.08, 10]} />
          <meshStandardMaterial color="#16181d" roughness={0.88} />
        </mesh>
      ))}

      {/* Crisp bright headlights + taillights */}
      {[-bodyW * 0.32, bodyW * 0.32].map((hx, i) => (
        <mesh key={`h${i}`} position={[hx, 0.2, bodyLen * 0.51]}>
          <boxGeometry args={[0.12, 0.08, 0.04]} />
          <meshBasicMaterial color={nightFactor > 0.18 ? "#fff8cf" : "#e2e8f0"} toneMapped={false} />
        </mesh>
      ))}
      {[-bodyW * 0.32, bodyW * 0.32].map((tx, i) => (
        <mesh key={`t${i}`} position={[tx, 0.21, -bodyLen * 0.51]}>
          <boxGeometry args={[0.12, 0.07, 0.04]} />
          <meshBasicMaterial color={nightFactor > 0.18 ? "#ff3b3b" : "#b91c1c"} toneMapped={false} />
        </mesh>
      ))}

      {/* Prominent dual headlight beam cones lighting dark asphalt in Golden / Evening */}
      {nightFactor > 0.15 && (
        <>
          <mesh position={[0, 0.035, bodyLen * 0.5 + 1.65]} rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[1.65, 3.6]} />
            <meshBasicMaterial
              map={tex.softGlowMap}
              color="#fff1b8"
              transparent
              opacity={nightFactor * 0.78}
              blending={THREE.AdditiveBlending}
              depthWrite={false}
            />
          </mesh>
          <mesh position={[0, 0.035, -bodyLen * 0.5 - 0.55]} rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[1.05, 1.3]} />
            <meshBasicMaterial
              map={tex.softGlowMap}
              color="#ff4040"
              transparent
              opacity={nightFactor * 0.58}
              blending={THREE.AdditiveBlending}
              depthWrite={false}
            />
          </mesh>
        </>
      )}
    </group>
  );
}

export function EnvironmentProps({
  showTreesAndPoles,
  showTraffic,
  groundStyle,
  nightFactor,
}: {
  showTreesAndPoles: boolean;
  showTraffic: boolean;
  groundStyle: GroundStyle;
  nightFactor: number;
}) {
  const windRef = useRef(0);
  useFrame((_, delta) => {
    windRef.current += delta;
  });

  return (
    <group>
      {groundStyle === "countryside" && (
        <TreeForest trees={COUNTRYSIDE_TREES} windRef={windRef} />
      )}

      {showTreesAndPoles && (
        <>
          <TreeForest trees={ROADSIDE_TREES} windRef={windRef} />
          <StreetLamps nightFactor={nightFactor} />
        </>
      )}

      {showTraffic &&
        VEHICLES.map((v) => (
          <MovingVehicle key={v.id} def={v} nightFactor={nightFactor} />
        ))}
    </group>
  );
}
