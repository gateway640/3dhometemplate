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
import type { PlotDefinition, ViewMode } from "@/types/plot";

function SinglePlotSlab({
  plot,
  isSelected,
  isHovered,
  isFilteredOut,
  isCompared,
  status,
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

  // Beveled extruded plot slab geometry + crisp dark perimeter stroke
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
    () => getPlotLabelTexture(plot.id, isSelected),
    [plot.id, isSelected]
  );

  // Target Y elevation for crisp tactile filtering / hover / selection pop!
  const targetY = isSelected
    ? 0.24
    : isHovered && !isFilteredOut
      ? 0.14
      : isFilteredOut
        ? -0.09
        : status === "available"
          ? 0.09
          : 0.05;

  const currentY = useRef(targetY);

  useFrame(({ clock }) => {
    if (groupRef.current) {
      currentY.current += (targetY - currentY.current) * 0.16;
      groupRef.current.position.y = currentY.current;
    }
    // Keep plot labels NEVER upside-down when orbiting behind the layout!
    if (labelRef.current) {
      const targetRot = viewMode === "top" ? 0 : flipLabelsRef.current ? Math.PI : 0;
      labelRef.current.rotation.z = targetRot;
    }
    if (beaconRef.current && isSelected) {
      const pulse = 1 + Math.sin(clock.elapsedTime * 3.4) * 0.14;
      beaconRef.current.scale.set(pulse, pulse, 1);
    }
  });

  // Crisp PBR surface map & tint
  const surfaceMap = isSelected
    ? tex.plotSelectedMap
    : isFilteredOut
      ? tex.plotDimMap
      : status === "available"
        ? tex.plotAvailableMap
        : tex.plotSoldMap;

  const baseColor = isSelected
    ? "#fbbf24"
    : isFilteredOut
      ? "#d5d6d2"
      : status === "available"
        ? isHovered
          ? "#7ae59d"
          : "#62ca85"
        : isHovered
          ? "#f56c69"
          : "#ea5653";

  const outlineColor = isSelected
    ? "#fff8d6"
    : isCompared
      ? "#38bdf8"
      : isHovered
        ? "#fde68a"
        : "#21252d";

  const lScale = plot.labelScale ?? 0.85;
  const hideLabelUnderStructure =
    viewMode === "3d" &&
    (plot.structure === "guest_house" || plot.structure === "under_construction");

  const slabTopY = 0.27;

  return (
    <group ref={groupRef}>
      {/* Extruded Beveled Plot Slab */}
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
          bumpMap={tex.plotSurfaceBump}
          bumpScale={0.014}
          color={baseColor}
          roughness={isSelected ? 0.42 : 0.62}
          metalness={isSelected ? 0.08 : 0.02}
          emissive={isSelected ? "#f59e0b" : isHovered && !isFilteredOut ? baseColor : "#000000"}
          emissiveIntensity={
            isSelected
              ? 0.28 + nightFactor * 0.25
              : isHovered && !isFilteredOut
                ? 0.12
                : nightFactor * (status === "available" ? 0.09 : 0.05)
          }
        />
      </mesh>

      {/* Crisp Dark / Golden Highlight Perimeter Edge */}
      <lineLoop geometry={edgeGeo}>
        <lineBasicMaterial color={outlineColor} />
      </lineLoop>

      {/* Survey Corner Boundary Stones on available / selected / compared plots */}
      {!isFilteredOut && (status === "available" || isSelected || isCompared) &&
        plot.polygon.map(([px, pz], i) => {
          // Push pegs slightly inward toward centroid so they sit neatly on the slab corners
          const ix = px + (plot.center[0] - px) * 0.08;
          const iz = pz + (plot.center[1] - pz) * 0.08;
          return (
            <mesh key={i} position={[ix, slabTopY + 0.04, iz]}>
              <boxGeometry args={[0.1, 0.08, 0.1]} />
              <meshStandardMaterial
                color={isSelected ? "#fff8dc" : isCompared ? "#38bdf8" : "#f8fafc"}
                roughness={0.5}
              />
            </mesh>
          );
        })}

      {/* Pulsing golden selection beacon ring + subtle spotlight glow */}
      {isSelected && (
        <mesh
          ref={beaconRef}
          position={[plot.center[0], slabTopY + 0.03, plot.center[1]]}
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
            opacity={0.85}
            depthWrite={false}
          />
        </mesh>
      )}

      {/* High-DPI Auto-Orienting Plot Number Decal (never upside-down; visible even on built plots in 2D!) */}
      {showLabels && !hideLabelUnderStructure && (
        <mesh
          ref={labelRef}
          position={[
            plot.center[0],
            viewMode === "top" && plot.structure !== "none"
              ? slabTopY + 3.0
              : slabTopY + 0.025,
            plot.center[1],
          ]}
          rotation={[-Math.PI / 2, 0, 0]}
          renderOrder={viewMode === "top" && plot.structure !== "none" ? 5 : 1}
        >
          <planeGeometry args={[lScale * 1.95, lScale * 1.22]} />
          <meshBasicMaterial
            map={labelTex}
            transparent
            depthWrite={false}
            polygonOffset
            polygonOffsetFactor={-1}
          />
        </mesh>
      )}

      {/* Structures anchored cleanly onto the animated plot slab! */}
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
  const showLabels = useKuberaStore((s) => s.showLabels);
  const viewMode = useKuberaStore((s) => s.viewMode);
  const selectPlot = useKuberaStore((s) => s.selectPlot);
  const setHoveredPlot = useKuberaStore((s) => s.setHoveredPlot);

  // Hysteresis flip flag: flips plot labels 180° only when orbiting clearly north of layout center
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
        const matchesStatus =
          filterMode === "all" || filterMode === status;
        const matchesPhase =
          phaseFilter === "all" || plot.phase === phaseFilter;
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
