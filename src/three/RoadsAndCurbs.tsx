"use client";

import { useMemo } from "react";
import * as THREE from "three";
import {
  BLOCK_CURB_PADS,
  ENTRANCE_ROAD_POINTS,
  INTERNAL_ROADS,
  NAMED_PARCELS,
  SITE_PERIMETER,
  WEST_HIGHWAY_POINTS,
} from "@/data/kuberaLayout";
import { buildRibbonGeometry } from "./SkyAndTerrain";
import { getTextureLibrary } from "./textures";
import type { GroundStyle, PlotStyle } from "@/types/plot";

function makeParcelLabelTexture(label: string) {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 128;
  const ctx = c.getContext("2d")!;
  ctx.clearRect(0, 0, 512, 128);
  ctx.fillStyle = "rgba(42, 48, 56, 0.72)";
  ctx.font = "800 40px 'Inter', system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(label, 256, 64);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

/**
 * Concrete Highway Bridge crossing the NE River cleanly with piers, parapets & expansion joints!
 */
function WestHighwayRiverBridge() {
  const tex = useMemo(() => getTextureLibrary(), []);
  // Exact crossing of WEST_HIGHWAY_POINTS ([-36,-152]->[-52,-52]) and OUTER_RIVER_POINTS ([-95,-89]->[-34,-56]):
  // Center ≈ [-49.97, -64.7], highway tangent (-16, +100) => local +Z rotates by atan2(-16, 100)
  const yaw = Math.atan2(-16, 100);
  const span = 23.4;
  const deckW = 5.4;

  return (
    <group position={[-49.97, 0.0, -64.7]} rotation={[0, yaw, 0]}>
      {/* Approach ramps gently rising from highway to bridge deck */}
      {[-1, 1].map((side) => (
        <mesh
          key={`ramp${side}`}
          position={[0, 0.36, side * (span * 0.5 + 3.2)]}
          rotation={[side * 0.11, 0, 0]}
          receiveShadow
          castShadow
        >
          <boxGeometry args={[deckW - 0.5, 0.28, 6.8]} />
          <meshStandardMaterial map={tex.asphaltMap} color="#585e66" roughness={0.86} />
        </mesh>
      ))}
      {/* Main concrete bridge box girder */}
      <mesh position={[0, 0.58, 0]} castShadow receiveShadow>
        <boxGeometry args={[deckW, 0.42, span]} />
        <meshStandardMaterial map={tex.concreteMap} color="#cbc7be" roughness={0.85} />
      </mesh>
      {/* Asphalt road deck */}
      <mesh position={[0, 0.81, 0]} receiveShadow>
        <boxGeometry args={[4.6, 0.06, span + 0.4]} />
        <meshStandardMaterial map={tex.asphaltMap} color="#555b63" roughness={0.86} />
      </mesh>
      {/* Dashed white center line */}
      {[-8, -4, 0, 4, 8].map((zOff, i) => (
        <mesh key={i} position={[0, 0.845, zOff]}>
          <boxGeometry args={[0.12, 0.01, 1.8]} />
          <meshStandardMaterial color="#f1f5f9" roughness={0.65} />
        </mesh>
      ))}
      {/* Twin white concrete parapet crash walls & top steel handrail */}
      {[-deckW * 0.5 + 0.18, deckW * 0.5 - 0.18].map((xOff, i) => (
        <group key={i} position={[xOff, 0.8, 0]}>
          <mesh position={[0, 0.34, 0]} castShadow receiveShadow>
            <boxGeometry args={[0.26, 0.68, span]} />
            <meshStandardMaterial color="#e6e4de" roughness={0.8} />
          </mesh>
          <mesh position={[0, 0.78, 0]}>
            <boxGeometry args={[0.08, 0.08, span]} />
            <meshStandardMaterial color="#64748b" metalness={0.75} roughness={0.35} />
          </mesh>
        </group>
      ))}
      {/* Concrete piers standing firmly inside the NE River */}
      {[-6.2, 0, 6.2].map((pz, i) => (
        <group key={i} position={[0, 0.1, pz]}>
          {[-1.6, 1.6].map((px, k) => (
            <mesh key={k} position={[px, 0.1, 0]} castShadow>
              <cylinderGeometry args={[0.42, 0.48, 1.0, 12]} />
              <meshStandardMaterial color="#a8a49c" roughness={0.9} />
            </mesh>
          ))}
        </group>
      ))}
    </group>
  );
}

/**
 * Precast concrete paneled estate compound wall wrapping the entire site boundary
 * (open cleanly at the Entrance Arch driveway!).
 */
function EstateCompoundWall({
  segments,
}: {
  segments: Array<{ mid: [number, number]; len: number; rotY: number; end: [number, number] }>;
}) {
  const tex = useMemo(() => getTextureLibrary(), []);

  return (
    <group>
      {segments.map((seg, i) => (
        <group key={i}>
          <group position={[seg.mid[0], 0, seg.mid[1]]} rotation={[0, seg.rotY, 0]}>
            {/* Precast wall panel */}
            <mesh position={[0, 0.25, 0]} castShadow receiveShadow>
              <boxGeometry args={[seg.len, 0.5, 0.16]} />
              <meshStandardMaterial map={tex.concreteMap} color="#d6d1c6" roughness={0.88} />
            </mesh>
            {/* Coping top stone */}
            <mesh position={[0, 0.52, 0]} receiveShadow>
              <boxGeometry args={[seg.len + 0.04, 0.05, 0.22]} />
              <meshStandardMaterial color="#b9b3a6" roughness={0.82} />
            </mesh>
          </group>
          {/* Corner RCC pillar */}
          <mesh position={[seg.end[0], 0.3, seg.end[1]]} castShadow>
            <boxGeometry args={[0.28, 0.6, 0.28]} />
            <meshStandardMaterial color="#c4beb2" roughness={0.85} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

/**
 * Renders crisp textured asphalt roads, dashed center lane markings, crosswalks,
 * smooth Catmull-Rom Entrance Road & West Highway + concrete River Bridge,
 * raised cluster curbs, Named Parcel reserve pads, and precast estate compound wall!
 */
export function RoadsAndCurbs({
  groundStyle,
  plotStyle,
  nightFactor,
}: {
  groundStyle: GroundStyle;
  plotStyle: PlotStyle;
  nightFactor: number;
}) {
  const tex = useMemo(() => getTextureLibrary(), []);
  const parcelLabelTex = useMemo(() => makeParcelLabelTexture("NAMED PARCEL"), []);
  const isRealLand = plotStyle === "real_land";

  const entranceRoadGeo = useMemo(
    () => buildRibbonGeometry(ENTRANCE_ROAD_POINTS, 3.35, 56, 0.045),
    []
  );
  const entranceCurbGeo = useMemo(
    () => buildRibbonGeometry(ENTRANCE_ROAD_POINTS, 3.9, 56, 0.025),
    []
  );
  const westHighwayGeo = useMemo(
    () => buildRibbonGeometry(WEST_HIGHWAY_POINTS, 4.6, 84, 0.04),
    []
  );

  // Dashed lane markings for internal roads
  const dashSegments = useMemo(() => {
    const dashes: Array<{ x: number; z: number; w: number; d: number }> = [];
    const dashLen = 1.05;
    const gapLen = 1.1;
    const step = dashLen + gapLen;

    for (const r of INTERNAL_ROADS) {
      const cx = (r.x1 + r.x2) * 0.5;
      const cz = (r.z1 + r.z2) * 0.5;
      if (r.axis === "z") {
        for (let z = r.z1 + 1.0; z < r.z2 - 1.0; z += step) {
          const inCross =
            (z > 1.3 && z < 4.9 && cx > -4.5) ||
            (z > 19.1 && z < 22.7 && cx > -4.5) ||
            (z > -16.6 && z < -13.2 && cx < -7.5) ||
            (z > -0.3 && z < 3.1 && cx < -7.5);
          if (inCross) continue;
          dashes.push({ x: cx, z, w: 0.11, d: dashLen });
        }
      } else if (r.axis === "x") {
        for (let x = r.x1 + 1.2; x < r.x2 - 1.2; x += step) {
          const inCross =
            (x > -4.3 && x < -0.7) ||
            (x > 8.7 && x < 12.3) ||
            (x > -12.9 && x < -7.9) ||
            (x > -25.3 && x < -21.9);
          if (inCross) continue;
          dashes.push({ x, z: cz, w: dashLen, d: 0.11 });
        }
      }
    }
    return dashes;
  }, []);

  // Named Parcel extruded slabs + dark architectural outline loops
  const namedParcelMeshes = useMemo(() => {
    return NAMED_PARCELS.map((poly) => {
      const shape = new THREE.Shape();
      poly.forEach(([x, z], i) => {
        if (i === 0) shape.moveTo(x, -z);
        else shape.lineTo(x, -z);
      });
      shape.closePath();
      const geo = new THREE.ExtrudeGeometry(shape, {
        depth: 0.18,
        bevelEnabled: true,
        bevelThickness: 0.025,
        bevelSize: 0.025,
        bevelSegments: 2,
      });
      geo.rotateX(-Math.PI / 2);

      const linePts = [...poly, poly[0]].map(
        ([x, z]) => new THREE.Vector3(x, 0.215, z)
      );
      const lineGeo = new THREE.BufferGeometry().setFromPoints(linePts);
      return { geo, lineGeo };
    });
  }, []);

  // Ordered open site perimeter points (leaves clean gate opening at Entrance Archway!)
  const { perimeterTubeGeo, wallSegments } = useMemo(() => {
    const eastIdx = SITE_PERIMETER.findIndex(([x, z]) => x === -0.9 && z === 26.4);
    const ordered: Array<[number, number]> =
      eastIdx >= 0
        ? [
            ...SITE_PERIMETER.slice(eastIdx + 1),
            ...SITE_PERIMETER.slice(0, eastIdx + 1),
          ]
        : SITE_PERIMETER;
    const filtered = ordered.filter(([x, z]) => !(x === -4.2 && z === 24.8));
    const pts2d: Array<[number, number]> = [
      [-4.45, 26.2],
      ...filtered.slice(0, -1),
      [-0.55, 26.2],
    ];
    const pts3d = pts2d.map(([x, z]) => new THREE.Vector3(x, isRealLand ? 0.57 : 0.09, z));
    const curve = new THREE.CatmullRomCurve3(pts3d, false, "catmullrom", 0.04);
    const tube = new THREE.TubeGeometry(curve, 180, isRealLand ? 0.045 : 0.13, 6, false);

    const segs: Array<{ mid: [number, number]; len: number; rotY: number; end: [number, number] }> = [];
    for (let i = 0; i < pts2d.length - 1; i++) {
      const a = pts2d[i];
      const b = pts2d[i + 1];
      const dx = b[0] - a[0];
      const dz = b[1] - a[1];
      segs.push({
        mid: [(a[0] + b[0]) * 0.5, (a[1] + b[1]) * 0.5],
        len: Math.hypot(dx, dz),
        rotY: -Math.atan2(dz, dx),
        end: b,
      });
    }
    return { perimeterTubeGeo: tube, wallSegments: segs };
  }, [isRealLand]);

  // Entrance road center dashed line
  const entranceDashes = useMemo(() => {
    const curve = new THREE.CatmullRomCurve3(
      ENTRANCE_ROAD_POINTS.map(([x, z]) => new THREE.Vector3(x, 0.065, z)),
      false,
      "catmullrom",
      0.45
    );
    const out: Array<{ pos: [number, number, number]; rotY: number }> = [];
    for (let t = 0.06; t < 0.96; t += 0.08) {
      const p = curve.getPointAt(t);
      if (p.z > 30.0 && p.z < 37.0) continue;
      const tan = curve.getTangentAt(t);
      out.push({ pos: [p.x, 0.065, p.z], rotY: Math.atan2(tan.x, tan.z) });
    }
    return out;
  }, []);

  return (
    <group>
      {/* Internal Asphalt Roads */}
      {INTERNAL_ROADS.map((r, i) => {
        const w = r.x2 - r.x1;
        const d = r.z2 - r.z1;
        return (
          <mesh
            key={i}
            position={[(r.x1 + r.x2) * 0.5, 0.045, (r.z1 + r.z2) * 0.5]}
            receiveShadow
          >
            <boxGeometry args={[w, 0.05, d]} />
            <meshStandardMaterial
              map={tex.asphaltMap}
              bumpMap={tex.asphaltBump}
              bumpScale={0.028}
              color={groundStyle === "countryside" ? "#60666e" : "#7c828a"}
              roughness={0.86}
              metalness={0.04}
            />
          </mesh>
        );
      })}

      {/* Concrete end-cap kerb on west dead-end stub road */}
      <mesh position={[-40.9, 0.065, 1.4]} receiveShadow>
        <boxGeometry args={[0.28, 0.09, 3.05]} />
        <meshStandardMaterial map={tex.concreteMap} color="#dedad0" roughness={0.82} />
      </mesh>

      {/* Crisp White Dashed Center Markings */}
      {dashSegments.map((s, i) => (
        <mesh key={i} position={[s.x, 0.075, s.z]} receiveShadow>
          <boxGeometry args={[s.w, 0.008, s.d]} />
          <meshStandardMaterial color="#f1f5f9" roughness={0.65} />
        </mesh>
      ))}

      {/* Entrance crosswalk zebra stripes */}
      {[-0.95, -0.48, 0, 0.48, 0.95].map((dx, i) => (
        <mesh key={i} position={[-2.5 + dx, 0.076, 24.4]} receiveShadow>
          <boxGeometry args={[0.24, 0.008, 1.05]} />
          <meshStandardMaterial color="#f8fafc" roughness={0.65} />
        </mesh>
      ))}

      {/* Raised Concrete Curb Pads underneath Plot Clusters */}
      {BLOCK_CURB_PADS.map((pad, i) => (
        <mesh
          key={i}
          position={[(pad.x1 + pad.x2) * 0.5, 0.055, (pad.z1 + pad.z2) * 0.5]}
          receiveShadow
          castShadow
        >
          <boxGeometry args={[pad.x2 - pad.x1, 0.11, pad.z2 - pad.z1]} />
          <meshStandardMaterial
            map={tex.concreteMap}
            bumpMap={tex.concreteBump}
            bumpScale={0.02}
            color="#e2dfd6"
            roughness={0.84}
          />
        </mesh>
      ))}

      {/* Smooth Spline Entrance Road + Concrete Shoulders */}
      <mesh geometry={entranceCurbGeo} receiveShadow>
        <meshStandardMaterial
          map={tex.concreteMap}
          color="#dad6cc"
          roughness={0.84}
          side={THREE.DoubleSide}
        />
      </mesh>
      <mesh geometry={entranceRoadGeo} receiveShadow>
        <meshStandardMaterial
          map={tex.asphaltMap}
          bumpMap={tex.asphaltBump}
          bumpScale={0.028}
          color={groundStyle === "countryside" ? "#60666e" : "#7c828a"}
          roughness={0.86}
          side={THREE.DoubleSide}
        />
      </mesh>
      {entranceDashes.map((d, i) => (
        <mesh key={i} position={d.pos} rotation={[0, d.rotY, 0]}>
          <boxGeometry args={[0.11, 0.01, 1.05]} />
          <meshStandardMaterial color="#f1f5f9" roughness={0.65} />
        </mesh>
      ))}

      {/* Entrance Road yellow pavement banner */}
      <mesh position={[-2.62, 0.072, 33.4]} rotation={[-Math.PI / 2, 0, 0.06]}>
        <planeGeometry args={[1.65, 6.2]} />
        <meshStandardMaterial
          map={tex.entranceRoadLabelMap}
          transparent
          roughness={0.68}
        />
      </mesh>

      {/* West Highway + REAL Concrete River Bridge */}
      {groundStyle === "countryside" && (
        <>
          <mesh geometry={westHighwayGeo} receiveShadow>
            <meshStandardMaterial
              map={tex.asphaltMap}
              color="#555b63"
              roughness={0.88}
              side={THREE.DoubleSide}
            />
          </mesh>
          <WestHighwayRiverBridge />
        </>
      )}

      {/* Named Parcel (from layout) — West reserve subdivided slabs */}
      {namedParcelMeshes.map((item, idx) => (
        <group key={idx}>
          <mesh geometry={item.geo} castShadow receiveShadow>
            <meshStandardMaterial
              map={tex.namedParcelMap}
              bumpMap={tex.plotSurfaceBump}
              bumpScale={0.016}
              color="#d4d0c6"
              roughness={0.86}
            />
          </mesh>
          <lineLoop geometry={item.lineGeo}>
            <lineBasicMaterial color="#3b414a" />
          </lineLoop>
        </group>
      ))}
      <mesh position={[-33.0, 0.22, -6.5]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[5.4, 1.35]} />
        <meshBasicMaterial map={parcelLabelTex} transparent depthWrite={false} />
      </mesh>
      <mesh position={[-31.2, 0.22, 7.2]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[6.4, 1.6]} />
        <meshBasicMaterial map={parcelLabelTex} transparent depthWrite={false} />
      </mesh>

      {/* Real Precast Concrete Estate Compound Wall in Real Land mode */}
      {isRealLand && <EstateCompoundWall segments={wallSegments} />}

      {/* Subtle Golden Site Boundary Crest (glows warmly at Dusk / Evening; bold in Color Coded mode) */}
      <mesh geometry={perimeterTubeGeo}>
        <meshStandardMaterial
          color="#f7dc6f"
          emissive="#f5b731"
          emissiveIntensity={isRealLand ? 0.14 + nightFactor * 1.15 : 0.28 + nightFactor * 1.15}
          roughness={0.35}
          toneMapped={false}
        />
      </mesh>
    </group>
  );
}
