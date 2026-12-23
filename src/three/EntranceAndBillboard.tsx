"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { getTextureLibrary, paintBillboardCanvas } from "./textures";

/**
 * Grand Kubera Entrance Archway & Security Cabin at the south mouth of Main Central Avenue.
 * Boom barrier is cleanly raised upward so animated cars drive smoothly beneath with zero clipping!
 */
export function EntranceArch({ nightFactor }: { nightFactor: number }) {
  const tex = useMemo(() => getTextureLibrary(), []);

  return (
    <group position={[-2.5, 0, 26.2]}>
      {/* Monumental West & East granite pillars */}
      {[-1.95, 1.95].map((x, i) => (
        <group key={i} position={[x, 0, 0]}>
          <mesh position={[0, 1.1, 0]} castShadow receiveShadow>
            <boxGeometry args={[0.62, 2.2, 0.68]} />
            <meshStandardMaterial map={tex.graniteMap} roughness={0.7} />
          </mesh>
          <mesh position={[0, 2.26, 0]} castShadow>
            <boxGeometry args={[0.74, 0.14, 0.78]} />
            <meshStandardMaterial color="#f5b731" metalness={0.35} roughness={0.38} />
          </mesh>
          <mesh position={[0, 0.18, 0.58]} castShadow receiveShadow>
            <boxGeometry args={[0.72, 0.36, 0.42]} />
            <meshStandardMaterial color="#ddd7cb" roughness={0.82} />
          </mesh>
          <mesh position={[0, 0.44, 0.58]} castShadow>
            <dodecahedronGeometry args={[0.24, 1]} />
            <meshStandardMaterial color="#3c7a38" roughness={0.86} />
          </mesh>
        </group>
      ))}

      {/* Main horizontal arch beam */}
      <mesh position={[0, 2.58, 0]} castShadow receiveShadow>
        <boxGeometry args={[4.7, 0.68, 0.56]} />
        <meshStandardMaterial color="#1d222b" metalness={0.45} roughness={0.42} />
      </mesh>
      <mesh position={[0, 2.96, 0]} castShadow>
        <boxGeometry args={[4.86, 0.09, 0.66]} />
        <meshStandardMaterial color="#f5b731" metalness={0.5} roughness={0.3} />
      </mesh>

      {/* Sign face front & back */}
      <mesh position={[0, 2.58, 0.295]}>
        <planeGeometry args={[3.95, 0.56]} />
        <meshStandardMaterial
          map={tex.entranceSignMap}
          emissive="#f5b731"
          emissiveMap={tex.entranceSignMap}
          emissiveIntensity={0.08 + nightFactor * 1.45}
          roughness={0.35}
        />
      </mesh>
      <mesh position={[0, 2.58, -0.295]} rotation={[0, Math.PI, 0]}>
        <planeGeometry args={[3.95, 0.56]} />
        <meshStandardMaterial
          map={tex.entranceSignMap}
          emissive="#f5b731"
          emissiveMap={tex.entranceSignMap}
          emissiveIntensity={0.08 + nightFactor * 1.45}
          roughness={0.35}
        />
      </mesh>

      {/* Archway warm downlights */}
      {[-1.2, 0, 1.2].map((lx, i) => (
        <mesh key={i} position={[lx, 2.22, 0]}>
          <cylinderGeometry args={[0.07, 0.07, 0.04, 10]} />
          <meshStandardMaterial
            color="#fff6dd"
            emissive="#ffcf78"
            emissiveIntensity={0.25 + nightFactor * 2.8}
            toneMapped={false}
          />
        </mesh>
      ))}
      {nightFactor > 0.2 && (
        <pointLight
          position={[0, 2.0, 0.3]}
          color="#ffd180"
          intensity={nightFactor * 5.0}
          distance={10}
          decay={2}
        />
      )}

      {/* Security guard booth beside West pillar */}
      <group position={[-2.95, 0, 0.1]}>
        <mesh position={[0, 0.62, 0]} castShadow receiveShadow>
          <boxGeometry args={[1.05, 1.24, 1.15]} />
          <meshStandardMaterial map={tex.stuccoMap} color="#ede6d8" roughness={0.82} />
        </mesh>
        <mesh position={[0, 1.3, 0]} castShadow>
          <boxGeometry args={[1.28, 0.14, 1.38]} />
          <meshStandardMaterial color="#2a303a" roughness={0.62} />
        </mesh>
        <mesh position={[0.535, 0.72, 0]} rotation={[0, Math.PI / 2, 0]}>
          <planeGeometry args={[0.72, 0.44]} />
          <meshStandardMaterial
            color="#5a88b5"
            emissive="#ffcf82"
            emissiveIntensity={nightFactor * 1.4}
            roughness={0.14}
            metalness={0.5}
          />
        </mesh>
      </group>

      {/* Open raised boom barrier (pivot box mounted right beside west pillar so zero cars clip!) */}
      <group position={[-1.58, 0.56, 0.42]}>
        <mesh position={[0, -0.24, 0]}>
          <boxGeometry args={[0.14, 0.52, 0.14]} />
          <meshStandardMaterial color="#f5b731" roughness={0.4} />
        </mesh>
        <group rotation={[0, 0, 1.22]}>
          <mesh position={[0.68, 0, 0]} castShadow>
            <boxGeometry args={[1.36, 0.055, 0.055]} />
            <meshStandardMaterial color="#f5f5f5" roughness={0.45} />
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
 * Live-synced 3D KUBERA · PLOT STATUS Billboard standing cleanly south-east of Plot 63.
 * Support poles are now mounted PROPERLY BEHIND the steel backing frame (z = -0.34)
 * with horizontal mounting brackets so NOTHING blocks the front live status canvas!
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

  // Subtle clamped camera-facing yaw so it stays crisp while remaining cleanly anchored
  useFrame(() => {
    if (!groupRef.current) return;
    const dx = camera.position.x - groupRef.current.position.x;
    const dz = camera.position.z - groupRef.current.position.z;
    const rawYaw = Math.atan2(dx, dz);
    const clampedYaw = Math.max(-0.65, Math.min(0.65, rawYaw));
    groupRef.current.rotation.y += (clampedYaw - groupRef.current.rotation.y) * 0.08;
  });

  return (
    <group ref={groupRef} position={[5.6, 0, 31.6]}>
      {/* Twin steel support legs cleanly BEHIND the signboard frame (z = -0.38) */}
      {[-2.1, 2.1].map((x, i) => (
        <group key={i} position={[x, 0, -0.38]}>
          <mesh position={[0, 0.16, 0]} castShadow receiveShadow>
            <cylinderGeometry args={[0.32, 0.36, 0.32, 12]} />
            <meshStandardMaterial color="#8d9196" roughness={0.85} />
          </mesh>
          <mesh position={[0, 2.75, 0]} castShadow>
            <cylinderGeometry args={[0.13, 0.15, 5.2, 12]} />
            <meshStandardMaterial color="#4a5059" metalness={0.72} roughness={0.38} />
          </mesh>
          {/* Steel mounting struts connecting poles to rear of frame */}
          {[3.8, 5.6].map((by, j) => (
            <mesh key={j} position={[0, by, 0.16]}>
              <boxGeometry args={[0.2, 0.16, 0.28]} />
              <meshStandardMaterial color="#2a3038" metalness={0.7} roughness={0.4} />
            </mesh>
          ))}
        </group>
      ))}

      {/* Steel frame backing box */}
      <mesh position={[0, 4.95, -0.1]} castShadow>
        <boxGeometry args={[6.95, 4.68, 0.22]} />
        <meshStandardMaterial color="#1f242c" metalness={0.65} roughness={0.42} />
      </mesh>

      {/* Live canvas face (FRONT — 100% unobstructed!) */}
      <mesh position={[0, 4.95, 0.025]}>
        <planeGeometry args={[6.75, 4.48]} />
        <meshStandardMaterial
          map={texture}
          emissive="#ffffff"
          emissiveMap={texture}
          emissiveIntensity={0.04 + nightFactor * 0.62}
          roughness={0.42}
        />
      </mesh>

      {/* Top LED floodlight brackets */}
      {[-2.2, 0, 2.2].map((fx, i) => (
        <group key={i} position={[fx, 7.36, 0.38]}>
          <mesh position={[0, -0.05, -0.26]}>
            <boxGeometry args={[0.06, 0.06, 0.56]} />
            <meshStandardMaterial color="#323740" metalness={0.7} roughness={0.4} />
          </mesh>
          <mesh position={[0, 0, 0.02]} rotation={[0.45, 0, 0]}>
            <boxGeometry args={[0.38, 0.1, 0.2]} />
            <meshStandardMaterial
              color="#fff5dd"
              emissive="#ffe29e"
              emissiveIntensity={0.18 + nightFactor * 2.8}
              toneMapped={false}
            />
          </mesh>
        </group>
      ))}
    </group>
  );
}
