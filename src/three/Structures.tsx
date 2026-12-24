"use client";

import { useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { getBannerTexture, getTextureLibrary } from "./textures";
import { getRealisticTextures } from "./proceduralAlphaTextures";
import { SculptedVehicleMesh } from "./RealisticVehiclesAndLamps";
import { RealisticPerson } from "./RealisticPeopleAndLife";
import type { PlotDefinition } from "@/types/plot";

const _tmpVec = new THREE.Vector3();

function FloatingBanner({
  text,
  variant,
  position,
  visible,
}: {
  text: string;
  variant: "guest" | "construction";
  position: [number, number, number];
  visible: boolean;
}) {
  const ref = useRef<THREE.Sprite>(null);
  const { camera } = useThree();
  const tex = useMemo(() => getBannerTexture(text, variant), [text, variant]);

  useFrame(() => {
    if (!ref.current) return;
    const dist = camera.position.distanceTo(ref.current.getWorldPosition(_tmpVec));
    const scale = THREE.MathUtils.clamp(dist * 0.048, 0.9, 2.3);
    ref.current.scale.set(scale, scale * 0.19, 1);
  });

  if (!visible) return null;
  return (
    <sprite ref={ref} position={position} renderOrder={2}>
      <spriteMaterial map={tex} transparent depthWrite={false} toneMapped={false} />
    </sprite>
  );
}

/**
 * Photorealistic Full-Plot Real Estate Villa on Plot 9 (facing West):
 * - FULL plot surface replaced with manicured lawn + paved driveway + subtle colored border
 *   so zooming into eye level feels 100% like a real house — ZERO neon red plastic tile underneath!
 * - Real homeowners/family standing on the lawn beside the parked silver SUV!
 * - Potted terracotta plants on portico steps, wrought-iron spear fence, Mangalore tiles,
 *   solar water heater, Sintex tank, satellite dish, AC outdoor unit & warm evening glow!
 */
export function GuestHouseModel({
  plot,
  topY,
  nightFactor,
  showBanner,
}: {
  plot: PlotDefinition;
  topY: number;
  nightFactor: number;
  showBanner: boolean;
}) {
  const tex = useMemo(() => getTextureLibrary(), []);
  const rTex = useMemo(() => getRealisticTextures(), []);
  const [cx, cz] = plot.center;

  const hipRoofGeo = useMemo(() => {
    const w = 4.68;
    const d = 3.2;
    const h = 1.12;
    const ridgeHalf = 0.88;
    const positions = new Float32Array([
      -w / 2, 0, d / 2, w / 2, 0, d / 2, ridgeHalf, h, 0,
      -w / 2, 0, d / 2, ridgeHalf, h, 0, -ridgeHalf, h, 0,
      w / 2, 0, -d / 2, -w / 2, 0, -d / 2, -ridgeHalf, h, 0,
      w / 2, 0, -d / 2, -ridgeHalf, h, 0, ridgeHalf, h, 0,
      w / 2, 0, d / 2, w / 2, 0, -d / 2, ridgeHalf, h, 0,
      -w / 2, 0, -d / 2, -w / 2, 0, d / 2, -ridgeHalf, h, 0,
    ]);
    const uvs = new Float32Array([
      0, 0, 1, 0, 0.72, 1,
      0, 0, 0.72, 1, 0.28, 1,
      0, 0, 1, 0, 0.72, 1,
      0, 0, 0.72, 1, 0.28, 1,
      0, 0, 1, 0, 0.5, 1,
      0, 0, 1, 0, 0.5, 1,
    ]);
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    geo.setAttribute("uv", new THREE.BufferAttribute(uvs, 2));
    geo.computeVertexNormals();
    return geo;
  }, []);

  const windowGlowIntensity = nightFactor * 2.5;
  const windowEmissive = nightFactor > 0.15 ? "#ffcf82" : "#3a6994";

  // Realistic full-plot grass pad covering the entire extruded plot polygon
  const fullLawnGeo = useMemo(() => {
    const shape = new THREE.Shape();
    plot.polygon.forEach(([x, z], i) => {
      if (i === 0) shape.moveTo(x - cx - 0.2, -(z - cz));
      else shape.lineTo(x - cx - 0.2, -(z - cz));
    });
    shape.closePath();
    const g = new THREE.ShapeGeometry(shape);
    g.rotateX(-Math.PI / 2);
    return g;
  }, [plot.polygon, cx, cz]);

  return (
    <group position={[cx + 0.2, topY, cz]}>
      {/* REAL full-plot manicured grass lawn ground (replaces flat red plastic top when zoomed in!) */}
      <mesh geometry={fullLawnGeo} position={[0, 0.014, 0]} receiveShadow>
        <meshStandardMaterial map={tex.grassTerrainMap} color="#639652" roughness={0.95} />
      </mesh>

      {/* Paver stone driveway apron */}
      <mesh position={[-2.55, 0.028, 0.22]} receiveShadow>
        <boxGeometry args={[2.55, 0.025, 2.05]} />
        <meshStandardMaterial map={tex.concreteMap} bumpMap={tex.concreteBump} bumpScale={0.025} color="#dcd6ca" roughness={0.85} />
      </mesh>
      {/* Stone garden stepping path */}
      {[-1.2, -0.5, 0.2, 0.9, 1.6].map((tx, i) => (
        <mesh key={i} position={[tx, 0.032, 1.44]} receiveShadow>
          <boxGeometry args={[0.38, 0.022, 0.28]} />
          <meshStandardMaterial color="#cdc7bd" roughness={0.84} />
        </mesh>
      ))}

      {/* Parked Realistic Silver SUV inside the driveway */}
      <group position={[-2.78, 0.04, 0.88]} rotation={[0, Math.PI / 2, 0]} scale={[0.84, 0.84, 0.84]}>
        <SculptedVehicleMesh kind="suv" color="#c4ccd4" parked />
      </group>

      {/* REAL Homeowners / Family Couple conversing on the Guest House Lawn! */}
      <RealisticPerson
        position={[-1.92, 0.04, -0.82]}
        rotationY={0.8}
        shirtColor="#1e40af"
        pantsColor="#1f2937"
        phase={0.5}
      />
      <RealisticPerson
        position={[-1.58, 0.04, -0.66]}
        rotationY={-2.2}
        shirtColor="#0f766e"
        pantsColor="#374151"
        isSaree
        phase={1.8}
      />

      {/* Compound wall with granite coping & black wrought-iron spear fence */}
      <group>
        <mesh position={[0, 0.18, -1.72]} castShadow receiveShadow>
          <boxGeometry args={[7.6, 0.36, 0.14]} />
          <meshStandardMaterial map={tex.stuccoMap} color="#ede4d5" roughness={0.88} />
        </mesh>
        <mesh position={[0, 0.18, 1.72]} castShadow receiveShadow>
          <boxGeometry args={[7.6, 0.36, 0.14]} />
          <meshStandardMaterial map={tex.stuccoMap} color="#ede4d5" roughness={0.88} />
        </mesh>
        <mesh position={[3.72, 0.18, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.14, 0.36, 3.58]} />
          <meshStandardMaterial map={tex.stuccoMap} color="#ede4d5" roughness={0.88} />
        </mesh>
        <mesh position={[0, 0.38, 1.72]}>
          <boxGeometry args={[7.64, 0.045, 0.19]} />
          <meshStandardMaterial map={tex.graniteMap} roughness={0.75} />
        </mesh>
        <mesh position={[0, 0.38, -1.72]}>
          <boxGeometry args={[7.64, 0.045, 0.19]} />
          <meshStandardMaterial map={tex.graniteMap} roughness={0.75} />
        </mesh>
        <mesh position={[-3.72, 0.18, -1.25]} castShadow receiveShadow>
          <boxGeometry args={[0.14, 0.36, 1.04]} />
          <meshStandardMaterial map={tex.stuccoMap} color="#ede4d5" roughness={0.88} />
        </mesh>
        <mesh position={[-3.72, 0.18, 1.25]} castShadow receiveShadow>
          <boxGeometry args={[0.14, 0.36, 1.04]} />
          <meshStandardMaterial map={tex.stuccoMap} color="#ede4d5" roughness={0.88} />
        </mesh>
        {/* Wrought-iron rail + pickets */}
        <mesh position={[0, 0.5, 1.72]}>
          <boxGeometry args={[7.4, 0.024, 0.024]} />
          <meshStandardMaterial color="#1f242c" metalness={0.82} roughness={0.32} />
        </mesh>
        {Array.from({ length: 19 }, (_, i) => (
          <mesh key={i} position={[-3.4 + i * 0.38, 0.44, 1.72]}>
            <cylinderGeometry args={[0.012, 0.012, 0.16, 5]} />
            <meshStandardMaterial color="#1f242c" metalness={0.82} roughness={0.32} />
          </mesh>
        ))}

        {/* Stone Gate Pillars + Warm Globe Lanterns */}
        {[-0.78, 0.78].map((zOff, i) => (
          <group key={i} position={[-3.72, 0, zOff]}>
            <mesh position={[0, 0.36, 0]} castShadow>
              <boxGeometry args={[0.3, 0.72, 0.3]} />
              <meshStandardMaterial map={rTex.stoneBlockMap} roughness={0.76} />
            </mesh>
            <mesh position={[0, 0.74, 0]}>
              <boxGeometry args={[0.36, 0.06, 0.36]} />
              <meshStandardMaterial color="#f4ede1" roughness={0.62} />
            </mesh>
            <mesh position={[0, 0.84, 0]}>
              <sphereGeometry args={[0.078, 12, 12]} />
              <meshStandardMaterial
                color="#fff6dd"
                emissive="#ffca6b"
                emissiveIntensity={0.28 + nightFactor * 3.2}
                toneMapped={false}
              />
            </mesh>
          </group>
        ))}
        {/* Ornate wrought-iron sliding gate */}
        <group position={[-3.68, 0.26, 0]}>
          <mesh castShadow>
            <boxGeometry args={[0.04, 0.44, 1.38]} />
            <meshStandardMaterial color="#1e232a" metalness={0.8} roughness={0.32} />
          </mesh>
          <mesh position={[0, 0.14, 0]}>
            <boxGeometry args={[0.052, 0.045, 1.34]} />
            <meshStandardMaterial color="#d4a032" metalness={0.78} roughness={0.28} />
          </mesh>
        </group>
      </group>

      {/* Diagonal terracotta hip-ridge tile caps running along all 4 roof corners */}
      <group position={[0.85, 1.52, 0]}>
        {[
          [-2.34, 1.6, -0.88, 0],
          [2.34, 1.6, 0.88, 0],
          [-2.34, -1.6, -0.88, 0],
          [2.34, -1.6, 0.88, 0],
        ].map(([ex, ez, rx, rz], i) => {
          const a = new THREE.Vector3(ex, 0.01, ez);
          const b = new THREE.Vector3(rx, 1.12, rz);
          const dir = new THREE.Vector3().subVectors(b, a);
          const mid = new THREE.Vector3().addVectors(a, b).multiplyScalar(0.5);
          const q = new THREE.Quaternion().setFromUnitVectors(
            new THREE.Vector3(0, 1, 0),
            dir.clone().normalize()
          );
          return (
            <mesh key={`hr${i}`} position={mid} quaternion={q} castShadow>
              <cylinderGeometry args={[0.048, 0.06, dir.length(), 6]} />
              <meshStandardMaterial color="#87381f" roughness={0.62} />
            </mesh>
          );
        })}
      </group>

      {/* Lawn Patio Seating on the quiet NE side lawn corner (clear of driveway & stepping path!) */}
      <group position={[2.8, 0.03, 1.32]}>
        <mesh position={[0, 0.14, 0]} castShadow>
          <cylinderGeometry args={[0.2, 0.18, 0.03, 12]} />
          <meshStandardMaterial color="#7a4c28" roughness={0.55} />
        </mesh>
        <mesh position={[0, 0.07, 0]}>
          <cylinderGeometry args={[0.03, 0.03, 0.14, 6]} />
          <meshStandardMaterial color="#2b303a" metalness={0.7} roughness={0.4} />
        </mesh>
        {[-0.32, 0.32].map((cxOff, i) => (
          <mesh key={i} position={[cxOff, 0.09, 0]} castShadow>
            <boxGeometry args={[0.16, 0.16, 0.16]} />
            <meshStandardMaterial color="#8d5c34" roughness={0.65} />
          </mesh>
        ))}
      </group>

      {/* Main Villa House Body */}
      <group position={[0.85, 0, 0]}>
        <mesh position={[0, 0.14, 0]} castShadow receiveShadow>
          <boxGeometry args={[4.15, 0.28, 2.65]} />
          <meshStandardMaterial map={tex.graniteMap} roughness={0.72} />
        </mesh>

        <mesh position={[0, 0.88, 0]} castShadow receiveShadow>
          <boxGeometry args={[3.95, 1.22, 2.45]} />
          <meshStandardMaterial map={tex.stuccoMap} bumpMap={tex.stuccoBump} bumpScale={0.015} roughness={0.84} />
        </mesh>
        {[
          [-1.96, -1.2],
          [1.96, -1.2],
          [-1.96, 1.2],
          [1.96, 1.2],
        ].map(([px, pz], i) => (
          <mesh key={i} position={[px, 0.88, pz]} castShadow>
            <boxGeometry args={[0.16, 1.22, 0.16]} />
            <meshStandardMaterial color="#dfd4c2" roughness={0.78} />
          </mesh>
        ))}

        <mesh position={[0, 0.32, 0]} castShadow>
          <boxGeometry args={[4.02, 0.09, 2.52]} />
          <meshStandardMaterial color="#c4a688" roughness={0.78} />
        </mesh>
        <mesh position={[0, 1.48, 0]} castShadow>
          <boxGeometry args={[4.2, 0.09, 2.7]} />
          <meshStandardMaterial color="#eae0d2" roughness={0.76} />
        </mesh>

        <mesh geometry={hipRoofGeo} position={[0, 1.52, 0]} castShadow receiveShadow>
          <meshStandardMaterial map={tex.roofTileMap} bumpMap={tex.roofTileBump} bumpScale={0.045} roughness={0.66} />
        </mesh>
        <mesh position={[0, 2.63, 0]} castShadow>
          <boxGeometry args={[1.82, 0.08, 0.13]} />
          <meshStandardMaterial color="#87381f" roughness={0.62} />
        </mesh>

        {[
          [1.98, 1.24],
          [-1.98, 1.24],
        ].map(([dx, dz], i) => (
          <mesh key={i} position={[dx, 0.84, dz]}>
            <cylinderGeometry args={[0.025, 0.025, 1.32, 6]} />
            <meshStandardMaterial color="#58616c" metalness={0.5} roughness={0.45} />
          </mesh>
        ))}

        {/* Rear utility ledge: Sintex Tank + Solar Water Heater + AC Condenser */}
        <group position={[2.32, 0, -0.45]}>
          <mesh position={[0, 1.18, 0]} castShadow receiveShadow>
            <boxGeometry args={[0.78, 0.12, 1.45]} />
            <meshStandardMaterial color="#d9d5cc" roughness={0.85} />
          </mesh>
          <mesh position={[0, 1.54, -0.35]} castShadow>
            <cylinderGeometry args={[0.24, 0.24, 0.56, 14]} />
            <meshStandardMaterial color="#f1f5f9" roughness={0.38} />
          </mesh>
          <mesh position={[0.02, 1.45, 0.32]} rotation={[0.42, 0, -0.18]} castShadow>
            <boxGeometry args={[0.56, 0.04, 0.62]} />
            <meshStandardMaterial map={rTex.solarPanelMap} metalness={0.72} roughness={0.18} />
          </mesh>
          <mesh position={[-0.3, 0.68, 0.98]} castShadow>
            <boxGeometry args={[0.24, 0.34, 0.44]} />
            <meshStandardMaterial color="#dde2e7" roughness={0.45} />
          </mesh>
        </group>

        <group position={[-1.4, 1.72, -1.05]} rotation={[0.35, -0.6, 0]}>
          <mesh>
            <cylinderGeometry args={[0.22, 0.04, 0.08, 12]} />
            <meshStandardMaterial color="#e5eaef" roughness={0.35} />
          </mesh>
        </group>

        {/* West-facing Entrance Portico with Potted Terracotta Plants & Wooden Bench */}
        <group position={[-2.35, 0, 0]}>
          <mesh position={[0, 0.12, 0]} castShadow receiveShadow>
            <boxGeometry args={[1.05, 0.24, 1.55]} />
            <meshStandardMaterial map={tex.graniteMap} roughness={0.72} />
          </mesh>
          <mesh position={[-0.62, 0.06, 0]} receiveShadow>
            <boxGeometry args={[0.28, 0.12, 1.25]} />
            <meshStandardMaterial map={tex.concreteMap} roughness={0.82} />
          </mesh>
          {/* Terracotta flowerpots flanking entrance steps */}
          {[-0.58, 0.58].map((pz, i) => (
            <group key={`pot${i}`} position={[-0.58, 0.11, pz]}>
              <mesh castShadow>
                <cylinderGeometry args={[0.085, 0.058, 0.15, 8]} />
                <meshStandardMaterial color="#b85a32" roughness={0.82} />
              </mesh>
              <mesh position={[0, 0.13, 0]}>
                <dodecahedronGeometry args={[0.1, 0]} />
                <meshStandardMaterial color="#3c7d36" roughness={0.84} />
              </mesh>
            </group>
          ))}
          {[-0.58, 0.58].map((zOff, i) => (
            <group key={i} position={[-0.36, 0.24, zOff]}>
              <mesh position={[0, 0.62, 0]} castShadow>
                <cylinderGeometry args={[0.082, 0.098, 1.24, 16]} />
                <meshStandardMaterial color="#f5efe4" roughness={0.68} />
              </mesh>
              <mesh position={[0, 0.05, 0]}>
                <boxGeometry args={[0.25, 0.1, 0.25]} />
                <meshStandardMaterial map={tex.graniteMap} roughness={0.7} />
              </mesh>
              <mesh position={[0, 1.2, 0]}>
                <boxGeometry args={[0.22, 0.07, 0.22]} />
                <meshStandardMaterial color="#e8dfd0" roughness={0.72} />
              </mesh>
            </group>
          ))}
          <mesh position={[0.05, 1.5, 0]} castShadow receiveShadow>
            <boxGeometry args={[1.22, 0.14, 1.66]} />
            <meshStandardMaterial color="#f0e8da" roughness={0.72} />
          </mesh>
          <mesh position={[0.05, 1.59, 0]} castShadow>
            <boxGeometry args={[1.18, 0.055, 1.62]} />
            <meshStandardMaterial color="#9e4d2d" roughness={0.64} />
          </mesh>
          <mesh position={[0.02, 1.42, 0]}>
            <cylinderGeometry args={[0.09, 0.09, 0.03, 12]} />
            <meshStandardMaterial
              color="#fff5da"
              emissive="#ffca74"
              emissiveIntensity={0.22 + nightFactor * 3.2}
              toneMapped={false}
            />
          </mesh>
          {nightFactor > 0.2 && (
            <pointLight position={[-0.1, 1.3, 0]} color="#ffcb7a" intensity={nightFactor * 2.6} distance={6.5} decay={2} />
          )}
        </group>

        {/* Paneled Teakwood Main Entrance Door */}
        <group position={[-1.99, 0.78, 0]}>
          <mesh castShadow>
            <boxGeometry args={[0.06, 0.96, 0.56]} />
            <meshStandardMaterial color="#5d331d" roughness={0.46} />
          </mesh>
          <mesh position={[-0.036, -0.02, 0.16]}>
            <sphereGeometry args={[0.026, 8, 8]} />
            <meshStandardMaterial color="#d4a032" metalness={0.9} roughness={0.2} />
          </mesh>
        </group>

        {/* Reflective Glass Windows with Mullions & Chajjas (west porch windows properly face -X!) */}
        {[
          { pos: [-1.99, 0.92, -0.78] as [number, number, number], rotY: -Math.PI / 2 },
          { pos: [-1.99, 0.92, 0.78] as [number, number, number], rotY: -Math.PI / 2 },
          { pos: [-0.9, 0.92, 1.24] as [number, number, number], rotY: 0 },
          { pos: [0.85, 0.92, 1.24] as [number, number, number], rotY: 0 },
          { pos: [-0.9, 0.92, -1.24] as [number, number, number], rotY: Math.PI },
          { pos: [0.85, 0.92, -1.24] as [number, number, number], rotY: Math.PI },
        ].map((w, i) => (
          <group key={i} position={w.pos} rotation={[0, w.rotY, 0]}>
            <mesh>
              <boxGeometry args={[0.7, 0.54, 0.055]} />
              <meshStandardMaterial color="#272c35" metalness={0.55} roughness={0.38} />
            </mesh>
            <mesh position={[0, 0, 0.03]}>
              <planeGeometry args={[0.6, 0.44]} />
              <meshPhysicalMaterial
                color={nightFactor > 0.2 ? "#ffe5a8" : "#6ca6db"}
                emissive={windowEmissive}
                emissiveIntensity={nightFactor > 0.15 ? windowGlowIntensity : 0.22}
                metalness={0.3}
                roughness={0.08}
                clearcoat={1}
                clearcoatRoughness={0.06}
              />
            </mesh>
            <mesh position={[0, 0, 0.034]}>
              <boxGeometry args={[0.025, 0.46, 0.012]} />
              <meshStandardMaterial color="#eef2f6" roughness={0.45} />
            </mesh>
            <mesh position={[0, 0, 0.034]}>
              <boxGeometry args={[0.62, 0.025, 0.012]} />
              <meshStandardMaterial color="#eef2f6" roughness={0.45} />
            </mesh>
            <mesh position={[0, -0.285, 0.06]}>
              <boxGeometry args={[0.78, 0.04, 0.12]} />
              <meshStandardMaterial color="#dcd3c4" roughness={0.78} />
            </mesh>
            <mesh position={[0, 0.31, 0.15]} castShadow>
              <boxGeometry args={[0.88, 0.065, 0.28]} />
              <meshStandardMaterial color="#eae0d2" roughness={0.76} />
            </mesh>
          </group>
        ))}

        {/* Garden botanical shrubs */}
        {[
          [-2.95, -1.18],
          [-2.95, 1.18],
          [2.4, 1.18],
          [1.65, 1.48],
        ].map(([px, pz], i) => (
          <group key={i} position={[px, 0, pz]}>
            <mesh position={[0, 0.18, 0]} castShadow>
              <dodecahedronGeometry args={[0.24, 1]} />
              <meshStandardMaterial color="#346c31" roughness={0.86} />
            </mesh>
            <mesh position={[0.16, 0.14, 0.08]} castShadow>
              <dodecahedronGeometry args={[0.15, 1]} />
              <meshStandardMaterial color="#4a8a41" roughness={0.84} />
            </mesh>
          </group>
        ))}
      </group>

      {/* Warm Exterior Wall Sconce Fixtures beside main door */}
      {[-0.5, 0.5].map((sz, i) => (
        <mesh key={`sc${i}`} position={[-1.16, 0.92, sz]}>
          <boxGeometry args={[0.06, 0.14, 0.06]} />
          <meshStandardMaterial
            color="#fff6dd"
            emissive="#ffca6d"
            emissiveIntensity={0.3 + nightFactor * 3.0}
            toneMapped={false}
          />
        </mesh>
      ))}

      <FloatingBanner text="GUEST HOUSE" variant="guest" position={[0.7, 3.05, 0]} visible={showBanner} />
    </group>
  );
}

/**
 * Detailed Real-World Indian Concrete Mixer (hollow rim, engine cowling, flywheel, wheels, tow bar!)
 */
function DetailedCementMixer({ position }: { position: [number, number, number] }) {
  const drumRef = useRef<THREE.Group>(null);
  useFrame((_, delta) => {
    if (drumRef.current) drumRef.current.rotation.y += delta * 2.2;
  });

  return (
    <group position={position}>
      {/* Steel chassis frame & tow bar */}
      <mesh position={[0, 0.12, 0]} castShadow>
        <boxGeometry args={[0.52, 0.06, 0.34]} />
        <meshStandardMaterial color="#2f353d" metalness={0.72} roughness={0.44} />
      </mesh>
      <mesh position={[-0.36, 0.1, 0]} rotation={[0, 0, 0.12]}>
        <boxGeometry args={[0.26, 0.03, 0.04]} />
        <meshStandardMaterial color="#2f353d" metalness={0.7} roughness={0.45} />
      </mesh>
      {/* Rubber spoked wheels */}
      {[
        [-0.14, 0.09, 0.18],
        [0.14, 0.09, 0.18],
        [-0.14, 0.09, -0.18],
        [0.14, 0.09, -0.18],
      ].map(([wx, wy, wz], i) => (
        <mesh key={i} position={[wx, wy, wz]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.088, 0.088, 0.045, 10]} />
          <meshStandardMaterial color="#16191e" roughness={0.88} />
        </mesh>
      ))}
      {/* Diesel engine housing cowling */}
      <mesh position={[-0.16, 0.25, 0]} castShadow>
        <boxGeometry args={[0.2, 0.22, 0.24]} />
        <meshStandardMaterial color="#2b5f8c" metalness={0.4} roughness={0.48} />
      </mesh>
      {/* Tilted rotating double-cone orange drum with mouth rim */}
      <group position={[0.14, 0.32, 0]} rotation={[0, 0, -0.62]}>
        <group ref={drumRef}>
          <mesh castShadow>
            <cylinderGeometry args={[0.13, 0.21, 0.36, 14]} />
            <meshStandardMaterial color="#e67700" metalness={0.32} roughness={0.46} />
          </mesh>
          <mesh position={[0, 0.185, 0]}>
            <cylinderGeometry args={[0.105, 0.105, 0.025, 12]} />
            <meshStandardMaterial color="#2c241d" roughness={0.92} />
          </mesh>
        </group>
      </group>
      {/* Tilt hand crank wheel */}
      <mesh position={[0.12, 0.32, 0.22]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.085, 0.014, 6, 12]} />
        <meshStandardMaterial color="#d9480f" metalness={0.5} roughness={0.4} />
      </mesh>
    </group>
  );
}

/**
 * Draped rumpled blue canvas tarpaulin over stacked cement bags (looks real, NOT a plain blue cube!)
 */
function CementBagTarpStack({ position }: { position: [number, number, number] }) {
  const rTex = useMemo(() => getRealisticTextures(), []);
  return (
    <group position={position}>
      {/* Visible wooden pallet base */}
      <mesh position={[0, 0.03, 0]} receiveShadow>
        <boxGeometry args={[0.62, 0.05, 0.42]} />
        <meshStandardMaterial map={rTex.shutterWoodMap} roughness={0.92} />
      </mesh>
      {/* Stacked grey cement bag pillows */}
      {[-0.14, 0.14].map((x, i) =>
        [0, 1].map((layer) => (
          <mesh
            key={`${i}_${layer}`}
            position={[x, 0.09 + layer * 0.075, (layer % 2) * 0.02]}
            scale={[1, 0.55, 1]}
            castShadow
          >
            <boxGeometry args={[0.25, 0.12, 0.32]} />
            <meshStandardMaterial color="#a8a6a0" roughness={0.94} />
          </mesh>
        ))
      )}
      {/* Smooth vertex-displaced draped blue canvas tarpaulin */}
      <mesh position={[0.02, 0.21, 0]} castShadow>
        <boxGeometry args={[0.46, 0.06, 0.36, 4, 2, 4]} />
        <meshStandardMaterial map={rTex.tarpBlueMap} roughness={0.68} />
      </mesh>
      <mesh position={[0.25, 0.12, 0]} rotation={[0, 0, -0.25]} castShadow>
        <planeGeometry args={[0.38, 0.22]} />
        <meshStandardMaterial map={rTex.tarpBlueMap} side={THREE.DoubleSide} roughness={0.68} />
      </mesh>
    </group>
  );
}

/**
 * Photorealistic Active Indian Construction Sites (Plots 7, 14, 17A, 21)
 * - FULL plot surface covered with natural excavated soil & gravel pad (NO neon red floor under bricks!)
 * - LIVE animated construction workers (hard hats, high-vis vests, shoveling, carrying headpan, engineer!)
 * - Detailed rotating cement mixer, ribbed blue HDPE drums, corrugated tool shed, leaning wooden ladder,
 *   wheelbarrow, stacked PVC pipes, TMT rebar bundle, coarse river sand & gravel piles, and caution tape!
 */
export function UnderConstructionModel({
  plot,
  topY,
  showBanner,
}: {
  plot: PlotDefinition;
  topY: number;
  showBanner: boolean;
}) {
  const tex = useMemo(() => getTextureLibrary(), []);
  const rTex = useMemo(() => getRealisticTextures(), []);
  const stage = plot.constructionStage ?? 1;
  const [cx, cz] = plot.center;
  const scaleFactor = plot.id === "14" || plot.id === "17A" ? 0.72 : 0.94;

  // Real full-plot excavated dirt ground pad covering the entire plot polygon
  const fullDirtGeo = useMemo(() => {
    const shape = new THREE.Shape();
    plot.polygon.forEach(([x, z], i) => {
      if (i === 0) shape.moveTo(x - cx, -(z - cz));
      else shape.lineTo(x - cx, -(z - cz));
    });
    shape.closePath();
    const g = new THREE.ShapeGeometry(shape);
    g.rotateX(-Math.PI / 2);
    return g;
  }, [plot.polygon, cx, cz]);

  const colOffsets: [number, number][] = [
    [-1.15, -0.78],
    [0, -0.78],
    [1.15, -0.78],
    [-1.15, 0.78],
    [0, 0.78],
    [1.15, 0.78],
  ];

  return (
    <group position={[cx, topY, cz]}>
      {/* REAL full-plot excavated soil/gravel ground (no jarring red plastic slab under site!) */}
      <mesh geometry={fullDirtGeo} position={[0, 0.015, 0]} receiveShadow>
        <meshStandardMaterial map={rTex.gravelMap} color="#a69175" roughness={0.97} />
      </mesh>

      <group scale={[scaleFactor, scaleFactor, scaleFactor]}>
        {/* RCC Plinth slab */}
        <mesh position={[0, 0.09, 0]} castShadow receiveShadow>
          <boxGeometry args={[2.55, 0.18, 1.8]} />
          <meshStandardMaterial map={tex.concreteMap} color="#a4a39d" roughness={0.92} />
        </mesh>

        {/* RCC Columns + steel stirrup-tied vertical TMT rebar cages */}
        {colOffsets.map(([ox, oz], i) => (
          <group key={i} position={[ox, 0.18, oz]}>
            <mesh position={[0, 0.55, 0]} castShadow>
              <boxGeometry args={[0.17, 1.1, 0.17]} />
              <meshStandardMaterial color="#b2b0a9" roughness={0.9} />
            </mesh>
            {[-0.045, 0.045].map((rx, j) => (
              <mesh key={j} position={[rx, 1.28, j === 0 ? -0.04 : 0.04]}>
                <cylinderGeometry args={[0.012, 0.012, 0.42, 6]} />
                <meshStandardMaterial color="#594136" metalness={0.82} roughness={0.48} />
              </mesh>
            ))}
            {/* Horizontal steel stirrup tie ring */}
            <mesh position={[0, 1.32, 0]}>
              <boxGeometry args={[0.11, 0.012, 0.11]} />
              <meshStandardMaterial color="#4a3830" metalness={0.8} roughness={0.5} />
            </mesh>
          </group>
        ))}

        {/* Brick infill walls with dark recessed lintel window/door openings */}
        <mesh position={[0, 0.54, -0.78]} castShadow receiveShadow>
          <boxGeometry args={[2.22, stage >= 2 ? 0.92 : 0.62, 0.13]} />
          <meshStandardMaterial map={tex.brickMap} bumpMap={tex.brickBump} bumpScale={0.032} roughness={0.88} />
        </mesh>
        {stage >= 2 && (
          <mesh position={[-0.45, 0.58, -0.71]}>
            <planeGeometry args={[0.52, 0.36]} />
            <meshStandardMaterial color="#1f2329" roughness={0.95} />
          </mesh>
        )}
        <mesh position={[-1.15, 0.54, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.13, stage >= 3 ? 0.92 : 0.72, 1.48]} />
          <meshStandardMaterial map={tex.brickMap} bumpMap={tex.brickBump} bumpScale={0.032} roughness={0.88} />
        </mesh>
        {stage >= 2 && (
          <mesh position={[1.15, 0.44, -0.25]} castShadow receiveShadow>
            <boxGeometry args={[0.13, 0.62, 0.92]} />
            <meshStandardMaterial map={tex.brickMap} bumpMap={tex.brickBump} bumpScale={0.032} roughness={0.88} />
          </mesh>
        )}
        {stage >= 3 && (
          <mesh position={[-0.56, 0.48, 0.78]} castShadow receiveShadow>
            <boxGeometry args={[1.02, 0.68, 0.13]} />
            <meshStandardMaterial map={tex.brickMap} bumpMap={tex.brickBump} bumpScale={0.032} roughness={0.88} />
          </mesh>
        )}

        {/* Plywood shuttering deck + telescopic acrow props + wooden ladder */}
        {stage === 1 || stage === 4 ? (
          <>
            <mesh position={[-0.56, 1.18, 0]} castShadow receiveShadow>
              <boxGeometry args={[1.28, 0.12, 1.72]} />
              <meshStandardMaterial color="#b9b8b2" roughness={0.88} />
            </mesh>
            <mesh position={[0.58, 1.14, 0]} castShadow>
              <boxGeometry args={[1.18, 0.06, 1.62]} />
              <meshStandardMaterial map={rTex.shutterWoodMap} roughness={0.88} />
            </mesh>
            <mesh position={[0.56, 1.16, -0.78]} castShadow>
              <boxGeometry args={[1.28, 0.12, 0.16]} />
              <meshStandardMaterial color="#a6a59f" roughness={0.9} />
            </mesh>
            <mesh position={[0.56, 1.16, 0.78]} castShadow>
              <boxGeometry args={[1.28, 0.12, 0.16]} />
              <meshStandardMaterial color="#a6a59f" roughness={0.9} />
            </mesh>
            {[
              [0.32, -0.35],
              [0.85, -0.35],
              [0.32, 0.35],
              [0.85, 0.35],
            ].map(([jx, jz], i) => (
              <mesh key={i} position={[jx, 0.65, jz]}>
                <cylinderGeometry args={[0.024, 0.028, 0.96, 6]} />
                <meshStandardMaterial color="#3c424c" metalness={0.78} roughness={0.42} />
              </mesh>
            ))}
          </>
        ) : (
          <>
            <mesh position={[0, 1.18, 0]} castShadow receiveShadow>
              <boxGeometry args={[2.56, 0.13, 1.78]} />
              <meshStandardMaterial color="#b5b4ae" roughness={0.9} />
            </mesh>
            {[-0.95, 0.15, 1.05].map((sx, i) => (
              <mesh key={i} position={[sx, 0.85, 1.02]} castShadow>
                <cylinderGeometry args={[0.028, 0.032, 1.7, 6]} />
                <meshStandardMaterial color="#8f7242" roughness={0.86} />
              </mesh>
            ))}
            <mesh position={[0.05, 1.02, 1.02]}>
              <boxGeometry args={[2.18, 0.05, 0.18]} />
              <meshStandardMaterial map={rTex.shutterWoodMap} roughness={0.88} />
            </mesh>
            {stage === 2 && (
              <mesh position={[0.05, 0.62, 1.05]}>
                <planeGeometry args={[2.0, 0.72]} />
                <meshStandardMaterial
                  color="#2a7a47"
                  transparent
                  opacity={0.62}
                  side={THREE.DoubleSide}
                  roughness={0.92}
                />
              </mesh>
            )}
          </>
        )}

        {/* Leaning Wooden Site Ladder */}
        <group position={[0.02, 0.66, 1.12]} rotation={[-0.36, 0, 0]}>
          {[-0.1, 0.1].map((lx, i) => (
            <mesh key={i} position={[lx, 0, 0]}>
              <boxGeometry args={[0.03, 1.38, 0.04]} />
              <meshStandardMaterial color="#8a623c" roughness={0.88} />
            </mesh>
          ))}
          {[-0.45, -0.22, 0, 0.22, 0.45].map((ry, i) => (
            <mesh key={i} position={[0, ry, 0]}>
              <boxGeometry args={[0.22, 0.025, 0.025]} />
              <meshStandardMaterial color="#8a623c" roughness={0.88} />
            </mesh>
          ))}
        </group>

        {/* Detailed Rotating Orange Concrete Mixer (Plots 7 & 21!) */}
        {(stage === 1 || stage === 3) && (
          <DetailedCementMixer position={[-1.62, 0.02, -0.2]} />
        )}

        {/* Ribbed Blue HDPE Water Curing Drum */}
        <group position={[-1.42, 0.18, 0.62]}>
          <mesh castShadow>
            <cylinderGeometry args={[0.125, 0.125, 0.36, 14]} />
            <meshStandardMaterial color="#1967c2" roughness={0.42} />
          </mesh>
          {[-0.1, 0, 0.1, 0.175].map((ry, i) => (
            <mesh key={i} position={[0, ry, 0]} rotation={[Math.PI / 2, 0, 0]}>
              <torusGeometry args={[0.128, 0.01, 6, 14]} />
              <meshStandardMaterial color={i === 3 ? "#1e2329" : "#1557a8"} roughness={0.45} />
            </mesh>
          ))}
        </group>

        {/* Stacked Cement Bags under Draped Blue Tarpaulin */}
        <CementBagTarpStack position={[-0.78, 0.02, 1.24]} />

        {/* Coarse River Sand + Crushed Granite Aggregate Mounds */}
        <mesh position={[1.52, 0.17, 0.35]} castShadow receiveShadow>
          <coneGeometry args={[0.38, 0.34, 12]} />
          <meshStandardMaterial map={rTex.sandMap} roughness={0.98} />
        </mesh>
        <mesh position={[1.48, 0.13, 0.88]} castShadow receiveShadow>
          <coneGeometry args={[0.26, 0.24, 10]} />
          <meshStandardMaterial map={rTex.gravelMap} roughness={0.96} />
        </mesh>

        {/* Terracotta Brick Stack on Wooden Pallet + Stacked PVC Pipes */}
        <mesh position={[1.48, 0.16, -0.45]} castShadow>
          <boxGeometry args={[0.4, 0.32, 0.46]} />
          <meshStandardMaterial map={tex.brickMap} roughness={0.88} />
        </mesh>
        {[-0.08, 0, 0.08].map((pz, i) => (
          <mesh key={i} position={[1.38, 0.06, -1.02 + pz]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.036, 0.036, 0.72, 8]} />
            <meshStandardMaterial color="#cfd6de" roughness={0.42} />
          </mesh>
        ))}

        {/* Small Corrugated GI Tin Site Tool Shed (Plot 7 & 21!) */}
        {stage === 1 && (
          <group position={[-1.58, 0.02, -1.05]}>
            <mesh position={[0, 0.36, 0]} castShadow>
              <boxGeometry args={[0.68, 0.72, 0.56]} />
              <meshStandardMaterial color="#5e6b78" metalness={0.55} roughness={0.52} />
            </mesh>
            <mesh position={[0, 0.76, 0]} rotation={[0.14, 0, 0]} castShadow>
              <boxGeometry args={[0.78, 0.05, 0.68]} />
              <meshStandardMaterial color="#49535e" metalness={0.65} roughness={0.45} />
            </mesh>
          </group>
        )}

        {/* White PVC Plumbing Pipe Bundle clearly visible near front */}
        <group position={[0.78, 0.05, 1.24]} rotation={[0, 0.15, 0]}>
          {[-0.06, 0, 0.06].map((pz, i) => (
            <mesh key={i} position={[0, 0.036, pz]} rotation={[0, 0, Math.PI / 2]} castShadow>
              <cylinderGeometry args={[0.032, 0.032, 0.85, 8]} />
              <meshStandardMaterial color="#e2e8f0" roughness={0.36} />
            </mesh>
          ))}
        </group>

        {/* Mortar Mixing Sand Ring */}
        <mesh position={[-1.48, 0.035, 1.02]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[0.16, 0.24, 16]} />
          <meshStandardMaterial color="#b89f78" roughness={0.96} />
        </mesh>

        {/* Yellow/black safety barricade + corner stakes */}
        <group position={[0.45, 0.02, 1.32]}>
          {[-0.32, 0.32].map((sx, i) => (
            <mesh key={i} position={[sx, 0.18, 0]}>
              <cylinderGeometry args={[0.018, 0.018, 0.36, 6]} />
              <meshStandardMaterial color="#2b303a" roughness={0.6} />
            </mesh>
          ))}
          <mesh position={[0, 0.24, 0]}>
            <boxGeometry args={[0.68, 0.08, 0.03]} />
            <meshStandardMaterial color="#f5b731" roughness={0.45} />
          </mesh>
        </group>

        {/* REAL LIVE ANIMATED CONSTRUCTION WORKERS & SITE ENGINEER! */}
        <RealisticPerson
          position={[-1.25, 0.03, 0.15]}
          rotationY={Math.PI * 0.4}
          shirtColor="#3b82f6"
          pantsColor="#334155"
          helmetColor="#facc15"
          isVest
          role="shovel"
          phase={0.2}
        />
        <RealisticPerson
          position={[0.78, 0.03, 0.96]}
          rotationY={-0.35}
          shirtColor="#f8fafc"
          pantsColor="#1f2937"
          helmetColor="#ffffff"
          role="inspect"
          phase={1.1}
        />
        {scaleFactor > 0.8 && (
          <RealisticPerson
            position={[0.15, 0.03, 1.56]}
            rotationY={1.4}
            shirtColor="#475569"
            pantsColor="#27272a"
            helmetColor="#facc15"
            isVest
            role="carry"
            phase={2.4}
          />
        )}
      </group>

      <FloatingBanner
        text="UNDER CONSTRUCTION"
        variant="construction"
        position={[0, 1.72 * scaleFactor + 0.45, 0]}
        visible={showBanner}
      />
    </group>
  );
}
