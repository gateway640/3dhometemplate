"use client";

import { COUNTRYSIDE_TREES, ROADSIDE_TREES } from "@/data/kuberaLayout";
import {
  RealisticBroadleafForest,
  RealisticPalmGroves,
  RiverbankNature,
} from "./RealisticTreesAndFoliage";
import {
  RealisticStreetLamps,
  RealisticTraffic,
} from "./RealisticVehiclesAndLamps";
import type { GroundStyle } from "@/types/plot";

/**
 * Orchestrates all photorealistic botanical foliage, curved coconut palms,
 * riverbank reeds/boulders, solar-ready LED streetlamps, and sculpted vehicles.
 */
export function EnvironmentProps({
  showTreesAndPoles,
  showTraffic,
  groundStyle,
  nightFactor,
}: {
  showTreesAndPoles: boolean;
  showTraffic: boolean;
  groundStyle: GroundStyle;
  nightFactor: number;
}) {
  return (
    <group>
      {/* Rolling countryside groves, palms & riverbank reeds/boulders */}
      {groundStyle === "countryside" && (
        <>
          <RealisticBroadleafForest trees={COUNTRYSIDE_TREES} />
          <RealisticPalmGroves trees={COUNTRYSIDE_TREES} />
          <RiverbankNature />
        </>
      )}

      {/* Toggleable roadside botanical avenue trees (with concrete pit kerbs!) & solar LED streetlamps */}
      {showTreesAndPoles && (
        <>
          <RealisticBroadleafForest trees={ROADSIDE_TREES} showCurbPits />
          <RealisticPalmGroves trees={ROADSIDE_TREES} />
          <RealisticStreetLamps nightFactor={nightFactor} />
        </>
      )}

      {/* Independently toggleable sculpted clearcoat traffic */}
      {showTraffic && <RealisticTraffic nightFactor={nightFactor} />}
    </group>
  );
}
