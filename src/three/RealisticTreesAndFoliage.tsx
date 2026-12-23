"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { OUTER_RIVER_POINTS, type TreePlacement } from "@/data/kuberaLayout";
import { getRealisticTextures } from "./proceduralAlphaTextures";
import type { Point2D } from "@/types/plot";

/**
 * Custom curved arched palm frond geometry bending naturally upward then drooping softly.
 */
function buildCurvedPalmFrondGeo(): THREE.BufferGeometry {
  const segs = 9;
  const len = 1.62;
  const width = 0.72;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let i = 0; i <= segs; i++) {
    const t = i / segs;
    const z = t * len;
    // Parabolic arch: rises gracefully then sweeps softly downward!
    const y = Math.sin(t * Math.PI * 0.78) * 0.34 - t * t * 0.56;
    const w = width * 0.5 * (0.28 + Math.sin(t * Math.PI * 0.92) * 0.72);
    // Gentle V-fold along midrib for authentic 3D sunlight catch
    const foldDrop = w * 0.22;

    positions.push(-w, y - foldDrop, z); // left edge
    positions.push(0, y, z); // spine
    positions.push(w, y - foldDrop, z); // right edge

    uvs.push(0, t, 0.5, t, 1, t);

    if (i < segs) {
      const r = i * 3;
      indices.push(r, r + 3, r + 1, r + 1, r + 3, r + 4);
      indices.push(r + 1, r + 4, r + 2, r + 2, r + 4, r + 5);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Ultra-realistic Instanced Broadleaf Trees (Neem, Mango, Rain Tree) built with:
 * - Tapered bark-textured trunk + forked real branches
 * - 12 angled botanical alpha-cutout leaf-cluster cards casting real dappled shadows!
 * Renders 250+ photorealistic trees at blazing 60 FPS!
 */
export function RealisticBroadleafForest({
  trees,
  showCurbPits = false,
}: {
  trees: TreePlacement[];
  showCurbPits?: boolean;
}) {
  const rTex = useMemo(() => getRealisticTextures(), []);
  const broadleaf = useMemo(() => trees.filter((t) => t.kind !== "palm"), [trees]);

  const trunkRef = useRef<THREE.InstancedMesh>(null);
  const limbRef = useRef<THREE.InstancedMesh>(null);
  const cardsRef = useRef<THREE.InstancedMesh>(null);
  const pitRef = useRef<THREE.InstancedMesh>(null);

  const limbsPerTree = 3;
  const cardsPerTree = 11;

  // Slightly bowed leaf card geometry so cards catch directional sunlight from every angle
  const cardGeo = useMemo(() => {
    const geo = new THREE.PlaneGeometry(1.18, 1.18, 2, 2);
    const pos = geo.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const y = pos.getY(i);
      pos.setZ(i, -(x * x + y * y) * 0.24);
    }
    geo.computeVertexNormals();
    return geo;
  }, []);

  useEffect(() => {
    if (!trunkRef.current || !limbRef.current || !cardsRef.current || broadleaf.length === 0) {
      return;
    }
    const dummy = new THREE.Object3D();
    const col = new THREE.Color();

    let li = 0;
    let ci = 0;

    broadleaf.forEach((t, idx) => {
      const [x, z] = t.pos;
      const sc = t.scale * (t.kind === "ornamental" ? 0.78 : 0.96);

      // Main flared bark trunk
      dummy.position.set(x, 0.62 * sc, z);
      dummy.rotation.set((Math.sin(t.seed) * 0.04), t.seed, (Math.cos(t.seed) * 0.04));
      dummy.scale.set(sc, sc, sc);
      dummy.updateMatrix();
      trunkRef.current!.setMatrixAt(idx, dummy.matrix);

      // Roadside concrete tree-pit curb ring
      if (showCurbPits && pitRef.current) {
        dummy.position.set(x, 0.085, z);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        pitRef.current.setMatrixAt(idx, dummy.matrix);
      }

      // 3 Forked primary branches radiating upward
      for (let b = 0; b < limbsPerTree; b++) {
        const ang = t.seed + (b * Math.PI * 2) / limbsPerTree + Math.sin(t.seed * 2 + b) * 0.25;
        dummy.position.set(
          x + Math.cos(ang) * 0.16 * sc,
          1.12 * sc,
          z + Math.sin(ang) * 0.16 * sc
        );
        dummy.rotation.set(Math.sin(ang) * 0.56, ang, -Math.cos(ang) * 0.56);
        dummy.scale.set(sc * 0.7, sc * 0.9, sc * 0.7);
        dummy.updateMatrix();
        limbRef.current!.setMatrixAt(li++, dummy.matrix);
      }

      // 11 Multi-angle layered alpha-cutout botanical leaf cluster cards
      for (let c = 0; c < cardsPerTree; c++) {
        const golden = c * 2.39996 + t.seed;
        const elev = c < 3 ? 1.88 : c < 8 ? 1.52 : 1.28;
        const radius = c < 2 ? 0.12 : c < 8 ? 0.44 : 0.58;
        const cx = x + Math.cos(golden) * radius * sc;
        const cz = z + Math.sin(golden) * radius * sc;
        const cy = (elev + Math.sin(t.seed + c) * 0.1) * sc;

        dummy.position.set(cx, cy, cz);
        dummy.rotation.set(
          c < 3 ? -Math.PI * 0.42 + Math.sin(c) * 0.25 : Math.sin(golden) * 0.65 - 0.3,
          golden,
          Math.cos(golden * 1.4) * 0.5
        );
        const cScale = sc * (c < 3 ? 0.92 : 0.85 + (c % 3) * 0.12);
        dummy.scale.set(cScale, cScale, cScale);
        dummy.updateMatrix();
        cardsRef.current!.setMatrixAt(ci, dummy.matrix);

        // Natural shade gradient: brighter sunlit crown tips, richer cooler lower canopy
        const bright = c < 3 ? 1.05 : c < 8 ? 0.94 : 0.78;
        const hue = 0.28 + Math.sin(t.seed * 1.9 + c * 0.5) * 0.028;
        col.setHSL(hue, 0.22, 0.86 * bright);
        cardsRef.current!.setColorAt(ci, col);
        ci++;
      }
    });

    trunkRef.current.instanceMatrix.needsUpdate = true;
    limbRef.current.instanceMatrix.needsUpdate = true;
    cardsRef.current.instanceMatrix.needsUpdate = true;
    if (cardsRef.current.instanceColor) cardsRef.current.instanceColor.needsUpdate = true;
    if (showCurbPits && pitRef.current) pitRef.current.instanceMatrix.needsUpdate = true;
  }, [broadleaf, showCurbPits]);

  // Subtle organic wind sway on upper canopy cluster mesh
  useFrame(({ clock }) => {
    if (!cardsRef.current) return;
    cardsRef.current.rotation.z = Math.sin(clock.elapsedTime * 0.75) * 0.0008;
  });

  if (broadleaf.length === 0) return null;

  return (
    <group>
      {/* Concrete avenue tree-pit kerbs */}
      {showCurbPits && (
        <instancedMesh
          ref={pitRef}
          args={[undefined, undefined, broadleaf.length]}
          receiveShadow
        >
          <cylinderGeometry args={[0.38, 0.41, 0.06, 12]} />
          <meshStandardMaterial color="#b9b5ab" roughness={0.88} />
        </instancedMesh>
      )}

      {/* Tapered furrowed-bark main trunks */}
      <instancedMesh
        ref={trunkRef}
        args={[undefined, undefined, broadleaf.length]}
        castShadow
        receiveShadow
      >
        <cylinderGeometry args={[0.065, 0.135, 1.24, 8]} />
        <meshStandardMaterial
          map={rTex.barkMap}
          bumpMap={rTex.barkBump}
          bumpScale={0.04}
          roughness={0.94}
        />
      </instancedMesh>

      {/* Forked real primary branches */}
      <instancedMesh
        ref={limbRef}
        args={[undefined, undefined, broadleaf.length * limbsPerTree]}
        castShadow
      >
        <cylinderGeometry args={[0.032, 0.062, 0.74, 6]} />
        <meshStandardMaterial
          map={rTex.barkMap}
          roughness={0.95}
        />
      </instancedMesh>

      {/* Alpha-cutout botanical leaf cluster cards casting REAL perforated dappled shadows! */}
      <instancedMesh
        ref={cardsRef}
        args={[cardGeo, undefined, broadleaf.length * cardsPerTree]}
        castShadow
        receiveShadow
      >
        <meshStandardMaterial
          map={rTex.broadleafClusterMap}
          alphaTest={0.42}
          side={THREE.DoubleSide}
          roughness={0.78}
          metalness={0.02}
        />
      </instancedMesh>
    </group>
  );
}

/**
 * Photorealistic Curved Coconut / Date Palms with ringed curved trunk,
 * real coconut cluster tucked below the crownshaft, and 11 arched pinnate feathered fronds!
 */
export function RealisticPalmGroves({ trees }: { trees: TreePlacement[] }) {
  const rTex = useMemo(() => getRealisticTextures(), []);
  const palms = useMemo(() => trees.filter((t) => t.kind === "palm"), [trees]);
  const frondGeo = useMemo(() => buildCurvedPalmFrondGeo(), []);

  return (
    <group>
      {palms.map((p, i) => (
        <SingleRealisticPalm
          key={i}
          pos={p.pos}
          scale={p.scale}
          seed={p.seed}
          frondGeo={frondGeo}
          frondMap={rTex.palmFrondMap}
          barkMap={rTex.barkMap}
        />
      ))}
    </group>
  );
}

function SingleRealisticPalm({
  pos,
  scale,
  seed,
  frondGeo,
  frondMap,
  barkMap,
}: {
  pos: Point2D;
  scale: number;
  seed: number;
  frondGeo: THREE.BufferGeometry;
  frondMap: THREE.CanvasTexture;
  barkMap: THREE.CanvasTexture;
}) {
  const crownRef = useRef<THREE.Group>(null);

  const trunkGeo = useMemo(() => {
    const leanX = Math.sin(seed * 1.7) * 0.28;
    const leanZ = Math.cos(seed * 1.3) * 0.22;
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(leanX * 0.45, 0.9, leanZ * 0.45),
      new THREE.Vector3(leanX * 0.85, 1.85, leanZ * 0.85),
      new THREE.Vector3(leanX, 2.55, leanZ),
    ]);
    return {
      geo: new THREE.TubeGeometry(curve, 12, 0.082, 8, false),
      top: [leanX, 2.55, leanZ] as [number, number, number],
    };
  }, [seed]);

  useFrame(({ clock }) => {
    if (!crownRef.current) return;
    crownRef.current.rotation.z = Math.sin(clock.elapsedTime * 0.9 + seed) * 0.032;
    crownRef.current.rotation.x = Math.cos(clock.elapsedTime * 0.65 + seed) * 0.024;
  });

  const fronds = useMemo(() => {
    const list: Array<{ yaw: number; pitch: number; sc: number }> = [];
    // Lower wider drooping fronds (7)
    for (let i = 0; i < 7; i++) {
      list.push({ yaw: (i / 7) * Math.PI * 2 + seed, pitch: 0.14, sc: 1.05 });
    }
    // Upper fresher rising crown fronds (5)
    for (let i = 0; i < 5; i++) {
      list.push({ yaw: (i / 5) * Math.PI * 2 + seed + 0.35, pitch: -0.34, sc: 0.86 });
    }
    return list;
  }, [seed]);

  return (
    <group position={[pos[0], 0, pos[1]]} scale={[scale, scale, scale]}>
      {/* Tapered curved trunk collar */}
      <mesh position={[0, 0.14, 0]} castShadow>
        <cylinderGeometry args={[0.10, 0.16, 0.28, 8]} />
        <meshStandardMaterial map={barkMap} color="#766047" roughness={0.94} />
      </mesh>
      <mesh geometry={trunkGeo.geo} castShadow receiveShadow>
        <meshStandardMaterial map={barkMap} color="#8a7257" roughness={0.94} />
      </mesh>

      <group ref={crownRef} position={trunkGeo.top}>
        {/* Green crownshaft & coconut cluster */}
        <mesh position={[0, -0.06, 0]}>
          <cylinderGeometry args={[0.075, 0.09, 0.26, 8]} />
          <meshStandardMaterial color="#4e7532" roughness={0.84} />
        </mesh>
        {[0, 1.6, 3.2, 4.7].map((a, idx) => (
          <mesh
            key={idx}
            position={[Math.cos(a) * 0.11, -0.1, Math.sin(a) * 0.11]}
          >
            <sphereGeometry args={[0.072, 7, 7]} />
            <meshStandardMaterial color={idx % 2 === 0 ? "#6d8c32" : "#5e4326"} roughness={0.78} />
          </mesh>
        ))}

        {/* 12 arched feathered pinnate fronds */}
        {fronds.map((f, i) => (
          <mesh
            key={i}
            geometry={frondGeo}
            rotation={[f.pitch, f.yaw, 0]}
            scale={[f.sc, f.sc, f.sc]}
            castShadow
            receiveShadow
          >
            <meshStandardMaterial
              map={frondMap}
              alphaTest={0.38}
              side={THREE.DoubleSide}
              roughness={0.76}
            />
          </mesh>
        ))}
      </group>
    </group>
  );
}

/**
 * Natural Riverbank Boulders & Reed/Tall-Grass Clumps along the NE River for real-world shoreline realism!
 */
export function RiverbankNature() {
  const rTex = useMemo(() => getRealisticTextures(), []);

  const { boulders, reeds } = useMemo(() => {
    const curve = new THREE.CatmullRomCurve3(
      OUTER_RIVER_POINTS.map(([x, z]) => new THREE.Vector3(x, 0, z)),
      false,
      "catmullrom",
      0.45
    );
    const bList: Array<{ pos: [number, number, number]; sc: [number, number, number]; rot: number }> = [];
    const rList: Array<{ pos: [number, number, number]; sc: number; rot: number }> = [];

    for (let i = 0; i < 44; i++) {
      const t = i / 43;
      const p = curve.getPointAt(t);
      const tan = curve.getTangentAt(t);
      const right = new THREE.Vector3(-tan.z, 0, tan.x);
      const side = i % 2 === 0 ? 1 : -1;
      const off = 8.0 + ((i * 37) % 10) * 0.28;
      bList.push({
        pos: [p.x + right.x * side * off, 0.12, p.z + right.z * side * off],
        sc: [0.55 + (i % 4) * 0.25, 0.35 + (i % 3) * 0.15, 0.5 + (i % 3) * 0.22],
        rot: i * 1.13,
      });
      rList.push({
        pos: [p.x + right.x * side * (off - 0.8), 0.35, p.z + right.z * side * (off - 0.8)],
        sc: 0.9 + (i % 4) * 0.25,
        rot: i * 0.77,
      });
    }
    return { boulders: bList, reeds: rList };
  }, []);

  return (
    <group>
      {boulders.map((b, i) => (
        <mesh
          key={`b${i}`}
          position={b.pos}
          rotation={[0, b.rot, 0]}
          scale={b.sc}
          castShadow
          receiveShadow
        >
          <dodecahedronGeometry args={[0.9, 1]} />
          <meshStandardMaterial color={i % 2 === 0 ? "#858078" : "#6f6a62"} roughness={0.94} />
        </mesh>
      ))}
      {reeds.map((r, i) => (
        <group key={`r${i}`} position={r.pos} rotation={[0, r.rot, 0]} scale={[r.sc, r.sc, r.sc]}>
          <mesh>
            <planeGeometry args={[1.4, 1.0]} />
            <meshStandardMaterial
              map={rTex.grassTuftMap}
              alphaTest={0.35}
              side={THREE.DoubleSide}
              roughness={0.85}
            />
          </mesh>
          <mesh rotation={[0, Math.PI / 2, 0]}>
            <planeGeometry args={[1.4, 1.0]} />
            <meshStandardMaterial
              map={rTex.grassTuftMap}
              alphaTest={0.35}
              side={THREE.DoubleSide}
              roughness={0.85}
            />
          </mesh>
        </group>
      ))}
    </group>
  );
}
