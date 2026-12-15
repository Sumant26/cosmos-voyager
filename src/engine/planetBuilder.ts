import * as THREE from 'three';
import { clamp } from '../core/constants';
import { samplePlanetElevationM } from '../core/terrain';
import type { PlanetRecord } from '../core/catalog/types';
import type { TerrainPatchGeometryData } from '../core/quadtreeTerrain';
import {
  ATMOSPHERE_FRAGMENT_SHADER,
  ATMOSPHERE_VERTEX_SHADER,
  PLANET_SURFACE_FRAGMENT_SHADER,
  PLANET_SURFACE_VERTEX_SHADER,
} from './shaders/planetShaders';

export interface PlanetVertexData {
  readonly positions: Float32Array;
  readonly colors: Float32Array;
  readonly vertexCount: number;
}

function mixRgb(
  a: readonly [number, number, number],
  b: readonly [number, number, number],
  t: number,
): [number, number, number] {
  const u = clamp(t, 0, 1);
  return [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u];
}

/**
 * Compute surface biome color for a planet vertex from its elevation and latitude.
 */
export function computePlanetVertexColor(
  planet: PlanetRecord,
  elevationM: number,
  latAbs: number,
): [number, number, number] {
  const { palette } = planet;

  if (
    palette.oceanColor !== undefined &&
    palette.oceanLevelM !== undefined &&
    elevationM <= palette.oceanLevelM
  ) {
    // Polar ice shelves vs liquid ocean
    if (latAbs > 0.84) {
      return mixRgb(palette.oceanColor, palette.polarColor, clamp((latAbs - 0.84) / 0.12, 0, 1));
    }
    return [palette.oceanColor[0], palette.oceanColor[1], palette.oceanColor[2]];
  }

  const span = Math.max(planet.maxElevationM - planet.minElevationM, 1);
  const normH = clamp((elevationM - planet.minElevationM) / span, 0, 1);

  let col: [number, number, number];
  if (normH < 0.5) {
    col = mixRgb(palette.lowColor, palette.midColor, normH * 2);
  } else {
    col = mixRgb(palette.midColor, palette.highColor, (normH - 0.5) * 2);
  }

  // Polar ice / frost cap blending
  const iceThreshold = planet.meanTempK < 230 ? 0.72 : 0.82;
  if (latAbs > iceThreshold) {
    col = mixRgb(col, palette.polarColor, clamp((latAbs - iceThreshold) / 0.14, 0, 1));
  }

  return col;
}

/**
 * Displace unit-sphere positions by real NASA-scaled elevation & assign vertex colors.
 * Pure typed-array operation so it can be unit-tested independently of WebGL.
 */
export function buildPlanetGeometryData(
  planet: PlanetRecord,
  baseUnitPositions: Float32Array,
  reliefExaggeration = 2.0,
): PlanetVertexData {
  const vertexCount = Math.floor(baseUnitPositions.length / 3);
  const positions = new Float32Array(baseUnitPositions.length);
  const colors = new Float32Array(baseUnitPositions.length);

  for (let i = 0; i < vertexCount; i++) {
    const idx = i * 3;
    const x = baseUnitPositions[idx] ?? 0;
    const y = baseUnitPositions[idx + 1] ?? 0;
    const z = baseUnitPositions[idx + 2] ?? 0;

    const len = Math.hypot(x, y, z) || 1;
    const nx = x / len;
    const ny = y / len;
    const nz = z / len;

    const elevM = samplePlanetElevationM(planet, nx, ny, nz);
    const oceanLevel = planet.palette.oceanLevelM;
    const effectiveElev = oceanLevel !== undefined && elevM < oceanLevel ? oceanLevel : elevM;

    const radialScale = 1 + (effectiveElev * reliefExaggeration) / planet.radiusM;
    positions[idx] = nx * radialScale;
    positions[idx + 1] = ny * radialScale;
    positions[idx + 2] = nz * radialScale;

    const col = computePlanetVertexColor(planet, elevM, Math.abs(ny));
    colors[idx] = col[0];
    colors[idx + 1] = col[1];
    colors[idx + 2] = col[2];
  }

  return { positions, colors, vertexCount };
}

export interface PlanetMeshHandle {
  readonly group: THREE.Group;
  readonly surfaceMaterial: THREE.ShaderMaterial;
  readonly atmosphereMaterial: THREE.ShaderMaterial | null;
  readonly planet: PlanetRecord;
}

/**
 * Create a Three.js Group (unit-radius normalized; scaled dynamically by render projection)
 * containing displaced terrain, atmospheric limb halo, and optional planetary ring system.
 */
export function createPlanetMeshHandle(planet: PlanetRecord): PlanetMeshHandle {
  const group = new THREE.Group();
  group.name = `planet-${planet.id}`;

  const detail = planet.isGasGiant ? 4 : 5;
  const geom = new THREE.IcosahedronGeometry(1, detail);
  const posAttr = geom.getAttribute('position') as THREE.BufferAttribute;
  const data = buildPlanetGeometryData(planet, posAttr.array as Float32Array);

  geom.setAttribute('position', new THREE.BufferAttribute(data.positions, 3));
  geom.setAttribute('color', new THREE.BufferAttribute(data.colors, 3));
  geom.computeVertexNormals();

  const bandA = planet.palette.bandColors?.[0] ?? planet.palette.lowColor;
  const bandB = planet.palette.bandColors?.[1] ?? planet.palette.highColor;

  const surfaceMaterial = new THREE.ShaderMaterial({
    vertexShader: PLANET_SURFACE_VERTEX_SHADER,
    fragmentShader: PLANET_SURFACE_FRAGMENT_SHADER,
    polygonOffset: true,
    polygonOffsetFactor: 1,
    polygonOffsetUnits: 1,
    uniforms: {
      uSunDir: { value: new THREE.Vector3(1, 0.2, 0.4).normalize() },
      uCameraPos: { value: new THREE.Vector3(0, 0, 5) },
      uAtmosphereColor: {
        value: new THREE.Vector3(...planet.atmosphere.scatterColor),
      },
      uHasAtmosphere: { value: planet.atmosphere.present ? 1.0 : 0.0 },
      uIsGasGiant: { value: planet.isGasGiant ? 1.0 : 0.0 },
      uTime: { value: 0 },
      uBandColorA: { value: new THREE.Vector3(...bandA) },
      uBandColorB: { value: new THREE.Vector3(...bandB) },
      uHasOcean: { value: planet.palette.oceanColor ? 1.0 : 0.0 },
      uOceanColor: {
        value: new THREE.Vector3(...(planet.palette.oceanColor ?? [0, 0, 0])),
      },
      uHasClouds: { value: planet.palette.hasClouds ? 1.0 : 0.0 },
      uHasCityLights: { value: planet.palette.hasCityLights ? 1.0 : 0.0 },
      uHasRings: {
        value:
          planet.palette.ringInnerRadiusRatio !== undefined &&
          planet.palette.ringOuterRadiusRatio !== undefined
            ? 1.0
            : 0.0,
      },
      uRingInner: { value: planet.palette.ringInnerRadiusRatio ?? 1.2 },
      uRingOuter: { value: planet.palette.ringOuterRadiusRatio ?? 2.2 },
    },
  });

  const surfaceMesh = new THREE.Mesh(geom, surfaceMaterial);
  surfaceMesh.rotation.z = THREE.MathUtils.degToRad(planet.axialTiltDeg);
  group.add(surfaceMesh);

  let atmosphereMaterial: THREE.ShaderMaterial | null = null;
  if (planet.atmosphere.present) {
    const atmoGeom = new THREE.SphereGeometry(1.042, 48, 32);
    atmosphereMaterial = new THREE.ShaderMaterial({
      vertexShader: ATMOSPHERE_VERTEX_SHADER,
      fragmentShader: ATMOSPHERE_FRAGMENT_SHADER,
      side: THREE.BackSide,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uCameraPos: { value: new THREE.Vector3() },
        uSunDir: { value: new THREE.Vector3(1, 0.2, 0.4).normalize() },
        uScatterColor: { value: new THREE.Vector3(...planet.atmosphere.scatterColor) },
        uHazeColor: { value: new THREE.Vector3(...planet.atmosphere.hazeColor) },
      },
    });
    const atmoMesh = new THREE.Mesh(atmoGeom, atmosphereMaterial);
    group.add(atmoMesh);
  }

  // Planetary rings (Saturn, Uranus)
  if (
    planet.palette.ringInnerRadiusRatio !== undefined &&
    planet.palette.ringOuterRadiusRatio !== undefined
  ) {
    const ringGeom = new THREE.RingGeometry(
      planet.palette.ringInnerRadiusRatio,
      planet.palette.ringOuterRadiusRatio,
      96,
      4,
    );
    ringGeom.rotateX(-Math.PI / 2);
    const ringCol = planet.palette.ringColor ?? [0.85, 0.78, 0.68];
    const ringMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(ringCol[0], ringCol[1], ringCol[2]),
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.72,
      depthWrite: false,
    });
    const ringMesh = new THREE.Mesh(ringGeom, ringMat);
    ringMesh.rotation.z = THREE.MathUtils.degToRad(planet.axialTiltDeg);
    group.add(ringMesh);
  }

  return { group, surfaceMaterial, atmosphereMaterial, planet };
}

/**
 * Build a Three.js Mesh for a streamed Cube-Sphere Quadtree LOD patch,
 * sharing the parent planet's physically-based surface shader material.
 */
export function createTerrainPatchMesh(
  patch: TerrainPatchGeometryData,
  surfaceMaterial: THREE.ShaderMaterial,
): THREE.Mesh {
  const geom = new THREE.BufferGeometry();
  geom.setAttribute('position', new THREE.BufferAttribute(patch.positions, 3));
  geom.setAttribute('normal', new THREE.BufferAttribute(patch.normals, 3));
  geom.setAttribute('color', new THREE.BufferAttribute(patch.colors, 3));
  geom.setIndex(new THREE.BufferAttribute(patch.indices, 1));
  geom.computeBoundingSphere();

  const mesh = new THREE.Mesh(geom, surfaceMaterial);
  mesh.name = `terrain-patch-${patch.key}`;
  return mesh;
}
