"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { getTextureLibrary, paintBillboardCanvas } from "./textures";
import { getRealisticTextures } from "./proceduralAlphaTextures";

/**
 * Luxury Monumental Kubera Entrance Archway & Security Gatehouse:
 * - Architectural cladding stone towers with vertical teak-wood louver fins & golden crest caps
 * - Cantilevered modern charcoal-and-gold canopy fascia with warm LED cove underlights
 * - Detailed security cabin with reflective sliding window, AC unit & overhang roof
 * - Raised red-and-white automated boom barrier (cars glide cleanly underneath!)
 */
export function EntranceArch({ nightFactor }: { nightFactor: number }) {
  const tex = useMemo(() => getTextureLibrary(), []);
  const rTex = useMemo(() => getRealisticTextures(), []);

  return (
    <group position={[-2.5, 0, 26.2]}>
      {/* Twin Monumental Stone-Clad Gate Towers */}
      {[-2.02, 2.02].map((x, i) => (
        <group key={i} position={[x, 0, 0]}>
          {/* Stepped granite plinth */}
          <mesh position={[0, 0.16, 0]} castShadow receiveShadow>
            <boxGeometry args={[0.88, 0.32, 0.94]} />
            <meshStandardMaterial map={tex.graniteMap} roughness={0.74} />
          </mesh>
          {/* Main masonry cladding tower */}
          <mesh position={[0, 1.32, 0]} castShadow receiveShadow>
            <boxGeometry args={[0.72, 2.0, 0.78]} />
            <meshStandardMaterial map={rTex.stoneBlockMap} roughness={0.76} />
          </mesh>
          {/* Architectural vertical teak-wood louver fins */}
          {[-0.22, 0, 0.22].map((fx, k) => (
            <mesh key={k} position={[fx, 1.32, 0.415]}>
              <boxGeometry args={[0.06, 1.72, 0.05]} />
              <meshStandardMaterial color="#8f5328" roughness={0.58} />
            </mesh>
          ))}
          {/* Illuminated golden top crown cap */}
          <mesh position={[0, 2.38, 0]} castShadow>
            <boxGeometry args={[0.86, 0.16, 0.9]} />
            <meshStandardMaterial color="#f5b731" metalness={0.55} roughness={0.3} />
          </mesh>
          {/* Landscaped planter bed flanking pillar */}
          <mesh position={[0, 0.2, 0.68]} castShadow receiveShadow>
            <boxGeometry args={[0.88, 0.4, 0.46]} />
            <meshStandardMaterial color="#ddd7cb" roughness={0.82} />
          </mesh>
          <mesh position={[-0.16, 0.48, 0.68]} castShadow>
            <dodecahedronGeometry args={[0.24, 1]} />
            <meshStandardMaterial color="#366f31" roughness={0.86} />
          </mesh>
          <mesh position={[0.2, 0.45, 0.68]} castShadow>
            <dodecahedronGeometry args={[0.19, 1]} />
            <meshStandardMaterial color="#4b8c42" roughness={0.85} />
          </mesh>
          {/* Warm architectural uplight fixture */}
          <mesh position={[0, 0.42, 0.43]}>
            <cylinderGeometry args={[0.06, 0.07, 0.08, 8]} />
            <meshStandardMaterial
              color="#fff6dd"
              emissive="#ffca6d"
              emissiveIntensity={0.3 + nightFactor * 3.0}
              toneMapped={false}
            />
          </mesh>
        </group>
      ))}

      {/* Main Cantilevered Arch Canopy Beam */}
      <mesh position={[0, 2.72, 0]} castShadow receiveShadow>
        <boxGeometry args={[5.4, 0.72, 0.92]} />
        <meshStandardMaterial color="#1a1f27" metalness={0.48} roughness={0.4} />
      </mesh>
      {/* Top golden accent crest */}
      <mesh position={[0, 3.12, 0]} castShadow>
        <boxGeometry args={[5.62, 0.1, 1.04]} />
        <meshStandardMaterial color="#f5b731" metalness={0.6} roughness={0.28} />
      </mesh>
      {/* Warm wood-textured soffit ceiling underneath canopy */}
      <mesh position={[0, 2.34, 0]}>
        <boxGeometry args={[3.9, 0.04, 0.86]} />
        <meshStandardMaterial map={rTex.shutterWoodMap} color="#a46938" roughness={0.66} />
      </mesh>

      {/* Sign face front & back */}
      <mesh position={[0, 2.72, 0.475]}>
        <planeGeometry args={[4.1, 0.58]} />
        <meshStandardMaterial
          map={tex.entranceSignMap}
          emissive="#f5b731"
          emissiveMap={tex.entranceSignMap}
          emissiveIntensity={0.1 + nightFactor * 1.6}
          roughness={0.32}
        />
      </mesh>
      <mesh position={[0, 2.72, -0.475]} rotation={[0, Math.PI, 0]}>
        <planeGeometry args={[4.1, 0.58]} />
        <meshStandardMaterial
          map={tex.entranceSignMap}
          emissive="#f5b731"
          emissiveMap={tex.entranceSignMap}
          emissiveIntensity={0.1 + nightFactor * 1.6}
          roughness={0.32}
        />
      </mesh>

      {/* Recessed warm canopy LED downlights */}
      {[-1.3, 0, 1.3].map((lx, i) => (
        <mesh key={i} position={[lx, 2.31, 0]}>
          <cylinderGeometry args={[0.075, 0.075, 0.03, 12]} />
          <meshStandardMaterial
            color="#fff6dd"
            emissive="#ffcf78"
            emissiveIntensity={0.25 + nightFactor * 3.2}
            toneMapped={false}
          />
        </mesh>
      ))}
      {nightFactor > 0.2 && (
        <pointLight
          position={[0, 2.15, 0.35]}
          color="#ffd180"
          intensity={nightFactor * 5.8}
          distance={12}
          decay={2}
        />
      )}

      {/* Detailed Security Gatehouse Cabin */}
      <group position={[-3.08, 0, 0.1]}>
        <mesh position={[0, 0.1, 0]} receiveShadow>
          <boxGeometry args={[1.22, 0.2, 1.32]} />
          <meshStandardMaterial map={tex.graniteMap} roughness={0.78} />
        </mesh>
        <mesh position={[0, 0.72, 0]} castShadow receiveShadow>
          <boxGeometry args={[1.08, 1.12, 1.18]} />
          <meshStandardMaterial map={tex.stuccoMap} color="#ede6d8" roughness={0.82} />
        </mesh>
        <mesh position={[0, 1.34, 0]} castShadow>
          <boxGeometry args={[1.38, 0.14, 1.48]} />
          <meshStandardMaterial color="#222831" metalness={0.45} roughness={0.5} />
        </mesh>
        {/* Sliding reflective cabin window */}
        <mesh position={[0.55, 0.8, 0]} rotation={[0, Math.PI / 2, 0]}>
          <planeGeometry args={[0.78, 0.48]} />
          <meshPhysicalMaterial
            color={nightFactor > 0.2 ? "#ffdda0" : "#6ca6db"}
            emissive="#ffcf82"
            emissiveIntensity={nightFactor * 1.8}
            metalness={0.35}
            roughness={0.1}
            clearcoat={1}
          />
        </mesh>
        {/* Small rooftop AC outdoor unit */}
        <mesh position={[-0.25, 1.54, -0.25]} castShadow>
          <boxGeometry args={[0.38, 0.26, 0.24]} />
          <meshStandardMaterial color="#d8dde2" roughness={0.48} />
        </mesh>
      </group>

      {/* Raised Automated Boom Barrier */}
      <group position={[-1.56, 0.56, 0.52]}>
        <mesh position={[0, -0.24, 0]} castShadow>
          <boxGeometry args={[0.16, 0.54, 0.16]} />
          <meshStandardMaterial color="#f5b731" roughness={0.38} />
        </mesh>
        <group rotation={[0, 0, 1.24]}>
          <mesh position={[0.68, 0, 0]} castShadow>
            <boxGeometry args={[1.36, 0.055, 0.055]} />
            <meshStandardMaterial color="#f5f5f5" roughness={0.42} />
          </mesh>
          <mesh position={[0.45, 0, 0.03]}>
            <boxGeometry args={[0.22, 0.058, 0.01]} />
            <meshStandardMaterial color="#ef4444" />
          </mesh>
          <mesh position={[0.92, 0, 0.03]}>
            <boxGeometry args={[0.22, 0.058, 0.01]} />
            <meshStandardMaterial color="#ef4444" />
          </mesh>
        </group>
      </group>
    </group>
  );
}

/**
 * Live-Synced 3D KUBERA · PLOT STATUS Billboard on a true rear H-truss steel frame!
 * All legs & cross-braces sit cleanly BEHIND the signboard face (zero obstruction!).
 */
export function LiveStatusBillboard({
  availableIds,
  soldCount,
  nightFactor,
}: {
  availableIds: string[];
  soldCount: number;
  nightFactor: number;
}) {
  const groupRef = useRef<THREE.Group>(null);
  const { camera } = useThree();

  const { canvas, texture } = useMemo(() => {
    const c = document.createElement("canvas");
    c.width = 1024;
    c.height = 680;
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    return { canvas: c, texture: t };
  }, []);

  useEffect(() => {
    paintBillboardCanvas(canvas, availableIds, soldCount);
    texture.needsUpdate = true;
  }, [canvas, texture, availableIds, soldCount]);

  useEffect(() => {
    return () => {
      texture.dispose();
    };
  }, [texture]);

  useFrame(() => {
    if (!groupRef.current) return;
    const dx = camera.position.x - groupRef.current.position.x;
    const dz = camera.position.z - groupRef.current.position.z;
    const clampedYaw = Math.max(-0.55, Math.min(0.55, Math.atan2(dx, dz)));
    groupRef.current.rotation.y += (clampedYaw - groupRef.current.rotation.y) * 0.08;
  });

  return (
    <group ref={groupRef} position={[5.8, 0, 31.8]}>
      {/* Twin steel support legs with diagonal cross-bracing cleanly BEHIND frame (z = -0.44) */}
      {[-2.1, 2.1].map((x, i) => (
        <group key={i} position={[x, 0, -0.44]}>
          <mesh position={[0, 0.2, 0]} castShadow receiveShadow>
            <cylinderGeometry args={[0.34, 0.4, 0.4, 12]} />
            <meshStandardMaterial color="#8d9196" roughness={0.86} />
          </mesh>
          <mesh position={[0, 2.75, 0]} castShadow>
            <cylinderGeometry args={[0.135, 0.16, 5.2, 12]} />
            <meshStandardMaterial color="#484f59" metalness={0.76} roughness={0.36} />
          </mesh>
          {[3.8, 5.6].map((by, j) => (
            <mesh key={j} position={[0, by, 0.2]}>
              <boxGeometry args={[0.2, 0.16, 0.34]} />
              <meshStandardMaterial color="#2a3038" metalness={0.75} roughness={0.38} />
            </mesh>
          ))}
        </group>
      ))}
      {/* Rear horizontal & diagonal truss bracing */}
      <mesh position={[0, 2.0, -0.44]}>
        <boxGeometry args={[4.2, 0.1, 0.1]} />
        <meshStandardMaterial color="#58616c" metalness={0.75} roughness={0.4} />
      </mesh>
      <mesh position={[0, 1.35, -0.44]} rotation={[0, 0, 0.31]}>
        <boxGeometry args={[4.4, 0.06, 0.06]} />
        <meshStandardMaterial color="#58616c" metalness={0.75} roughness={0.4} />
      </mesh>

      {/* Steel backing frame box */}
      <mesh position={[0, 4.95, -0.1]} castShadow>
        <boxGeometry args={[6.95, 4.68, 0.22]} />
        <meshStandardMaterial color="#1d222a" metalness={0.68} roughness={0.4} />
      </mesh>

      {/* Live canvas face (FRONT — 100% unobstructed!) */}
      <mesh position={[0, 4.95, 0.025]}>
        <planeGeometry args={[6.75, 4.48]} />
        <meshStandardMaterial
          map={texture}
          emissive="#ffffff"
          emissiveMap={texture}
          emissiveIntensity={0.04 + nightFactor * 0.65}
          roughness={0.4}
        />
      </mesh>

      {/* Top 3-lamp LED floodlight hood */}
      {[-2.2, 0, 2.2].map((fx, i) => (
        <group key={i} position={[fx, 7.36, 0.42]}>
          <mesh position={[0, -0.05, -0.28]}>
            <boxGeometry args={[0.06, 0.06, 0.6]} />
            <meshStandardMaterial color="#323740" metalness={0.74} roughness={0.38} />
          </mesh>
          <mesh position={[0, 0, 0.02]} rotation={[0.48, 0, 0]}>
            <boxGeometry args={[0.42, 0.1, 0.22]} />
            <meshStandardMaterial
              color="#fff5dd"
              emissive="#ffe29e"
              emissiveIntensity={0.2 + nightFactor * 3.0}
              toneMapped={false}
            />
          </mesh>
        </group>
      ))}
    </group>
  );
}
