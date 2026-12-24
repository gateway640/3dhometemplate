"use client";

import { useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { KUBERA_PLOTS } from "@/data/kuberaLayout";
import {
  getEffectivePlotStatus,
  useKuberaStore,
} from "@/store/useKuberaStore";
import { getPlotLabelTexture, getTextureLibrary } from "./textures";
import { GuestHouseModel, UnderConstructionModel } from "./Structures";
import type { PlotDefinition, PlotStyle, ViewMode } from "@/types/plot";

// Featured vacant available plots displaying subtle real-world realtor "OPEN" sign stakes
const OPEN_STAKE_PLOTS = new Set(["29", "33", "37", "49", "59", "65", "68", "76", "81", "86"]);

// Sold corner plots where real buyers have started precast concrete boundary fencing posts!
const FENCED_SOLD_PLOTS = new Set(["1", "10", "24", "31", "56", "62", "63", "67", "78", "85"]);

function getStakePlacement(plot: PlotDefinition): { pos: [number, number]; rotY: number } {
  const [cx, cz] = plot.center;
  const f = plot.facing;
  if (f.includes("West")) {
    return { pos: [plot.bounds.minX + 0.34, cz + plot.bounds.depth * 0.2], rotY: -Math.PI / 2 };
  }
  if (f.includes("East")) {
    return { pos: [plot.bounds.maxX - 0.34, cz + plot.bounds.depth * 0.2], rotY: Math.PI / 2 };
  }
  if (f.includes("North")) {
    return { pos: [cx + plot.bounds.width * 0.2, plot.bounds.minZ + 0.34], rotY: Math.PI };
  }
  return { pos: [cx + plot.bounds.width * 0.2, plot.bounds.maxZ - 0.34], rotY: 0 };
}

/**
 * Low precast concrete demarcation fence posts around selected sold plots
 * (super authentic real-world Indian plotted-venture detail!).
 */
function BuyerFencePosts({ plot, topY }: { plot: PlotDefinition; topY: number }) {
  const { posts, rails } = useMemo(() => {
    const pList: Array<[number, number]> = [];
    const rList: Array<{ mid: [number, number]; len: number; rotY: number }> = [];
    const poly = plot.polygon;
    const [cx, cz] = plot.center;

    // Pull fence slightly inside plot boundary edge
    const inset = poly.map(([x, z]) => [
      x + (cx - x) * 0.055,
      z + (cz - z) * 0.055,
    ] as [number, number]);

    for (let i = 0; i < inset.length; i++) {
      const a = inset[i];
      const b = inset[(i + 1) % inset.length];
      const dx = b[0] - a[0];
      const dz = b[1] - a[1];
      const len = Math.hypot(dx, dz);
      const count = Math.max(1, Math.floor(len / 1.35));
      for (let k = 0; k < count; k++) {
        const t = k / count;
        pList.push([a[0] + dx * t, a[1] + dz * t]);
      }
      rList.push({
        mid: [(a[0] + b[0]) * 0.5, (a[1] + b[1]) * 0.5],
        len,
        rotY: -Math.atan2(dz, dx),
      });
    }
    return { posts: pList, rails: rList };
  }, [plot.polygon, plot.center]);

  return (
    <group>
      {posts.map(([px, pz], i) => (
        <mesh key={`fp${i}`} position={[px, topY + 0.16, pz]} castShadow>
          <boxGeometry args={[0.065, 0.32, 0.065]} />
          <meshStandardMaterial color="#d2cec4" roughness={0.9} />
        </mesh>
      ))}
      {rails.map((r, i) => (
        <group key={`fr${i}`} position={[r.mid[0], topY, r.mid[1]]} rotation={[0, r.rotY, 0]}>
          <mesh position={[0, 0.14, 0]}>
            <boxGeometry args={[r.len, 0.025, 0.025]} />
            <meshStandardMaterial color="#8c887e" roughness={0.7} />
          </mesh>
          <mesh position={[0, 0.25, 0]}>
            <boxGeometry args={[r.len, 0.022, 0.022]} />
            <meshStandardMaterial color="#70757c" metalness={0.55} roughness={0.45} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

/**
 * Raised thin demarcation curb ring along the exact plot polygon edge
 * so every real land parcel feels crisply surveyed and instantly status-readable!
 */
function DemarcationCurbRing({
  plot,
  topY,
  color,
  emissive = "#000000",
  emissiveIntensity = 0,
}: {
  plot: PlotDefinition;
  topY: number;
  color: string;
  emissive?: string;
  emissiveIntensity?: number;
}) {
  const geo = useMemo(() => {
    const pts = plot.polygon.map(([x, z]) => new THREE.Vector3(x, topY + 0.022, z));
    // Push segments slightly inward so curbs never overlap neighbors
    const [cx, cz] = plot.center;
    const insetPts = pts.map(
      (p) =>
        new THREE.Vector3(
          p.x + (cx - p.x) * 0.025,
          p.y,
          p.z + (cz - p.z) * 0.025
        )
    );
    const curve = new THREE.CatmullRomCurve3(insetPts, true, "catmullrom", 0.02);
    return new THREE.TubeGeometry(curve, Math.max(24, plot.polygon.length * 10), 0.042, 4, true);
  }, [plot.polygon, plot.center, topY]);

  return (
    <mesh geometry={geo} receiveShadow>
      <meshStandardMaterial
        color={color}
        roughness={0.62}
        emissive={emissive}
        emissiveIntensity={emissiveIntensity}
      />
    </mesh>
  );
}

function SinglePlotSlab({
  plot,
  isSelected,
  isHovered,
  isFilteredOut,
  isCompared,
  status,
  plotStyle,
  showLabels,
  viewMode,
  nightFactor,
  flipLabelsRef,
  onSelect,
  onHover,
}: {
  plot: PlotDefinition;
  isSelected: boolean;
  isHovered: boolean;
  isFilteredOut: boolean;
  isCompared: boolean;
  status: "available" | "sold";
  plotStyle: PlotStyle;
  showLabels: boolean;
  viewMode: ViewMode;
  nightFactor: number;
  flipLabelsRef: React.MutableRefObject<boolean>;
  onSelect: (id: string) => void;
  onHover: (id: string | null) => void;
}) {
  const tex = useMemo(() => getTextureLibrary(), []);
  const groupRef = useRef<THREE.Group>(null);
  const labelRef = useRef<THREE.Mesh>(null);
  const beaconRef = useRef<THREE.Mesh>(null);

  const isRealLand = plotStyle === "real_land";
  const hasBuiltStructure = plot.structure !== "none";

  // Beveled extruded plot slab geometry + crisp perimeter stroke
  const { extrudeGeo, edgeGeo } = useMemo(() => {
    const shape = new THREE.Shape();
    plot.polygon.forEach(([x, z], i) => {
      if (i === 0) shape.moveTo(x, -z);
      else shape.lineTo(x, -z);
    });
    shape.closePath();

    const geo = new THREE.ExtrudeGeometry(shape, {
      depth: 0.24,
      bevelEnabled: true,
      bevelThickness: 0.028,
      bevelSize: 0.028,
      bevelSegments: 2,
    });
    geo.rotateX(-Math.PI / 2);

    const pts = [...plot.polygon, plot.polygon[0]].map(
      ([x, z]) => new THREE.Vector3(x, 0.276, z)
    );
    const eGeo = new THREE.BufferGeometry().setFromPoints(pts);

    return { extrudeGeo: geo, edgeGeo: eGeo };
  }, [plot.polygon]);

  const labelTex = useMemo(
    () => getPlotLabelTexture(plot.id, isSelected, status, plotStyle, isFilteredOut),
    [plot.id, isSelected, status, plotStyle, isFilteredOut]
  );

  // Subtle natural height variation in Real Land mode + tactile selection/filter lift
  const naturalMicroOffset = useMemo(() => {
    if (!isRealLand || hasBuiltStructure) return 0;
    return ((plot.numericOrder * 17) % 5) * 0.004;
  }, [isRealLand, hasBuiltStructure, plot.numericOrder]);

  const targetY = isSelected
    ? 0.22
    : isHovered && !isFilteredOut
      ? 0.13
      : isFilteredOut
        ? -0.09
        : status === "available"
          ? 0.075 + naturalMicroOffset
          : 0.055 + naturalMicroOffset;

  const currentY = useRef(targetY);

  useFrame(({ clock }) => {
    if (groupRef.current) {
      currentY.current += (targetY - currentY.current) * 0.16;
      groupRef.current.position.y = currentY.current;
    }
    if (labelRef.current) {
      const targetRot = viewMode === "top" ? 0 : flipLabelsRef.current ? Math.PI : 0;
      labelRef.current.rotation.z = targetRot;
    }
    if (beaconRef.current && isSelected) {
      const pulse = 1 + Math.sin(clock.elapsedTime * 3.4) * 0.14;
      beaconRef.current.scale.set(pulse, pulse, 1);
    }
  });

  // Choose Real Land (authentic soil & grass turf!) OR classic Color Coded maps
  const surfaceMap = isRealLand
    ? isSelected
      ? tex.landSelectedMap
      : isFilteredOut
        ? tex.landDimMap
        : hasBuiltStructure
          ? tex.concreteMap
          : status === "available"
            ? tex.landAvailableMap
            : tex.landSoldMap
    : isSelected
      ? tex.plotSelectedMap
      : isFilteredOut
        ? tex.plotDimMap
        : status === "available"
          ? tex.plotAvailableMap
          : tex.plotSoldMap;

  // Natural subtle per-plot tonal variation so neighboring plots feel like distinct real parcels of land!
  const landTint = useMemo(() => {
    if (isSelected) return "#ffd54f";
    if (isFilteredOut) return "#d2cfc6";
    if (hasBuiltStructure && isRealLand) return "#b8b2a6"; // crisp natural concrete plinth skirt!
    if (isRealLand) {
      const h = (plot.numericOrder * 31) % 7;
      if (status === "available") {
        const shades = ["#f2faeb", "#e4f2d9", "#ebf7e1", "#daecd0", "#f4f9ec", "#e2f0d6", "#eef6e4"];
        return isHovered ? "#d6ffcf" : shades[h];
      }
      const earthShades = ["#f5ece4", "#ebd9cc", "#f2e4d8", "#e5d0c0", "#f7ece2", "#e8d5c7", "#efe0d3"];
      return isHovered ? "#ffe2cc" : earthShades[h];
    }
    return status === "available"
      ? isHovered
        ? "#6ee093"
        : "#5ac47e"
      : isHovered
        ? "#f56663"
        : "#e24744";
  }, [isSelected, isFilteredOut, hasBuiltStructure, isRealLand, status, isHovered, plot.numericOrder]);

  const curbColor = isSelected
    ? "#fbbf24"
    : isCompared
      ? "#38bdf8"
      : isFilteredOut
        ? "#a8a69e"
        : status === "available"
          ? "#22c55e"
          : "#d94f43";

  const outlineColor = isSelected
    ? "#fff8d6"
    : isCompared
      ? "#38bdf8"
      : isHovered
        ? "#fde68a"
        : isRealLand
          ? status === "available"
            ? "#1e6e3e"
            : "#6b3828"
          : "#21252d";

  const lScale = plot.labelScale ?? 0.85;
  const hideLabelUnderStructure =
    viewMode === "3d" &&
    (plot.structure === "guest_house" || plot.structure === "under_construction");

  const slabTopY = 0.27;
  const stake = useMemo(() => getStakePlacement(plot), [plot]);

  return (
    <group ref={groupRef}>
      {/* Extruded Beveled Plot Land Parcel */}
      <mesh
        geometry={extrudeGeo}
        castShadow
        receiveShadow
        onClick={(e) => {
          e.stopPropagation();
          onSelect(plot.id);
        }}
        onPointerOver={(e) => {
          e.stopPropagation();
          onHover(plot.id);
          document.body.style.cursor = "pointer";
        }}
        onPointerOut={(e) => {
          e.stopPropagation();
          onHover(null);
          document.body.style.cursor = "auto";
        }}
      >
        <meshStandardMaterial
          map={surfaceMap}
          bumpMap={isRealLand ? tex.landSurfaceBump : tex.plotSurfaceBump}
          bumpScale={isRealLand ? 0.048 : 0.014}
          color={landTint}
          roughness={isSelected ? 0.42 : isRealLand ? 0.94 : 0.56}
          metalness={isSelected ? 0.08 : 0.02}
          emissive={isSelected ? "#f59e0b" : isHovered && !isFilteredOut ? curbColor : "#000000"}
          emissiveIntensity={
            isSelected
              ? 0.24 + nightFactor * 0.22
              : isHovered && !isFilteredOut
                ? 0.14
                : nightFactor * (isRealLand ? 0.025 : status === "available" ? 0.09 : 0.05)
          }
        />
      </mesh>

      {/* Crisp Survey Perimeter Stroke */}
      <lineLoop geometry={edgeGeo}>
        <lineBasicMaterial color={outlineColor} />
      </lineLoop>

      {/* Raised Color-Coded Demarcation Curb in Real Land mode (makes land status instantly crystal clear!) */}
      {isRealLand && !hasBuiltStructure && (
        <DemarcationCurbRing
          plot={plot}
          topY={slabTopY}
          color={curbColor}
          emissive={isSelected ? "#f59e0b" : status === "available" && nightFactor > 0.15 ? "#22c55e" : "#000000"}
          emissiveIntensity={isSelected ? 0.45 : nightFactor * 0.22}
        />
      )}

      {/* White FMB Survey Corner Boundary Stones with painted green/red/gold top caps */}
      {!isFilteredOut && (isRealLand || status === "available" || isSelected || isCompared) &&
        plot.polygon.map(([px, pz], i) => {
          const ix = px + (plot.center[0] - px) * 0.08;
          const iz = pz + (plot.center[1] - pz) * 0.08;
          return (
            <group key={i} position={[ix, slabTopY + 0.045, iz]}>
              <mesh castShadow>
                <boxGeometry args={[0.11, 0.1, 0.11]} />
                <meshStandardMaterial color="#f2f1ec" roughness={0.78} />
              </mesh>
              <mesh position={[0, 0.055, 0]}>
                <boxGeometry args={[0.114, 0.024, 0.114]} />
                <meshStandardMaterial color={curbColor} roughness={0.5} />
              </mesh>
            </group>
          );
        })}

      {/* Featured Open Plots: Subtle Real-Estate "OPEN" Sign Stake on road edge */}
      {isRealLand && !isFilteredOut && !hasBuiltStructure && status === "available" && OPEN_STAKE_PLOTS.has(plot.id) && (
        <group position={[stake.pos[0], slabTopY, stake.pos[1]]} rotation={[0, stake.rotY, 0]}>
          <mesh position={[0, 0.22, 0]} castShadow>
            <cylinderGeometry args={[0.02, 0.02, 0.44, 6]} />
            <meshStandardMaterial color="#6b4e32" roughness={0.88} />
          </mesh>
          <mesh position={[0, 0.4, 0.025]} castShadow>
            <boxGeometry args={[0.42, 0.21, 0.032]} />
            <meshStandardMaterial map={tex.openStakeMap} roughness={0.48} />
          </mesh>
        </group>
      )}

      {/* Selected Sold Corner Plots: Buyer Precast Concrete Boundary Posts & Rails */}
      {isRealLand && !isFilteredOut && !hasBuiltStructure && status === "sold" && FENCED_SOLD_PLOTS.has(plot.id) && (
        <BuyerFencePosts plot={plot} topY={slabTopY} />
      )}

      {/* Pulsing golden selection beacon ring */}
      {isSelected && (
        <mesh
          ref={beaconRef}
          position={[plot.center[0], slabTopY + 0.038, plot.center[1]]}
          rotation={[-Math.PI / 2, 0, 0]}
        >
          <ringGeometry
            args={[
              Math.min(plot.bounds.width, plot.bounds.depth) * 0.36,
              Math.min(plot.bounds.width, plot.bounds.depth) * 0.44,
              32,
            ]}
          />
          <meshBasicMaterial
            color="#fff7c2"
            transparent
            opacity={0.9}
            depthWrite={false}
          />
        </mesh>
      )}

      {/* Ultra-Crisp 512×320 Auto-Orienting Plot Number Badge (NEVER upside-down!) */}
      {showLabels && !hideLabelUnderStructure && (
        <mesh
          ref={labelRef}
          position={[
            plot.center[0],
            viewMode === "top" && hasBuiltStructure
              ? slabTopY + 3.0
              : slabTopY + 0.034,
            plot.center[1],
          ]}
          rotation={[-Math.PI / 2, 0, 0]}
          renderOrder={viewMode === "top" && hasBuiltStructure ? 5 : 2}
        >
          <planeGeometry args={[lScale * (isRealLand ? 2.0 : 1.95), lScale * (isRealLand ? 1.25 : 1.22)]} />
          <meshBasicMaterial
            map={labelTex}
            transparent
            depthWrite={false}
            polygonOffset
            polygonOffsetFactor={-1}
          />
        </mesh>
      )}

      {/* Built & Under-Construction Structures */}
      {plot.structure === "guest_house" && (
        <GuestHouseModel
          plot={plot}
          topY={slabTopY}
          nightFactor={nightFactor}
          showBanner={viewMode === "3d"}
        />
      )}
      {plot.structure === "under_construction" && (
        <UnderConstructionModel
          plot={plot}
          topY={slabTopY}
          showBanner={viewMode === "3d"}
        />
      )}
    </group>
  );
}

export function PlotsLayer({ nightFactor }: { nightFactor: number }) {
  const { camera } = useThree();
  const statuses = useKuberaStore((s) => s.statuses);
  const localOverrides = useKuberaStore((s) => s.localOverrides);
  const selectedPlotId = useKuberaStore((s) => s.selectedPlotId);
  const hoveredPlotId = useKuberaStore((s) => s.hoveredPlotId);
  const comparedPlotIds = useKuberaStore((s) => s.comparedPlotIds);
  const filterMode = useKuberaStore((s) => s.filterMode);
  const facingFilter = useKuberaStore((s) => s.facingFilter);
  const phaseFilter = useKuberaStore((s) => s.phaseFilter);
  const plotStyle = useKuberaStore((s) => s.plotStyle);
  const showLabels = useKuberaStore((s) => s.showLabels);
  const viewMode = useKuberaStore((s) => s.viewMode);
  const selectPlot = useKuberaStore((s) => s.selectPlot);
  const setHoveredPlot = useKuberaStore((s) => s.setHoveredPlot);

  const flipLabelsRef = useRef(false);
  useFrame(() => {
    const relZ = camera.position.z - -1.5;
    if (!flipLabelsRef.current && relZ < -6) flipLabelsRef.current = true;
    else if (flipLabelsRef.current && relZ > 6) flipLabelsRef.current = false;
  });

  return (
    <group name="kubera-plots">
      {KUBERA_PLOTS.map((plot) => {
        const status = getEffectivePlotStatus(plot.id, statuses, localOverrides);
        const matchesStatus = filterMode === "all" || filterMode === status;
        const matchesPhase = phaseFilter === "all" || plot.phase === phaseFilter;
        const matchesFacing =
          facingFilter === "all"
            ? true
            : facingFilter === "Corner"
              ? plot.kind === "Corner"
              : plot.facing.includes(facingFilter);

        const isFilteredOut = !(matchesStatus && matchesPhase && matchesFacing);

        return (
          <SinglePlotSlab
            key={plot.id}
            plot={plot}
            status={status}
            plotStyle={plotStyle}
            isSelected={selectedPlotId === plot.id}
            isHovered={hoveredPlotId === plot.id}
            isCompared={comparedPlotIds.includes(plot.id)}
            isFilteredOut={isFilteredOut}
            showLabels={showLabels}
            viewMode={viewMode}
            nightFactor={nightFactor}
            flipLabelsRef={flipLabelsRef}
            onSelect={(id) => selectPlot(id, true)}
            onHover={setHoveredPlot}
          />
        );
      })}
    </group>
  );
}
