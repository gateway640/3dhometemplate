"use client";

import { useEffect, useMemo, useRef } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Environment, Lightformer, OrbitControls } from "@react-three/drei";
import * as THREE from "three";
import type { OrbitControls as OrbitControlsImpl } from "three-stdlib";
import { KUBERA_PLOTS, PLOT_MAP } from "@/data/kuberaLayout";
import {
  getEffectivePlotStatus,
  useKuberaStore,
} from "@/store/useKuberaStore";
import { computeLightingState } from "./lightingConfig";
import { SkyDome, TerrainAndWater } from "./SkyAndTerrain";
import { RoadsAndCurbs } from "./RoadsAndCurbs";
import { EnvironmentProps } from "./TreesLampsTraffic";
import { PlotsLayer } from "./PlotsMesh";
import { EntranceArch, LiveStatusBillboard } from "./EntranceAndBillboard";
import {
  HighMastLightTower,
  HighTensionTransmissionLine,
  OverheadWaterTankTower,
  SurroundingVillageContext,
  TelecomCellTower,
} from "./RealisticTowersAndContext";
import { LivingCommunity } from "./RealisticPeopleAndLife";
import { RoadMicroDetails } from "./RoadMicroDetails";

/**
 * Dynamically computes the exact aspect-aware camera position & target so the ENTIRE
 * Kubera layout (Plot 64 spire → Entrance Arch & Billboard, Named Parcel & Water Tower → East Canal & Plot 62)
 * fits cleanly inside ANY screen aspect ratio (laptop 1280×720, 1440×900, ultrawide, or mobile!)
 * with generous breathing room for the TopBar and bottom pill!
 */
function computeFitCamera(mode: "hero" | "top", width: number, height: number, fovDeg = 38) {
  const aspect = Math.max(0.5, width / Math.max(1, height));
  const vFov = (fovDeg * Math.PI) / 180;
  const hFov = 2 * Math.atan(Math.tan(vFov / 2) * aspect);

  // Full bounding box with safe padding (accounts for TopBar, Legend, Water Tower & Billboard)
  const boxW = mode === "top" ? 84 : 96;
  const boxH = mode === "top" ? 88 : 94;

  const distV = (boxH * 0.5) / Math.tan(vFov / 2);
  const distH = (boxW * 0.5) / Math.tan(hFov / 2);
  const dist = Math.max(distV, distH);

  if (mode === "top") {
    return {
      target: new THREE.Vector3(-9.0, 0, -2.5),
      pos: new THREE.Vector3(-9.0, dist * 1.06, -2.49),
    };
  }
  const elev = 0.66; // ~38° crisp drone overview framing all edges cleanly
  return {
    target: new THREE.Vector3(-9.0, 0, 1.5),
    pos: new THREE.Vector3(
      -9.0,
      Math.sin(elev) * dist,
      1.5 + Math.cos(elev) * dist
    ),
  };
}

function CameraRig() {
  const { camera, size } = useThree();
  const controlsRef = useRef<OrbitControlsImpl>(null);

  const cameraCommand = useKuberaStore((s) => s.cameraCommand);
  const isTouring = useKuberaStore((s) => s.isTouring);
  const viewMode = useKuberaStore((s) => s.viewMode);
  const setTouring = useKuberaStore((s) => s.setTouring);
  const setCompassDeg = useKuberaStore((s) => s.setCompassDeg);

  // Smooth transition target state
  const goalPos = useRef<THREE.Vector3 | null>(null);
  const goalTarget = useRef<THREE.Vector3 | null>(null);
  const lastCompass = useRef(0);
  const handledNonce = useRef(0);
  const didInitialFit = useRef(false);

  // Fit ENTIRE layout to exact viewport dimensions right on initial mount!
  useEffect(() => {
    if (didInitialFit.current || !controlsRef.current) return;
    didInitialFit.current = true;
    const fit = computeFitCamera("hero", size.width, size.height, 38);
    camera.position.copy(fit.pos);
    controlsRef.current.target.copy(fit.target);
    controlsRef.current.update();
  }, [camera, size.width, size.height]);

  // React to explicit camera commands
  useEffect(() => {
    if (!cameraCommand || cameraCommand.nonce === handledNonce.current) return;
    handledNonce.current = cameraCommand.nonce;
    const ctrl = controlsRef.current;

    if (cameraCommand.type === "hero") {
      const fit = computeFitCamera("hero", size.width, size.height, 38);
      goalPos.current = fit.pos;
      goalTarget.current = fit.target;
    } else if (cameraCommand.type === "top") {
      const fit = computeFitCamera("top", size.width, size.height, 38);
      goalPos.current = fit.pos;
      goalTarget.current = fit.target;
    } else if (cameraCommand.type === "north" && ctrl) {
      const dist = camera.position.distanceTo(ctrl.target);
      const y = Math.max(12, camera.position.y - ctrl.target.y);
      const horiz = Math.sqrt(Math.max(0.1, dist * dist - y * y));
      goalTarget.current = ctrl.target.clone();
      goalPos.current = new THREE.Vector3(
        ctrl.target.x,
        ctrl.target.y + y,
        ctrl.target.z + horiz
      );
    } else if (cameraCommand.type === "zoom" && ctrl) {
      const dir = new THREE.Vector3()
        .subVectors(camera.position, ctrl.target)
        .normalize();
      const curDist = camera.position.distanceTo(ctrl.target);
      const nextDist = Math.max(8, Math.min(230, curDist + cameraCommand.delta));
      goalTarget.current = ctrl.target.clone();
      goalPos.current = ctrl.target.clone().addScaledVector(dir, nextDist);
    } else if (cameraCommand.type === "focusPlot") {
      const plot = PLOT_MAP[cameraCommand.plotId];
      if (plot) {
        const [px, pz] = plot.center;
        const drawerShift = typeof window !== "undefined" && window.innerWidth >= 900 ? 2.4 : 0;
        const target = new THREE.Vector3(px + drawerShift, 0.2, pz);
        const span = Math.max(plot.bounds.width, plot.bounds.depth);
        const dist = Math.max(11.5, span * 2.55);
        goalTarget.current = target;
        if (viewMode === "top") {
          goalPos.current = new THREE.Vector3(target.x, Math.max(18, dist * 1.6), target.z + 0.02);
        } else {
          goalPos.current = new THREE.Vector3(target.x - 1.5, dist * 0.72, target.z + dist * 0.96);
        }
      }
    } else if (cameraCommand.type === "focusPoint") {
      goalTarget.current = new THREE.Vector3(...cameraCommand.target);
      goalPos.current = new THREE.Vector3(
        cameraCommand.target[0] + cameraCommand.offset[0],
        cameraCommand.target[1] + cameraCommand.offset[1],
        cameraCommand.target[2] + cameraCommand.offset[2]
      );
    }
  }, [cameraCommand, camera, viewMode, size.width, size.height]);

  useFrame((_, delta) => {
    const ctrl = controlsRef.current;
    if (!ctrl) return;

    // Smooth cinematic damping glide
    if (goalPos.current && goalTarget.current) {
      const t = 1 - Math.exp(-5.5 * Math.min(delta, 0.05));
      camera.position.lerp(goalPos.current, t);
      ctrl.target.lerp(goalTarget.current, t);
      if (
        camera.position.distanceTo(goalPos.current) < 0.08 &&
        ctrl.target.distanceTo(goalTarget.current) < 0.08
      ) {
        camera.position.copy(goalPos.current);
        ctrl.target.copy(goalTarget.current);
        goalPos.current = null;
        goalTarget.current = null;
      }
      ctrl.update();
    } else if (isTouring) {
      // Smooth continuous turntable orbit around layout center
      const offset = new THREE.Vector3().subVectors(camera.position, ctrl.target);
      const angle = delta * 0.16;
      offset.applyAxisAngle(THREE.Object3D.DEFAULT_UP, angle);
      camera.position.copy(ctrl.target).add(offset);
      ctrl.update();
    }

    // Live-rotating compass telemetry (throttled >0.7° delta for zero render churn)
    const az = ctrl.getAzimuthalAngle();
    const deg = (az * 180) / Math.PI;
    if (Math.abs(deg - lastCompass.current) > 0.7) {
      lastCompass.current = deg;
      setCompassDeg(deg);
    }
  });

  return (
    <OrbitControls
      ref={controlsRef}
      makeDefault
      target={[-9.0, 0, 1.5]}
      enableDamping
      dampingFactor={0.075}
      minDistance={8}
      maxDistance={235}
      maxPolarAngle={viewMode === "top" ? 0.08 : Math.PI * 0.465}
      minPolarAngle={0.02}
      enableRotate={viewMode !== "top"}
      panSpeed={1.1}
      zoomSpeed={1.05}
      onStart={() => {
        // Immediately yield control to user drag/zoom
        goalPos.current = null;
        goalTarget.current = null;
        if (isTouring) setTouring(false);
      }}
    />
  );
}

function ExposureController({ exposure }: { exposure: number }) {
  const { gl } = useThree();
  useEffect(() => {
    gl.toneMappingExposure = exposure;
  }, [gl, exposure]);
  return null;
}

function SceneReadySignal() {
  const setSceneReady = useKuberaStore((s) => s.setSceneReady);
  const fired = useRef(false);
  useFrame(() => {
    if (!fired.current) {
      fired.current = true;
      setTimeout(() => setSceneReady(true), 120);
    }
  });
  return null;
}

function InnerWorld() {
  const sunHour = useKuberaStore((s) => s.sunHour);
  const groundStyle = useKuberaStore((s) => s.groundStyle);
  const plotStyle = useKuberaStore((s) => s.plotStyle);
  const showTreesAndPoles = useKuberaStore((s) => s.showTreesAndPoles);
  const showTraffic = useKuberaStore((s) => s.showTraffic);
  const statuses = useKuberaStore((s) => s.statuses);
  const localOverrides = useKuberaStore((s) => s.localOverrides);
  const selectPlot = useKuberaStore((s) => s.selectPlot);

  const lighting = useMemo(() => computeLightingState(sunHour), [sunHour]);

  // Live available list synced directly into the 3D entrance billboard!
  const { availableIds, soldCount } = useMemo(() => {
    const avail: string[] = [];
    let sold = 0;
    for (const p of KUBERA_PLOTS) {
      if (getEffectivePlotStatus(p.id, statuses, localOverrides) === "available") {
        avail.push(p.id);
      } else {
        sold++;
      }
    }
    return { availableIds: avail, soldCount: sold };
  }, [statuses, localOverrides]);

  const bgColor = groundStyle === "countryside" ? lighting.fogColor : lighting.maquetteBg;

  return (
    <>
      <ExposureController exposure={lighting.exposure} />
      <SceneReadySignal />

      <color attach="background" args={[bgColor]} />
      <fog
        attach="fog"
        args={[
          groundStyle === "countryside" ? lighting.fogColor : lighting.maquetteBg,
          groundStyle === "countryside" ? lighting.fogNear : 145,
          groundStyle === "countryside" ? lighting.fogFar : 290,
        ]}
      />

      {/* Real-time Atmospheric Sky Dome */}
      <SkyDome lighting={lighting} visible={groundStyle === "countryside"} />

      {/* Crisp Procedural Studio / Sky Reflection Map (zero external HDRI needed!) */}
      <Environment resolution={256} frames={1} environmentIntensity={lighting.envIntensity}>
        <Lightformer
          form="ring"
          intensity={1.6}
          color="#b8d9ff"
          position={[0, 14, 0]}
          rotation={[Math.PI / 2, 0, 0]}
          scale={28}
        />
        <Lightformer
          form="circle"
          intensity={2.8}
          color="#fff4d6"
          position={[18, 12, 16]}
          scale={10}
        />
        <Lightformer
          form="rect"
          intensity={0.75}
          color="#7f9b6e"
          position={[0, -8, 0]}
          rotation={[-Math.PI / 2, 0, 0]}
          scale={[40, 40, 1]}
        />
      </Environment>

      {/* Real-time Dynamic Lighting Rig */}
      <ambientLight intensity={lighting.ambientIntensity} />
      <hemisphereLight
        args={[lighting.hemiSky, lighting.hemiGround, lighting.hemiIntensity]}
      />

      {/* Key Sunlight with razor-sharp 4096×4096 PCF soft shadow frustum */}
      <directionalLight
        position={lighting.sunPos}
        color={lighting.sunColor}
        intensity={lighting.sunIntensity}
        castShadow
        shadow-mapSize={[4096, 4096]}
        shadow-camera-left={-58}
        shadow-camera-right={46}
        shadow-camera-top={52}
        shadow-camera-bottom={-58}
        shadow-camera-near={10}
        shadow-camera-far={195}
        shadow-bias={-0.00028}
        shadow-normalBias={0.04}
      />

      {/* Soft cool rim/fill directional bounce */}
      <directionalLight
        position={lighting.fillPos}
        color={lighting.fillColor}
        intensity={lighting.fillIntensity}
      />

      {/* Terrain, Animated NE River & Site Canal */}
      <group
        onClick={(e) => {
          // Clicking empty ground closes plot selection cleanly
          if (e.object.name === "countryside-terrain" || e.object.name === "maquette-ground") {
            selectPlot(null);
          }
        }}
      >
        <TerrainAndWater groundStyle={groundStyle} lighting={lighting} />
      </group>

      {/* Textured Roads, Dashed Lines, Spline Entrance Road, Bridge, Compound Wall & Named Parcels */}
      <RoadsAndCurbs
        groundStyle={groundStyle}
        plotStyle={plotStyle}
        nightFactor={lighting.nightFactor}
      />

      {/* Grand Entrance Archway, Live Billboard & Real-World Utility Towers */}
      <EntranceArch nightFactor={lighting.nightFactor} />
      <LiveStatusBillboard
        availableIds={availableIds}
        soldCount={soldCount}
        nightFactor={lighting.nightFactor}
      />
      <OverheadWaterTankTower nightFactor={lighting.nightFactor} />
      <HighMastLightTower nightFactor={lighting.nightFactor} />

      {/* Distant Countryside Skyline Infrastructure (Towers, Power Lines & Village Context) */}
      {groundStyle === "countryside" && (
        <>
          <TelecomCellTower nightFactor={lighting.nightFactor} />
          <HighTensionTransmissionLine />
          <SurroundingVillageContext nightFactor={lighting.nightFactor} />
        </>
      )}

      {/* All 94 Beveled Plot Slabs + Guest House (Plot 9) + 4 Construction Houses */}
      <PlotsLayer nightFactor={lighting.nightFactor} />

      {/* Multi-species Avenue Trees, Countryside Forest, Solar LED Streetlamps & Smart Traffic */}
      <EnvironmentProps
        showTreesAndPoles={showTreesAndPoles}
        showTraffic={showTraffic}
        groundStyle={groundStyle}
        nightFactor={lighting.nightFactor}
      />

      {/* Minute Real-World Road Details, Transformer Yard, Living Pedestrians, Guard & Soaring Birds */}
      <RoadMicroDetails />
      <LivingCommunity />

      <CameraRig />
    </>
  );
}

export function KuberaScene() {
  return (
    <div className="fixed inset-0 w-full h-full">
      <Canvas
        shadows="percentage"
        dpr={[1, 2]}
        camera={{
          position: [-9.0, 76, 102],
          fov: 38,
          near: 0.4,
          far: 820,
        }}
        gl={{
          antialias: true,
          powerPreference: "high-performance",
          toneMapping: THREE.ACESFilmicToneMapping,
          toneMappingExposure: 1.04,
        }}
      >
        <InnerWorld />
      </Canvas>
    </div>
  );
}
