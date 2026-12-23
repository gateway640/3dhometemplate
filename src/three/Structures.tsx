"use client";

import { useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { getBannerTexture, getTextureLibrary } from "./textures";
import type { PlotDefinition } from "@/types/plot";

interface BannerProps {
  text: string;
  variant: "guest" | "construction";
  position: [number, number, number];
  visible: boolean;
}

/**
 * Compact status pill sprite that gracefully scales relative to camera distance
 * so it NEVER blows up huge on close-up or occludes adjacent plot numbers!
 */
function FloatingBanner({ text, variant, position, visible }: BannerProps) {
  const ref = useRef<THREE.Sprite>(null);
  const { camera } = useThree();
  const tex = useMemo(() => getBannerTexture(text, variant), [text, variant]);

  useFrame(() => {
    if (!ref.current) return;
    const dist = camera.position.distanceTo(ref.current.getWorldPosition(_tmpVec));
    // Clamp apparent world size gracefully when zoomed tightly in
    const scale = THREE.MathUtils.clamp(dist * 0.052, 1.05, 2.55);
    ref.current.scale.set(scale, scale * 0.19, 1);
  });

  if (!visible) return null;
  return (
    <sprite ref={ref} position={position} renderOrder={2}>
      <spriteMaterial map={tex} transparent depthWrite={false} toneMapped={false} />
    </sprite>
  );
}

const _tmpVec = new THREE.Vector3();

/**
 * Hero-quality realistic South-Indian Guest House villa on Plot 9 (facing West).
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
  const [cx, cz] = plot.center;

  const hipRoofGeo = useMemo(() => {
    const w = 4.65;
    const d = 3.15;
    const h = 1.08;
    const ridgeHalf = 0.85;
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

  const windowGlowIntensity = nightFactor * 2.4;
  const windowEmissive = nightFactor > 0.15 ? "#ffcf82" : "#254969";

  return (
    <group position={[cx + 0.2, topY, cz]}>
      {/* Landscaped lawn courtyard */}
      <mesh position={[0, 0.015, 0]} receiveShadow>
        <boxGeometry args={[7.4, 0.03, 3.55]} />
        <meshStandardMaterial color="#4e8f48" roughness={0.94} />
      </mesh>

      {/* Paved stone driveway */}
      <mesh position={[-2.45, 0.032, 0.05]} receiveShadow>
        <boxGeometry args={[2.35, 0.02, 1.55]} />
        <meshStandardMaterial map={tex.concreteMap} bumpMap={tex.concreteBump} bumpScale={0.02} roughness={0.85} />
      </mesh>

      {/* Low compound wall */}
      <group>
        <mesh position={[0, 0.2, -1.72]} castShadow receiveShadow>
          <boxGeometry args={[7.4, 0.4, 0.14]} />
          <meshStandardMaterial map={tex.stuccoMap} color="#ede4d5" roughness={0.88} />
        </mesh>
        <mesh position={[0, 0.2, 1.72]} castShadow receiveShadow>
          <boxGeometry args={[7.4, 0.4, 0.14]} />
          <meshStandardMaterial map={tex.stuccoMap} color="#ede4d5" roughness={0.88} />
        </mesh>
        <mesh position={[3.65, 0.2, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.14, 0.4, 3.55]} />
          <meshStandardMaterial map={tex.stuccoMap} color="#ede4d5" roughness={0.88} />
        </mesh>
        <mesh position={[-3.65, 0.2, -1.25]} castShadow receiveShadow>
          <boxGeometry args={[0.14, 0.4, 1.02]} />
          <meshStandardMaterial map={tex.stuccoMap} color="#ede4d5" roughness={0.88} />
        </mesh>
        <mesh position={[-3.65, 0.2, 1.25]} castShadow receiveShadow>
          <boxGeometry args={[0.14, 0.4, 1.02]} />
          <meshStandardMaterial map={tex.stuccoMap} color="#ede4d5" roughness={0.88} />
        </mesh>
        {[-0.78, 0.78].map((zOff, i) => (
          <group key={i} position={[-3.65, 0, zOff]}>
            <mesh position={[0, 0.34, 0]} castShadow>
              <boxGeometry args={[0.26, 0.68, 0.26]} />
              <meshStandardMaterial map={tex.graniteMap} roughness={0.75} />
            </mesh>
            <mesh position={[0, 0.71, 0]}>
              <boxGeometry args={[0.31, 0.06, 0.31]} />
              <meshStandardMaterial color="#f4ede1" roughness={0.65} />
            </mesh>
            <mesh position={[0, 0.79, 0]}>
              <sphereGeometry args={[0.07, 10, 10]} />
              <meshStandardMaterial
                color="#fff6dd"
                emissive="#ffca6b"
                emissiveIntensity={0.25 + nightFactor * 2.8}
                toneMapped={false}
              />
            </mesh>
          </group>
        ))}
        <mesh position={[-3.62, 0.26, 0.0]} castShadow>
          <boxGeometry args={[0.04, 0.42, 1.38]} />
          <meshStandardMaterial color="#20252d" metalness={0.75} roughness={0.35} />
        </mesh>
      </group>

      {/* Main Villa House Body */}
      <group position={[0.85, 0, 0]}>
        <mesh position={[0, 0.14, 0]} castShadow receiveShadow>
          <boxGeometry args={[4.15, 0.28, 2.65]} />
          <meshStandardMaterial map={tex.graniteMap} roughness={0.72} />
        </mesh>

        <mesh position={[0, 0.88, 0]} castShadow receiveShadow>
          <boxGeometry args={[3.95, 1.22, 2.45]} />
          <meshStandardMaterial
            map={tex.stuccoMap}
            bumpMap={tex.stuccoBump}
            bumpScale={0.015}
            roughness={0.84}
          />
        </mesh>

        <mesh position={[0, 0.32, 0]} castShadow>
          <boxGeometry args={[4.02, 0.09, 2.52]} />
          <meshStandardMaterial color="#d2c3ad" roughness={0.78} />
        </mesh>
        <mesh position={[0, 1.48, 0]} castShadow>
          <boxGeometry args={[4.18, 0.09, 2.68]} />
          <meshStandardMaterial color="#e8ded0" roughness={0.76} />
        </mesh>

        <mesh geometry={hipRoofGeo} position={[0, 1.52, 0]} castShadow receiveShadow>
          <meshStandardMaterial
            map={tex.roofTileMap}
            bumpMap={tex.roofTileBump}
            bumpScale={0.04}
            roughness={0.68}
          />
        </mesh>
        <mesh position={[0, 2.6, 0]} castShadow>
          <boxGeometry args={[1.76, 0.075, 0.12]} />
          <meshStandardMaterial color="#8f3c22" roughness={0.65} />
        </mesh>

        {/* West-facing Entrance Portico */}
        <group position={[-2.35, 0, 0]}>
          <mesh position={[0, 0.12, 0]} castShadow receiveShadow>
            <boxGeometry args={[1.05, 0.24, 1.55]} />
            <meshStandardMaterial map={tex.graniteMap} roughness={0.72} />
          </mesh>
          <mesh position={[-0.62, 0.06, 0]} receiveShadow>
            <boxGeometry args={[0.28, 0.12, 1.25]} />
            <meshStandardMaterial map={tex.concreteMap} roughness={0.82} />
          </mesh>
          {[-0.58, 0.58].map((zOff, i) => (
            <group key={i} position={[-0.36, 0.24, zOff]}>
              <mesh position={[0, 0.62, 0]} castShadow>
                <cylinderGeometry args={[0.08, 0.095, 1.24, 14]} />
                <meshStandardMaterial color="#f5efe4" roughness={0.68} />
              </mesh>
              <mesh position={[0, 0.05, 0]}>
                <boxGeometry args={[0.24, 0.1, 0.24]} />
                <meshStandardMaterial map={tex.graniteMap} roughness={0.7} />
              </mesh>
            </group>
          ))}
          <mesh position={[0.05, 1.5, 0]} castShadow receiveShadow>
            <boxGeometry args={[1.22, 0.14, 1.66]} />
            <meshStandardMaterial color="#f0e8da" roughness={0.72} />
          </mesh>
          <mesh position={[0.05, 1.59, 0]} castShadow>
            <boxGeometry args={[1.18, 0.05, 1.62]} />
            <meshStandardMaterial color="#a65232" roughness={0.64} />
          </mesh>
          <mesh position={[0.02, 1.42, 0]}>
            <cylinderGeometry args={[0.09, 0.09, 0.03, 12]} />
            <meshStandardMaterial
              color="#fff5da"
              emissive="#ffca74"
              emissiveIntensity={0.2 + nightFactor * 3.0}
              toneMapped={false}
            />
          </mesh>
          {nightFactor > 0.2 && (
            <pointLight
              position={[-0.1, 1.3, 0]}
              color="#ffcb7a"
              intensity={nightFactor * 2.2}
              distance={5.5}
              decay={2}
            />
          )}
        </group>

        {/* Teak Main Entrance Door */}
        <mesh position={[-1.99, 0.78, 0]} castShadow>
          <boxGeometry args={[0.06, 0.96, 0.56]} />
          <meshStandardMaterial color="#5d331d" roughness={0.5} />
        </mesh>

        {/* Reflective sky-blue glass windows with crisp white cross mullions & chajjas */}
        {[
          { pos: [-1.99, 0.92, -0.78] as [number, number, number], rotY: Math.PI / 2 },
          { pos: [-1.99, 0.92, 0.78] as [number, number, number], rotY: Math.PI / 2 },
          { pos: [-0.9, 0.92, 1.24] as [number, number, number], rotY: 0 },
          { pos: [0.85, 0.92, 1.24] as [number, number, number], rotY: 0 },
          { pos: [-0.9, 0.92, -1.24] as [number, number, number], rotY: Math.PI },
          { pos: [0.85, 0.92, -1.24] as [number, number, number], rotY: Math.PI },
        ].map((w, i) => (
          <group key={i} position={w.pos} rotation={[0, w.rotY, 0]}>
            {/* Aluminum frame */}
            <mesh>
              <boxGeometry args={[0.68, 0.52, 0.05]} />
              <meshStandardMaterial color="#2b303a" metalness={0.45} roughness={0.42} />
            </mesh>
            {/* Bright reflective glass pane (pushed slightly outward so frame never z-occludes it!) */}
            <mesh position={[0, 0, 0.028]}>
              <planeGeometry args={[0.58, 0.42]} />
              <meshStandardMaterial
                color={nightFactor > 0.2 ? "#ffe3a8" : "#6ea2d4"}
                emissive={windowEmissive}
                emissiveIntensity={nightFactor > 0.15 ? windowGlowIntensity : 0.28}
                metalness={0.35}
                roughness={0.14}
              />
            </mesh>
            {/* Crisp window mullion bars */}
            <mesh position={[0, 0, 0.032]}>
              <boxGeometry args={[0.025, 0.44, 0.012]} />
              <meshStandardMaterial color="#e9eef2" roughness={0.5} />
            </mesh>
            <mesh position={[0, 0, 0.032]}>
              <boxGeometry args={[0.6, 0.025, 0.012]} />
              <meshStandardMaterial color="#e9eef2" roughness={0.5} />
            </mesh>
            {/* Sunshade chajja */}
            <mesh position={[0, 0.3, 0.14]} castShadow>
              <boxGeometry args={[0.84, 0.06, 0.26]} />
              <meshStandardMaterial color="#e8dfd0" roughness={0.76} />
            </mesh>
          </group>
        ))}

        {/* Garden shrubs inside compound */}
        {[
          [-2.95, -1.18],
          [-2.95, 1.18],
          [2.4, -1.18],
          [2.4, 1.18],
        ].map(([px, pz], i) => (
          <group key={i} position={[px, 0, pz]}>
            <mesh position={[0, 0.18, 0]} castShadow>
              <dodecahedronGeometry args={[0.24, 1]} />
              <meshStandardMaterial color="#376e34" roughness={0.86} />
            </mesh>
            <mesh position={[0.15, 0.14, 0.09]} castShadow>
              <dodecahedronGeometry args={[0.14, 1]} />
              <meshStandardMaterial color="#4a8c42" roughness={0.84} />
            </mesh>
          </group>
        ))}
      </group>

      <FloatingBanner
        text="GUEST HOUSE"
        variant="guest"
        position={[0.5, 3.45, 0]}
        visible={showBanner}
      />
    </group>
  );
}

/**
 * Distinct multi-stage RCC + brick villas under construction on Plots 7, 14, 17A, 21.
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
  const stage = plot.constructionStage ?? 1;
  const [cx, cz] = plot.center;
  const scaleFactor = plot.id === "14" || plot.id === "17A" ? 0.72 : 0.94;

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
      <mesh position={[0, 0.015, 0]} receiveShadow>
        <boxGeometry args={[2.9 * scaleFactor + 0.5, 0.03, 1.9 * scaleFactor + 0.35]} />
        <meshStandardMaterial color="#a8947a" roughness={0.96} />
      </mesh>

      <group scale={[scaleFactor, scaleFactor, scaleFactor]}>
        <mesh position={[0, 0.09, 0]} castShadow receiveShadow>
          <boxGeometry args={[2.55, 0.18, 1.8]} />
          <meshStandardMaterial map={tex.concreteMap} color="#a9a8a3" roughness={0.92} />
        </mesh>

        {colOffsets.map(([ox, oz], i) => (
          <group key={i} position={[ox, 0.18, oz]}>
            <mesh position={[0, 0.55, 0]} castShadow>
              <boxGeometry args={[0.16, 1.1, 0.16]} />
              <meshStandardMaterial color="#b4b2ac" roughness={0.9} />
            </mesh>
            {[-0.04, 0.04].map((rx, j) => (
              <mesh key={j} position={[rx, 1.24, j === 0 ? -0.04 : 0.04]}>
                <cylinderGeometry args={[0.012, 0.012, 0.34, 6]} />
                <meshStandardMaterial color="#59453c" metalness={0.8} roughness={0.5} />
              </mesh>
            ))}
          </group>
        ))}

        {/* Brick infill walls */}
        <mesh position={[0, 0.54, -0.78]} castShadow receiveShadow>
          <boxGeometry args={[2.22, stage >= 2 ? 0.92 : 0.62, 0.13]} />
          <meshStandardMaterial map={tex.brickMap} bumpMap={tex.brickBump} bumpScale={0.03} roughness={0.88} />
        </mesh>
        <mesh position={[-1.15, 0.54, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.13, stage >= 3 ? 0.92 : 0.72, 1.48]} />
          <meshStandardMaterial map={tex.brickMap} bumpMap={tex.brickBump} bumpScale={0.03} roughness={0.88} />
        </mesh>
        {stage >= 2 && (
          <mesh position={[1.15, 0.44, -0.25]} castShadow receiveShadow>
            <boxGeometry args={[0.13, 0.62, 0.92]} />
            <meshStandardMaterial map={tex.brickMap} bumpMap={tex.brickBump} bumpScale={0.03} roughness={0.88} />
          </mesh>
        )}
        {stage >= 3 && (
          <mesh position={[-0.56, 0.48, 0.78]} castShadow receiveShadow>
            <boxGeometry args={[1.02, 0.68, 0.13]} />
            <meshStandardMaterial map={tex.brickMap} bumpMap={tex.brickBump} bumpScale={0.03} roughness={0.88} />
          </mesh>
        )}

        {/* Slabs, formwork & properly anchored steel prop jacks */}
        {stage === 1 || stage === 4 ? (
          <>
            <mesh position={[-0.56, 1.18, 0]} castShadow receiveShadow>
              <boxGeometry args={[1.28, 0.12, 1.72]} />
              <meshStandardMaterial color="#b9b8b2" roughness={0.88} />
            </mesh>
            <mesh position={[0.56, 1.16, -0.78]} castShadow>
              <boxGeometry args={[1.28, 0.12, 0.16]} />
              <meshStandardMaterial color="#a6a59f" roughness={0.9} />
            </mesh>
            <mesh position={[0.56, 1.16, 0.78]} castShadow>
              <boxGeometry args={[1.28, 0.12, 0.16]} />
              <meshStandardMaterial color="#a6a59f" roughness={0.9} />
            </mesh>
            {/* Cross beam supporting shuttering prop (no floating jack!) */}
            <mesh position={[0.56, 1.16, 0]} castShadow>
              <boxGeometry args={[1.22, 0.1, 0.14]} />
              <meshStandardMaterial color="#8c6d45" roughness={0.88} />
            </mesh>
            <mesh position={[0.56, 0.66, 0]}>
              <cylinderGeometry args={[0.025, 0.025, 0.96, 6]} />
              <meshStandardMaterial color="#4a4e56" metalness={0.7} roughness={0.5} />
            </mesh>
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
                <meshStandardMaterial color="#9c7b48" roughness={0.88} />
              </mesh>
            ))}
            <mesh position={[0.05, 1.02, 1.02]}>
              <boxGeometry args={[2.18, 0.05, 0.18]} />
              <meshStandardMaterial color="#b08b53" roughness={0.88} />
            </mesh>
            {stage === 2 && (
              <mesh position={[0.05, 0.62, 1.05]}>
                <planeGeometry args={[2.0, 0.72]} />
                <meshStandardMaterial
                  color="#2f7d4c"
                  transparent
                  opacity={0.58}
                  side={THREE.DoubleSide}
                  roughness={0.92}
                />
              </mesh>
            )}
          </>
        )}

        {/* Blue curing drum */}
        <mesh position={[-1.48, 0.18, 0.56]} castShadow>
          <cylinderGeometry args={[0.12, 0.12, 0.34, 12]} />
          <meshStandardMaterial color="#1f6fc9" roughness={0.42} />
        </mesh>

        {/* Textured conical sand heap (looks like real river sand instead of smooth white oval!) */}
        <mesh position={[1.46, 0.17, 0.35]} castShadow receiveShadow>
          <coneGeometry args={[0.34, 0.32, 9]} />
          <meshStandardMaterial color="#cbb28c" roughness={0.98} />
        </mesh>

        {/* Stacked terracotta brick pallet */}
        <mesh position={[1.42, 0.16, -0.45]} castShadow>
          <boxGeometry args={[0.36, 0.28, 0.44]} />
          <meshStandardMaterial map={tex.brickMap} roughness={0.88} />
        </mesh>
      </group>

      <FloatingBanner
        text="UNDER CONSTRUCTION"
        variant="construction"
        position={[0, 2.0 * scaleFactor + 0.55, 0]}
        visible={showBanner}
      />
    </group>
  );
}
