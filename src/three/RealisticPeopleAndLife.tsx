"use client";

import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";

interface PersonProps {
  position: [number, number, number];
  rotationY?: number;
  shirtColor: string;
  pantsColor: string;
  skinColor?: string;
  helmetColor?: string;
  hairColor?: string;
  isVest?: boolean;
  isSaree?: boolean;
  role?: "idle" | "inspect" | "shovel" | "carry" | "guard";
  phase?: number;
}

/**
 * Proportionally accurate adult human figure (height ≈ 0.56 scene units = 5'7" at 1u = 10ft!)
 * matching real-world scale beside our sculpted SUVs (0.58h), doors (0.96h), and portico columns (1.24h).
 * Includes articulated torso, head, hair/cap/hard hat, high-vis safety vest, arms, legs & role animation!
 */
export function RealisticPerson({
  position,
  rotationY = 0,
  shirtColor,
  pantsColor,
  skinColor = "#b87d56",
  helmetColor,
  hairColor = "#1f1814",
  isVest = false,
  isSaree = false,
  role = "idle",
  phase = 0,
}: PersonProps) {
  const rootRef = useRef<THREE.Group>(null);
  const leftArmRef = useRef<THREE.Group>(null);
  const rightArmRef = useRef<THREE.Group>(null);
  const headRef = useRef<THREE.Group>(null);

  useFrame(({ clock }) => {
    const t = clock.elapsedTime + phase;
    if (role === "shovel") {
      if (rightArmRef.current) rightArmRef.current.rotation.x = -0.75 + Math.sin(t * 3.1) * 0.48;
      if (leftArmRef.current) leftArmRef.current.rotation.x = -0.55 + Math.sin(t * 3.1) * 0.35;
      if (rootRef.current) rootRef.current.rotation.x = 0.14 + Math.sin(t * 3.1) * 0.08;
    } else if (role === "carry") {
      if (leftArmRef.current) leftArmRef.current.rotation.x = -2.45;
      if (rightArmRef.current) rightArmRef.current.rotation.x = -2.45;
    } else if (role === "inspect") {
      if (rightArmRef.current) rightArmRef.current.rotation.x = -0.95;
      if (leftArmRef.current) leftArmRef.current.rotation.x = -0.65;
      if (headRef.current) headRef.current.rotation.y = Math.sin(t * 0.85) * 0.28;
    } else {
      // Gentle natural breathing & head look-around
      if (headRef.current) headRef.current.rotation.y = Math.sin(t * 0.65) * 0.18;
      if (rightArmRef.current && role === "guard") {
        rightArmRef.current.rotation.x = -0.15 + Math.sin(t * 0.9) * 0.05;
      }
    }
  });

  return (
    <group ref={rootRef} position={position} rotation={[0, rotationY, 0]}>
      {/* Legs / Saree lower drape */}
      {isSaree ? (
        <mesh position={[0, 0.17, 0]} castShadow>
          <cylinderGeometry args={[0.058, 0.085, 0.32, 8]} />
          <meshStandardMaterial color={shirtColor} roughness={0.78} />
        </mesh>
      ) : (
        <>
          {[-0.036, 0.036].map((lx, i) => (
            <group key={i} position={[lx, 0.14, 0]}>
              <mesh castShadow>
                <cylinderGeometry args={[0.025, 0.021, 0.26, 7]} />
                <meshStandardMaterial color={pantsColor} roughness={0.86} />
              </mesh>
              {/* Shoes */}
              <mesh position={[0, -0.13, 0.015]}>
                <boxGeometry args={[0.044, 0.026, 0.075]} />
                <meshStandardMaterial color="#1f1f22" roughness={0.75} />
              </mesh>
            </group>
          ))}
        </>
      )}

      {/* Torso */}
      <mesh position={[0, 0.36, 0]} castShadow>
        <boxGeometry args={[0.135, 0.19, 0.082]} />
        <meshStandardMaterial color={shirtColor} roughness={0.78} />
      </mesh>
      {/* High-vis construction safety vest with silver reflective bands */}
      {isVest && (
        <group position={[0, 0.36, 0]}>
          <mesh>
            <boxGeometry args={[0.142, 0.165, 0.088]} />
            <meshStandardMaterial color="#ff6b00" roughness={0.55} />
          </mesh>
          <mesh position={[0, -0.02, 0]}>
            <boxGeometry args={[0.146, 0.02, 0.092]} />
            <meshStandardMaterial color="#e5edf5" metalness={0.5} roughness={0.25} />
          </mesh>
        </group>
      )}

      {/* Articulated Left & Right Arms */}
      <group ref={leftArmRef} position={[-0.086, 0.435, 0]}>
        <mesh position={[0, -0.095, 0]} castShadow>
          <cylinderGeometry args={[0.02, 0.018, 0.19, 6]} />
          <meshStandardMaterial color={shirtColor} roughness={0.8} />
        </mesh>
        <mesh position={[0, -0.195, 0]}>
          <sphereGeometry args={[0.02, 6, 6]} />
          <meshStandardMaterial color={skinColor} roughness={0.72} />
        </mesh>
      </group>
      <group ref={rightArmRef} position={[0.086, 0.435, 0]}>
        <mesh position={[0, -0.095, 0]} castShadow>
          <cylinderGeometry args={[0.02, 0.018, 0.19, 6]} />
          <meshStandardMaterial color={shirtColor} roughness={0.8} />
        </mesh>
        <mesh position={[0, -0.195, 0]}>
          <sphereGeometry args={[0.02, 6, 6]} />
          <meshStandardMaterial color={skinColor} roughness={0.72} />
        </mesh>
        {/* Role props */}
        {role === "inspect" && (
          <mesh position={[0, -0.16, 0.075]} rotation={[0.45, 0, 0]}>
            <boxGeometry args={[0.11, 0.012, 0.14]} />
            <meshStandardMaterial color="#f1f5f9" roughness={0.6} />
          </mesh>
        )}
        {role === "shovel" && (
          <mesh position={[0, -0.18, 0.1]} rotation={[0.9, 0, 0]}>
            <cylinderGeometry args={[0.009, 0.009, 0.34, 5]} />
            <meshStandardMaterial color="#7a5430" roughness={0.85} />
          </mesh>
        )}
      </group>

      {/* Head + Hair / Hard Hat with Brim */}
      <group ref={headRef} position={[0, 0.515, 0]}>
        <mesh castShadow>
          <sphereGeometry args={[0.056, 10, 10]} />
          <meshStandardMaterial color={skinColor} roughness={0.68} />
        </mesh>
        {helmetColor ? (
          <group position={[0, 0.022, 0]}>
            <mesh>
              <sphereGeometry args={[0.062, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.58]} />
              <meshStandardMaterial color={helmetColor} roughness={0.32} />
            </mesh>
            <mesh position={[0, -0.004, 0.012]} rotation={[0.06, 0, 0]}>
              <cylinderGeometry args={[0.072, 0.074, 0.012, 10]} />
              <meshStandardMaterial color={helmetColor} roughness={0.35} />
            </mesh>
          </group>
        ) : (
          <mesh position={[0, 0.02, -0.008]}>
            <sphereGeometry args={[0.059, 8, 8, 0, Math.PI * 2, 0, Math.PI * 0.55]} />
            <meshStandardMaterial color={hairColor} roughness={0.85} />
          </mesh>
        )}

        {/* Mortar / brick headpan carried by construction worker */}
        {role === "carry" && (
          <group position={[0, 0.075, 0]}>
            <mesh castShadow>
              <cylinderGeometry args={[0.095, 0.065, 0.045, 10]} />
              <meshStandardMaterial color="#2f353d" metalness={0.5} roughness={0.5} />
            </mesh>
            <mesh position={[0, 0.026, 0]}>
              <sphereGeometry args={[0.065, 8, 6, 0, Math.PI * 2, 0, Math.PI * 0.5]} />
              <meshStandardMaterial color="#b59d78" roughness={0.95} />
            </mesh>
          </group>
        )}
      </group>
    </group>
  );
}

/**
 * Walking pedestrian strolling back and forth naturally along paved roads / sidewalks.
 */
function WalkingPedestrian({
  a,
  b,
  speed = 0.25,
  shirtColor,
  pantsColor,
  isSaree = false,
  helmetColor,
  isVest = false,
  phase = 0,
}: {
  a: [number, number, number];
  b: [number, number, number];
  speed?: number;
  shirtColor: string;
  pantsColor: string;
  isSaree?: boolean;
  helmetColor?: string;
  isVest?: boolean;
  phase?: number;
}) {
  const ref = useRef<THREE.Group>(null);
  const start = useMemo(() => new THREE.Vector3(...a), [a]);
  const end = useMemo(() => new THREE.Vector3(...b), [b]);

  useFrame(({ clock }) => {
    if (!ref.current) return;
    const raw = (clock.elapsedTime * speed + phase) % 2;
    const t = raw <= 1 ? raw : 2 - raw;
    const goingForward = raw <= 1;
    ref.current.position.lerpVectors(start, end, t);
    // Natural walking bob
    ref.current.position.y += Math.abs(Math.sin(clock.elapsedTime * 7.5 + phase)) * 0.015;
    const target = goingForward ? end : start;
    ref.current.lookAt(target.x, ref.current.position.y, target.z);
  });

  return (
    <group ref={ref}>
      <RealisticPerson
        position={[0, 0, 0]}
        shirtColor={shirtColor}
        pantsColor={pantsColor}
        isSaree={isSaree}
        helmetColor={helmetColor}
        isVest={isVest}
        role={isVest ? "carry" : "idle"}
        phase={phase}
      />
    </group>
  );
}

/**
 * Soaring distant flock of birds gliding peacefully high against the real-time sky dome!
 */
function SoaringBird({
  center,
  radius,
  speed,
  phase,
}: {
  center: [number, number, number];
  radius: number;
  speed: number;
  phase: number;
}) {
  const grp = useRef<THREE.Group>(null);
  const lWing = useRef<THREE.Mesh>(null);
  const rWing = useRef<THREE.Mesh>(null);

  useFrame(({ clock }) => {
    const t = clock.elapsedTime * speed + phase;
    if (grp.current) {
      grp.current.position.set(
        center[0] + Math.cos(t) * radius,
        center[1] + Math.sin(t * 2.1) * 0.9,
        center[2] + Math.sin(t) * radius
      );
      grp.current.rotation.y = -t;
    }
    const flap = Math.sin(clock.elapsedTime * 7.2 + phase * 3) * 0.45;
    if (lWing.current) lWing.current.rotation.z = flap;
    if (rWing.current) rWing.current.rotation.z = -flap;
  });

  return (
    <group ref={grp}>
      <mesh ref={lWing} position={[-0.22, 0, 0]}>
        <boxGeometry args={[0.42, 0.025, 0.14]} />
        <meshBasicMaterial color="#1f252e" />
      </mesh>
      <mesh ref={rWing} position={[0.22, 0, 0]}>
        <boxGeometry args={[0.42, 0.025, 0.14]} />
        <meshBasicMaterial color="#1f252e" />
      </mesh>
    </group>
  );
}

/**
 * Brings Kubera to life with real-world pedestrians, security guard, and soaring sky birds!
 */
export function LivingCommunity() {
  return (
    <group>
      {/* Alert Security Guard standing beside the Entrance Arch Gatehouse */}
      <RealisticPerson
        position={[-4.55, 0.06, 26.8]}
        rotationY={0.35}
        shirtColor="#b89f6b"
        pantsColor="#5e5136"
        helmetColor="#3f3624"
        role="guard"
        phase={0.4}
      />
      {/* Resident greeting / visitor couple strolling inside Entrance Avenue */}
      <WalkingPedestrian
        a={[-3.75, 0.08, 22.8]}
        b={[-3.75, 0.08, 13.5]}
        speed={0.07}
        shirtColor="#2563eb"
        pantsColor="#1e293b"
        phase={0.1}
      />
      <WalkingPedestrian
        a={[-1.32, 0.08, 11.2]}
        b={[-1.32, 0.08, 19.8]}
        speed={0.065}
        shirtColor="#d946ef"
        pantsColor="#374151"
        isSaree
        phase={1.3}
      />
      {/* Strolling residents along Cross Road near Guest House */}
      <WalkingPedestrian
        a={[2.0, 0.08, 4.3]}
        b={[11.2, 0.08, 4.3]}
        speed={0.075}
        shirtColor="#f8fafc"
        pantsColor="#334155"
        phase={2.2}
      />
      {/* Distant peaceful flock of birds gliding high over the NE river valley */}
      <SoaringBird center={[-4, 18, -18]} radius={26} speed={0.14} phase={0} />
      <SoaringBird center={[-1, 18.6, -15]} radius={25} speed={0.14} phase={0.12} />
      <SoaringBird center={[-7, 17.5, -20]} radius={27} speed={0.14} phase={0.22} />
      <SoaringBird center={[2, 19.1, -17]} radius={24} speed={0.14} phase={0.34} />
      <SoaringBird center={[6, 20.0, -14]} radius={28} speed={0.14} phase={0.44} />
    </group>
  );
}
