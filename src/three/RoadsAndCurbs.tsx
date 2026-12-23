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
import type { GroundStyle } from "@/types/plot";

function makeParcelLabelTexture(label: string) {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 128;
  const ctx = c.getContext("2d")!;
  ctx.clearRect(0, 0, 512, 128);
  ctx.fillStyle = "rgba(45, 52, 62, 0.72)";
  ctx.font = "800 44px 'Inter', system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(label, 256, 64);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

/**
 * Renders crisp textured asphalt roads, dashed center lane markings, crosswalks,
 * smooth Catmull-Rom Entrance Road & West Highway (now properly facing +Y in BOTH modes!),
 * concrete cluster curbs, labeled Named Parcel stone slabs, and an open-gate golden perimeter.
 */
export function RoadsAndCurbs({
  groundStyle,
  nightFactor,
}: {
  groundStyle: GroundStyle;
  nightFactor: number;
}) {
  const tex = useMemo(() => getTextureLibrary(), []);
  const parcelLabelTex = useMemo(() => makeParcelLabelTexture("NAMED PARCEL"), []);

  // Smooth spline Entrance Road & West Highway (with proper +Y normals!)
  const entranceRoadGeo = useMemo(
    () => buildRibbonGeometry(ENTRANCE_ROAD_POINTS, 3.35, 56, 0.045),
    []
  );
  const entranceCurbGeo = useMemo(
    () => buildRibbonGeometry(ENTRANCE_ROAD_POINTS, 3.9, 56, 0.025),
    []
  );
  const westHighwayGeo = useMemo(
    () => buildRibbonGeometry(WEST_HIGHWAY_POINTS, 4.6, 56, 0.03),
    []
  );

  // Dashed lane line segments for internal roads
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

  // Open Site Perimeter glowing boundary line (leaves clean gate opening at Entrance Arch!)
  // Start from East pillar [-0.75, 26.4] wrapping all the way around to West pillar [-4.3, 25.0]
  const perimeterGeo = useMemo(() => {
    const eastIdx = SITE_PERIMETER.findIndex(([x, z]) => x === -0.9 && z === 26.4);
    const ordered: Array<[number, number]> =
      eastIdx >= 0
        ? [
            ...SITE_PERIMETER.slice(eastIdx + 1),
            ...SITE_PERIMETER.slice(0, eastIdx + 1),
          ]
        : SITE_PERIMETER;
    // Replace the closed gate segment with clean endpoints right at the two arch pillars
    const filtered = ordered.filter(([x, z]) => !(x === -4.2 && z === 24.8));
    const pts = [
      new THREE.Vector3(-4.45, 0.09, 26.2),
      ...filtered.slice(0, -1).map(([x, z]) => new THREE.Vector3(x, 0.09, z)),
      new THREE.Vector3(-0.55, 0.09, 26.2),
    ];
    const curve = new THREE.CatmullRomCurve3(pts, false, "catmullrom", 0.06);
    return new THREE.TubeGeometry(curve, 180, 0.13, 6, false);
  }, []);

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
      // Leave clean space under the yellow "ENTRANCE ROAD" banner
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
              bumpScale={0.025}
              color={groundStyle === "countryside" ? "#6c727a" : "#828890"}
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

      {/* Entrance crosswalk zebra stripes right inside the arch */}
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
            bumpScale={0.018}
            color="#e7e4dc"
            roughness={0.82}
          />
        </mesh>
      ))}

      {/* Smooth Spline Entrance Road + Concrete Shoulders (visible in BOTH Countryside & Maquette!) */}
      <mesh geometry={entranceCurbGeo} receiveShadow>
        <meshStandardMaterial
          map={tex.concreteMap}
          color="#dedad0"
          roughness={0.84}
          side={THREE.DoubleSide}
        />
      </mesh>
      <mesh geometry={entranceRoadGeo} receiveShadow>
        <meshStandardMaterial
          map={tex.asphaltMap}
          bumpMap={tex.asphaltBump}
          bumpScale={0.025}
          color={groundStyle === "countryside" ? "#6c727a" : "#828890"}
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

      {/* Entrance Road crisp yellow pavement banner */}
      <mesh position={[-2.62, 0.072, 33.4]} rotation={[-Math.PI / 2, 0, 0.06]}>
        <planeGeometry args={[1.65, 6.2]} />
        <meshStandardMaterial
          map={tex.entranceRoadLabelMap}
          transparent
          roughness={0.68}
        />
      </mesh>

      {/* West Highway (context only in Countryside mode) */}
      {groundStyle === "countryside" && (
        <mesh geometry={westHighwayGeo} receiveShadow>
          <meshStandardMaterial
            map={tex.asphaltMap}
            color="#585e66"
            roughness={0.88}
            side={THREE.DoubleSide}
          />
        </mesh>
      )}

      {/* Named Parcel (from layout) — West reserve subdivided slabs with clean ground labels */}
      {namedParcelMeshes.map((item, idx) => (
        <group key={idx}>
          <mesh geometry={item.geo} castShadow receiveShadow>
            <meshStandardMaterial
              map={tex.namedParcelMap}
              bumpMap={tex.plotSurfaceBump}
              bumpScale={0.012}
              color="#d4d1c7"
              roughness={0.82}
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

      {/* Golden Site Perimeter Boundary Tube (open cleanly at the Entrance Archway!) */}
      <mesh geometry={perimeterGeo}>
        <meshStandardMaterial
          color="#f7dc6f"
          emissive="#f5b731"
          emissiveIntensity={0.28 + nightFactor * 1.15}
          roughness={0.35}
          toneMapped={false}
        />
      </mesh>
    </group>
  );
}
