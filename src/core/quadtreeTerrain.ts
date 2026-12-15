import { clamp } from './constants';
import type { PlanetRecord } from './catalog/types';
import type { Vec3 } from './math64';
import { samplePlanetElevationM } from './terrain';

/**
 * Pure TypeScript Cube-Sphere Quadtree Terrain LOD system.
 * Subdivides the 6 faces of a unit cube projected onto a sphere (S^2) around the
 * sub-spacecraft normal so low-altitude planetary flyovers stream high-detail patches
 * off the main thread without loading gigabytes of DEM tiles.
 */

export type CubeFaceId = 0 | 1 | 2 | 3 | 4 | 5;

export interface QuadtreeNodeSpec {
  readonly key: string;
  readonly face: CubeFaceId;
  readonly level: number;
  /** Normalized face bounds in [-1, 1] x [-1, 1]. */
  readonly uMin: number;
  readonly uMax: number;
  readonly vMin: number;
  readonly vMax: number;
  readonly centerNormal: Vec3;
}

export interface TerrainPatchGeometryData {
  readonly key: string;
  readonly positions: Float32Array;
  readonly normals: Float32Array;
  readonly colors: Float32Array;
  readonly indices: Uint16Array;
  readonly gridSegments: number;
}

/**
 * Map a cube face ID (0..5) and local coordinates (u, v) in [-1, 1]^2
 * onto a unit sphere normal using spherified cube projection (reduces corner distortion).
 */
export function cubeFaceUvToSphereNormal(face: CubeFaceId, u: number, v: number): Vec3 {
  let x: number;
  let y: number;
  let z: number;

  switch (face) {
    case 0: // +X
      x = 1;
      y = v;
      z = -u;
      break;
    case 1: // -X
      x = -1;
      y = v;
      z = u;
      break;
    case 2: // +Y
      x = u;
      y = 1;
      z = -v;
      break;
    case 3: // -Y
      x = u;
      y = -1;
      z = v;
      break;
    case 4: // +Z
      x = u;
      y = v;
      z = 1;
      break;
    case 5: // -Z
      x = -u;
      y = v;
      z = -1;
      break;
  }

  // Everitt spherified-cube correction for uniform texel/vertex density
  const x2 = x * x;
  const y2 = y * y;
  const z2 = z * z;
  const sx = x * Math.sqrt(Math.max(0, 1 - y2 * 0.5 - z2 * 0.5 + (y2 * z2) / 3));
  const sy = y * Math.sqrt(Math.max(0, 1 - z2 * 0.5 - x2 * 0.5 + (z2 * x2) / 3));
  const sz = z * Math.sqrt(Math.max(0, 1 - x2 * 0.5 - y2 * 0.5 + (x2 * y2) / 3));
  const len = Math.hypot(sx, sy, sz) || 1;
  return { x: sx / len, y: sy / len, z: sz / len };
}

/**
 * Select active quadtree leaf patches around `viewerNormal` based on normalized altitude
 * (`altitudeM / planetRadiusM`). Higher zoom spawns finer local patches up to `maxLevel`.
 */
export function selectQuadtreeNodes(
  viewerNormal: Vec3,
  altitudeRatio: number,
  maxLevel = 4,
): readonly QuadtreeNodeSpec[] {
  const leaves: QuadtreeNodeSpec[] = [];
  const safeMaxLevel = clamp(Math.floor(maxLevel), 0, 6);

  function visit(
    face: CubeFaceId,
    level: number,
    uMin: number,
    uMax: number,
    vMin: number,
    vMax: number,
  ): void {
    const uMid = 0.5 * (uMin + uMax);
    const vMid = 0.5 * (vMin + vMax);
    const center = cubeFaceUvToSphereNormal(face, uMid, vMid);
    const dot = clamp(
      center.x * viewerNormal.x + center.y * viewerNormal.y + center.z * viewerNormal.z,
      -1,
      1,
    );
    const angularDist = Math.acos(dot);
    const nodeArcSpan = Math.PI / 2 / Math.pow(2, level);

    // Split if viewer is close to the surface & node lies near sub-spacecraft patch
    const splitThreshold = Math.max(nodeArcSpan * 2.1, altitudeRatio * 2.4);
    const shouldSplit =
      level < safeMaxLevel &&
      angularDist < splitThreshold &&
      altitudeRatio < 1.8 / Math.pow(1.65, level);

    if (shouldSplit) {
      visit(face, level + 1, uMin, uMid, vMin, vMid);
      visit(face, level + 1, uMid, uMax, vMin, vMid);
      visit(face, level + 1, uMin, uMid, vMid, vMax);
      visit(face, level + 1, uMid, uMax, vMid, vMax);
    } else if (level > 0 && angularDist < Math.PI * 0.72) {
      // Only emit refined local patches (level >= 1) to layer seamlessly over the base globe
      leaves.push({
        key: `f${face}-L${level}-${uMin.toFixed(4)}-${vMin.toFixed(4)}`,
        face,
        level,
        uMin,
        uMax,
        vMin,
        vMax,
        centerNormal: center,
      });
    }
  }

  for (let f = 0; f < 6; f++) {
    visit(f as CubeFaceId, 0, -1, 1, -1, 1);
  }

  return leaves;
}

function mix3(
  a: readonly [number, number, number],
  b: readonly [number, number, number],
  t: number,
): [number, number, number] {
  const u = clamp(t, 0, 1);
  return [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u];
}

function patchVertexColor(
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
    if (latAbs > 0.84) {
      return mix3(palette.oceanColor, palette.polarColor, clamp((latAbs - 0.84) / 0.12, 0, 1));
    }
    return [palette.oceanColor[0], palette.oceanColor[1], palette.oceanColor[2]];
  }
  const span = Math.max(planet.maxElevationM - planet.minElevationM, 1);
  const normH = clamp((elevationM - planet.minElevationM) / span, 0, 1);
  let col =
    normH < 0.5
      ? mix3(palette.lowColor, palette.midColor, normH * 2)
      : mix3(palette.midColor, palette.highColor, (normH - 0.5) * 2);

  const iceThreshold = planet.meanTempK < 230 ? 0.72 : 0.82;
  if (latAbs > iceThreshold) {
    col = mix3(col, palette.polarColor, clamp((latAbs - iceThreshold) / 0.14, 0, 1));
  }
  return col;
}

/**
 * Generate vertex positions, normals, vertex colors, and triangle indices
 * for a single cube-sphere quadtree patch on `planet` (unit-radius normalized).
 */
export function buildTerrainPatchGeometryData(
  planet: PlanetRecord,
  node: QuadtreeNodeSpec,
  gridSegments = 16,
  reliefExaggeration = 2.0,
): TerrainPatchGeometryData {
  const segs = clamp(Math.floor(gridSegments), 4, 48);
  const rowVerts = segs + 1;
  const vertCount = rowVerts * rowVerts;

  const positions = new Float32Array(vertCount * 3);
  const normals = new Float32Array(vertCount * 3);
  const colors = new Float32Array(vertCount * 3);
  const indices = new Uint16Array(segs * segs * 6);

  for (let iy = 0; iy <= segs; iy++) {
    const v = node.vMin + (iy / segs) * (node.vMax - node.vMin);
    for (let ix = 0; ix <= segs; ix++) {
      const u = node.uMin + (ix / segs) * (node.uMax - node.uMin);
      const n = cubeFaceUvToSphereNormal(node.face, u, v);
      const elevM = samplePlanetElevationM(planet, n.x, n.y, n.z);
      const oceanLevel = planet.palette.oceanLevelM;
      const effectiveElev = oceanLevel !== undefined && elevM < oceanLevel ? oceanLevel : elevM;
      // Subtle sub-meter depth bias keeps high-detail LOD patches seamless over base globe
      const radialScale = 1.00001 + (effectiveElev * reliefExaggeration) / planet.radiusM;

      const vIdx = (iy * rowVerts + ix) * 3;
      positions[vIdx] = n.x * radialScale;
      positions[vIdx + 1] = n.y * radialScale;
      positions[vIdx + 2] = n.z * radialScale;

      normals[vIdx] = n.x;
      normals[vIdx + 1] = n.y;
      normals[vIdx + 2] = n.z;

      const col = patchVertexColor(planet, elevM, Math.abs(n.y));
      colors[vIdx] = col[0];
      colors[vIdx + 1] = col[1];
      colors[vIdx + 2] = col[2];
    }
  }

  let ptr = 0;
  for (let iy = 0; iy < segs; iy++) {
    for (let ix = 0; ix < segs; ix++) {
      const a = iy * rowVerts + ix;
      const b = a + 1;
      const c = (iy + 1) * rowVerts + ix;
      const d = c + 1;
      indices[ptr++] = a;
      indices[ptr++] = b;
      indices[ptr++] = d;
      indices[ptr++] = a;
      indices[ptr++] = d;
      indices[ptr++] = c;
    }
  }

  // Smooth vertex normals from displaced patch surface so seams vanish against base globe
  const accNormals = new Float32Array(vertCount * 3);
  for (let t = 0; t < indices.length; t += 3) {
    const ia = indices[t] ?? 0;
    const ib = indices[t + 1] ?? 0;
    const ic = indices[t + 2] ?? 0;
    const ax = positions[ia * 3] ?? 0;
    const ay = positions[ia * 3 + 1] ?? 0;
    const az = positions[ia * 3 + 2] ?? 0;
    const ex1 = (positions[ib * 3] ?? 0) - ax;
    const ey1 = (positions[ib * 3 + 1] ?? 0) - ay;
    const ez1 = (positions[ib * 3 + 2] ?? 0) - az;
    const ex2 = (positions[ic * 3] ?? 0) - ax;
    const ey2 = (positions[ic * 3 + 1] ?? 0) - ay;
    const ez2 = (positions[ic * 3 + 2] ?? 0) - az;
    const nx = ey1 * ez2 - ez1 * ey2;
    const ny = ez1 * ex2 - ex1 * ez2;
    const nz = ex1 * ey2 - ey1 * ex2;
    for (const idx of [ia, ib, ic]) {
      accNormals[idx * 3] = (accNormals[idx * 3] ?? 0) + nx;
      accNormals[idx * 3 + 1] = (accNormals[idx * 3 + 1] ?? 0) + ny;
      accNormals[idx * 3 + 2] = (accNormals[idx * 3 + 2] ?? 0) + nz;
    }
  }
  for (let i = 0; i < vertCount; i++) {
    const nx = accNormals[i * 3] ?? 0;
    const ny = accNormals[i * 3 + 1] ?? 0;
    const nz = accNormals[i * 3 + 2] ?? 1;
    const len = Math.hypot(nx, ny, nz) || 1;
    normals[i * 3] = nx / len;
    normals[i * 3 + 1] = ny / len;
    normals[i * 3 + 2] = nz / len;
  }

  return {
    key: node.key,
    positions,
    normals,
    colors,
    indices,
    gridSegments: segs,
  };
}
