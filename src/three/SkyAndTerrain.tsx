"use client";

import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { OUTER_RIVER_POINTS, SITE_CANAL_POLYGONS } from "@/data/kuberaLayout";
import type { SceneLightingState } from "./lightingConfig";
import { getTextureLibrary } from "./textures";
import type { GroundStyle, Point2D } from "@/types/plot";

/**
 * Real-time atmospheric GLSL sky dome with gradient zenith/mid/horizon,
 * crisp solar glow disk aligned to sunPos, soft drifting clouds, and twilight stars.
 */
export function SkyDome({
  lighting,
  visible,
}: {
  lighting: SceneLightingState;
  visible: boolean;
}) {
  const matRef = useRef<THREE.ShaderMaterial>(null);

  const uniforms = useMemo(
    () => ({
      uTopColor: { value: new THREE.Color(lighting.skyTop) },
      uMidColor: { value: new THREE.Color(lighting.skyMid) },
      uHorizonColor: { value: new THREE.Color(lighting.skyHorizon) },
      uSunDir: { value: new THREE.Vector3(...lighting.sunPos).normalize() },
      uSunColor: { value: new THREE.Color(lighting.sunColor) },
      uTime: { value: 0 },
      uNight: { value: lighting.nightFactor },
    }),
    []
  );

  useFrame((_, delta) => {
    if (!matRef.current) return;
    matRef.current.uniforms.uTopColor.value.set(lighting.skyTop);
    matRef.current.uniforms.uMidColor.value.set(lighting.skyMid);
    matRef.current.uniforms.uHorizonColor.value.set(lighting.skyHorizon);
    matRef.current.uniforms.uSunDir.value.set(...lighting.sunPos).normalize();
    matRef.current.uniforms.uSunColor.value.set(lighting.sunColor);
    matRef.current.uniforms.uTime.value += delta;
    matRef.current.uniforms.uNight.value = lighting.nightFactor;
  });

  if (!visible) return null;

  return (
    <mesh name="sky-dome" scale={[-1, 1, 1]}>
      <sphereGeometry args={[460, 32, 20]} />
      <shaderMaterial
        ref={matRef}
        side={THREE.FrontSide}
        depthWrite={false}
        uniforms={uniforms}
        vertexShader={`
          varying vec3 vWorldDir;
          void main() {
            vWorldDir = normalize(position);
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          }
        `}
        fragmentShader={`
          uniform vec3 uTopColor;
          uniform vec3 uMidColor;
          uniform vec3 uHorizonColor;
          uniform vec3 uSunDir;
          uniform vec3 uSunColor;
          uniform float uTime;
          uniform float uNight;
          varying vec3 vWorldDir;

          float hash(vec2 p) {
            return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
          }
          float noise(vec2 p) {
            vec2 i = floor(p);
            vec2 f = fract(p);
            vec2 u = f * f * (3.0 - 2.0 * f);
            return mix(
              mix(hash(i + vec2(0.0, 0.0)), hash(i + vec2(1.0, 0.0)), u.x),
              mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
              u.y
            );
          }

          void main() {
            float h = clamp(vWorldDir.y, 0.0, 1.0);
            vec3 col = mix(uHorizonColor, uMidColor, smoothstep(0.0, 0.28, h));
            col = mix(col, uTopColor, smoothstep(0.22, 0.85, h));

            // Solar glow & disk
            float sunDot = max(dot(normalize(vWorldDir), normalize(uSunDir)), 0.0);
            float glow = pow(sunDot, 22.0) * (1.0 - uNight * 0.75) * 0.42;
            float disk = smoothstep(0.9982, 0.9994, sunDot) * (1.0 - uNight * 0.85);
            col += uSunColor * (glow + disk * 1.15);

            // Soft high-altitude clouds
            if (vWorldDir.y > 0.04) {
              vec2 cloudUv = vWorldDir.xz / (vWorldDir.y + 0.22) * 1.9 + vec2(uTime * 0.008, uTime * 0.003);
              float n = noise(cloudUv) * 0.6 + noise(cloudUv * 2.2 + 4.1) * 0.3 + noise(cloudUv * 4.5) * 0.1;
              float cloudMask = smoothstep(0.54, 0.79, n) * smoothstep(0.04, 0.22, vWorldDir.y);
              vec3 cloudCol = mix(vec3(1.0, 0.99, 0.96), vec3(0.32, 0.38, 0.56), uNight);
              col = mix(col, cloudCol, cloudMask * (0.48 - uNight * 0.28));
            }

            // Crisp subtle stars at night
            if (uNight > 0.25 && vWorldDir.y > 0.08) {
              vec2 sUv = floor(vWorldDir.xz / (vWorldDir.y + 0.15) * 160.0);
              float st = step(0.9968, hash(sUv)) * smoothstep(0.1, 0.45, vWorldDir.y);
              col += vec3(0.85, 0.9, 1.0) * st * uNight * 0.85;
            }

            gl_FragColor = vec4(col, 1.0);
          }
        `}
      />
    </mesh>
  );
}

/**
 * Creates a smooth ribbon geometry along a 2D polyline curve with CORRECT +Y upward normals!
 * (Previous winding was flipped -Y, causing back-face culling of Entrance Road, Highway & River.)
 */
export function buildRibbonGeometry(
  points: Point2D[],
  width: number,
  segments = 64,
  y = 0
): THREE.BufferGeometry {
  const curve = new THREE.CatmullRomCurve3(
    points.map(([x, z]) => new THREE.Vector3(x, y, z)),
    false,
    "catmullrom",
    0.45
  );
  const spaced = curve.getSpacedPoints(segments);
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  const half = width * 0.5;
  let totalLen = 0;

  for (let i = 0; i < spaced.length; i++) {
    const p = spaced[i];
    if (i > 0) totalLen += p.distanceTo(spaced[i - 1]);
    const prev = spaced[Math.max(0, i - 1)];
    const next = spaced[Math.min(spaced.length - 1, i + 1)];
    const tangent = new THREE.Vector3().subVectors(next, prev).normalize();
    const right = new THREE.Vector3(-tangent.z, 0, tangent.x);

    const lx = p.x - right.x * half;
    const lz = p.z - right.z * half;
    const rx = p.x + right.x * half;
    const rz = p.z + right.z * half;

    positions.push(lx, y, lz, rx, y, rz);
    uvs.push(0, totalLen / Math.max(width, 1), 1, totalLen / Math.max(width, 1));

    if (i < spaced.length - 1) {
      const base = i * 2;
      // Ensure outward normal points +Y regardless of curve travel direction
      // Vector (v1-v0) = right, (v2-v0) = tangent; cross(tangent, right) = +Y when tangent × right = +Y
      // In right-handed coords where right = (-tz, 0, tx):
      // tangent × right = (tx,0,tz) × (-tz,0,tx) = (0, -tx^2 - tz^2, 0) = -Y!
      // Therefore right × tangent = +Y -> order: (base, base+1, base+2) & (base+1, base+3, base+2)!
      indices.push(base, base + 1, base + 2);
      indices.push(base + 1, base + 3, base + 2);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Animated real-time GLSL water shader for the site perimeter canal & NE river.
 */
function AnimatedWaterMaterial({
  deepColor,
  shallowColor,
  skyHorizon,
  nightFactor,
}: {
  deepColor: string;
  shallowColor: string;
  skyHorizon: string;
  nightFactor: number;
}) {
  const ref = useRef<THREE.ShaderMaterial>(null);

  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uDeep: { value: new THREE.Color(deepColor) },
      uShallow: { value: new THREE.Color(shallowColor) },
      uSky: { value: new THREE.Color(skyHorizon) },
      uNight: { value: nightFactor },
    }),
    []
  );

  useFrame((_, delta) => {
    if (!ref.current) return;
    ref.current.uniforms.uTime.value += delta;
    ref.current.uniforms.uDeep.value.set(deepColor);
    ref.current.uniforms.uShallow.value.set(shallowColor);
    ref.current.uniforms.uSky.value.set(skyHorizon);
    ref.current.uniforms.uNight.value = nightFactor;
  });

  return (
    <shaderMaterial
      ref={ref}
      transparent
      side={THREE.DoubleSide}
      uniforms={uniforms}
      vertexShader={`
        varying vec2 vUv;
        varying vec3 vWorldPos;
        void main() {
          vUv = uv;
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vWorldPos = wp.xyz;
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `}
      fragmentShader={`
        uniform float uTime;
        uniform vec3 uDeep;
        uniform vec3 uShallow;
        uniform vec3 uSky;
        uniform float uNight;
        varying vec2 vUv;
        varying vec3 vWorldPos;

        float hash2(vec2 p) {
          return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
        }
        float vnoise(vec2 p) {
          vec2 i = floor(p);
          vec2 f = fract(p);
          vec2 u = f * f * (3.0 - 2.0 * f);
          return mix(
            mix(hash2(i), hash2(i + vec2(1.0, 0.0)), u.x),
            mix(hash2(i + vec2(0.0, 1.0)), hash2(i + vec2(1.0, 1.0)), u.x),
            u.y
          );
        }

        void main() {
          vec2 p = vWorldPos.xz * 0.65;
          float n1 = vnoise(p + vec2(uTime * 0.25, -uTime * 0.15));
          float n2 = vnoise(p * 2.1 + vec2(-uTime * 0.35, uTime * 0.28));
          float ripple = n1 * 0.55 + n2 * 0.45;

          float edge = abs(vUv.x - 0.5) * 2.0;
          vec3 base = mix(uDeep, uShallow, smoothstep(0.4, 1.0, edge) * 0.45 + ripple * 0.35);

          // Crisp sunlit water sparkles & Fresnel sky blend
          float glint = pow(clamp(ripple, 0.0, 1.0), 5.0) * (0.55 - uNight * 0.35);
          vec3 col = mix(base, uSky, 0.2 + glint * 0.5);
          col *= (1.0 - uNight * 0.52);

          // Soft organic water caustic sheen (no harsh diagonal stripes!)
          float caustic = smoothstep(0.62, 0.88, n2 * n1 * 2.0);
          col += vec3(0.75, 0.92, 1.0) * caustic * (0.22 - uNight * 0.14);

          gl_FragColor = vec4(col, 0.94);
        }
      `}
    />
  );
}

/**
 * Surrounding rolling countryside terrain (seamless — NO harsh artificial base pad rectangle!)
 * plus the animated NE River and bordered site perimeter drainage canal.
 */
export function TerrainAndWater({
  groundStyle,
  lighting,
}: {
  groundStyle: GroundStyle;
  lighting: SceneLightingState;
}) {
  const tex = useMemo(() => getTextureLibrary(), []);

  // Seamless rolling countryside mesh (540×540) with a continuous carved channel underneath the NE river
  const terrainGeo = useMemo(() => {
    const geo = new THREE.PlaneGeometry(540, 540, 128, 128);
    geo.rotateX(-Math.PI / 2);
    const pos = geo.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const z = pos.getZ(i);

      const dx = Math.max(0, Math.max(-52 - x, x - 34));
      const dz = Math.max(0, Math.max(-44 - z, z - 62));
      const padDist = Math.hypot(dx, dz);

      // Exact river centerline equation matching OUTER_RIVER_POINTS
      const riverZ = -38 + x * 0.542;
      const rDist = Math.abs(z - riverZ);
      // Keep river basin strictly flat & below water plane all the way past fog edge!
      const riverMask = THREE.MathUtils.smoothstep(rDist, 10.0, 26.0);

      if (padDist < 6) {
        pos.setY(i, -0.025);
      } else {
        const blend = Math.min(1, (padDist - 6) / 30);
        const hill =
          (Math.sin(x * 0.03) * Math.cos(z * 0.026) * 4.2 +
            Math.sin((x + z) * 0.017) * 5.0 +
            Math.max(0, (padDist - 68) * 0.065)) *
          blend *
          riverMask;
        const basinDrop = (1 - riverMask) * -0.18;
        pos.setY(i, -0.025 + hill + basinDrop * blend);
      }
    }
    geo.computeVertexNormals();
    return geo;
  }, []);

  // Outer river & sandy banks extended far past the fog edge!
  const riverWaterGeo = useMemo(
    () => buildRibbonGeometry(OUTER_RIVER_POINTS, 13.5, 128, 0.015),
    []
  );
  const riverBankGeo = useMemo(
    () => buildRibbonGeometry(OUTER_RIVER_POINTS, 20.5, 128, -0.005),
    []
  );

  // Site perimeter canal polygons + crisp stone retaining border
  const canals = useMemo(() => {
    return SITE_CANAL_POLYGONS.map((poly) => {
      const shape = new THREE.Shape();
      poly.forEach(([x, z], i) => {
        if (i === 0) shape.moveTo(x, -z);
        else shape.lineTo(x, -z);
      });
      shape.closePath();
      const waterGeo = new THREE.ShapeGeometry(shape);
      waterGeo.rotateX(-Math.PI / 2);

      const borderPts = [...poly, poly[0]].map(
        ([x, z]) => new THREE.Vector3(x, 0.06, z)
      );
      const borderGeo = new THREE.BufferGeometry().setFromPoints(borderPts);
      return { waterGeo, borderGeo };
    });
  }, []);

  return (
    <group>
      {groundStyle === "countryside" ? (
        <>
          <mesh
            geometry={terrainGeo}
            receiveShadow
            name="countryside-terrain"
          >
            <meshStandardMaterial
              map={tex.grassTerrainMap}
              bumpMap={tex.grassTerrainBump}
              bumpScale={0.075}
              roughness={0.94}
              metalness={0.0}
              color="#9cb57f"
            />
          </mesh>

          {/* Real-world NE River / Seasonal Canal (now crisply visible!) */}
          <mesh geometry={riverBankGeo} receiveShadow>
            <meshStandardMaterial color="#cbb48a" roughness={0.96} side={THREE.DoubleSide} />
          </mesh>
          <mesh geometry={riverWaterGeo}>
            <AnimatedWaterMaterial
              deepColor="#2d7a99"
              shallowColor="#63b2cc"
              skyHorizon={lighting.skyHorizon}
              nightFactor={lighting.nightFactor}
            />
          </mesh>
        </>
      ) : (
        /* Clean architectural Maquette studio plane */
        <mesh
          position={[0, -0.025, 0]}
          rotation={[-Math.PI / 2, 0, 0]}
          receiveShadow
          name="maquette-ground"
        >
          <planeGeometry args={[420, 420]} />
          <meshStandardMaterial
            color={lighting.maquetteBg}
            roughness={0.92}
            metalness={0}
          />
        </mesh>
      )}

      {/* Site East / NE Drainage Canal Strip with subtle retaining stone edge */}
      {canals.map((c, idx) => (
        <group key={idx}>
          <mesh geometry={c.waterGeo} position={[0, 0.04, 0]}>
            <AnimatedWaterMaterial
              deepColor="#2a86bd"
              shallowColor="#6ac4ec"
              skyHorizon={lighting.skyHorizon}
              nightFactor={lighting.nightFactor}
            />
          </mesh>
          <lineLoop geometry={c.borderGeo}>
            <lineBasicMaterial color="#d4d8dc" />
          </lineLoop>
        </group>
      ))}
    </group>
  );
}
