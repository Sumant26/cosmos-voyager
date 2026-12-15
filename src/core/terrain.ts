import { DEG_TO_RAD, RAD_TO_DEG, clamp } from './constants';
import type { PlanetRecord, PlanetaryLandmark } from './catalog/types';

/**
 * Deterministic 3D spherical terrain elevation & landmark evaluator.
 * Produces seamless sphere heights (no UV pole pinching) anchored to each body's
 * real NASA min/max elevation range and real planetary landmarks.
 */

function hash3(ix: number, iy: number, iz: number, seed: number): number {
  let n =
    Math.imul(ix, 374761393) +
    Math.imul(iy, 668265263) +
    Math.imul(iz, 2147483647) +
    Math.imul(seed, 1597334677);
  n = (n ^ (n >>> 13)) >>> 0;
  n = Math.imul(n, 1274126177) >>> 0;
  return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
}

function smoothstep(t: number): number {
  return t * t * (3 - 2 * t);
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

/** Smooth 3D value noise in [-1, 1]. */
export function valueNoise3D(x: number, y: number, z: number, seed: number): number {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const iz = Math.floor(z);

  const fx = smoothstep(x - ix);
  const fy = smoothstep(y - iy);
  const fz = smoothstep(z - iz);

  const c000 = hash3(ix, iy, iz, seed);
  const c100 = hash3(ix + 1, iy, iz, seed);
  const c010 = hash3(ix, iy + 1, iz, seed);
  const c110 = hash3(ix + 1, iy + 1, iz, seed);
  const c001 = hash3(ix, iy, iz + 1, seed);
  const c101 = hash3(ix + 1, iy, iz + 1, seed);
  const c011 = hash3(ix, iy + 1, iz + 1, seed);
  const c111 = hash3(ix + 1, iy + 1, iz + 1, seed);

  const x00 = lerp(c000, c100, fx);
  const x10 = lerp(c010, c110, fx);
  const x01 = lerp(c001, c101, fx);
  const x11 = lerp(c011, c111, fx);

  const y0 = lerp(x00, x10, fy);
  const y1 = lerp(x01, x11, fy);

  return lerp(y0, y1, fz) * 2 - 1;
}

/** Multi-octave fractional Brownian motion in [-1, 1]. */
export function fbm3D(x: number, y: number, z: number, seed: number, octaves = 5): number {
  let sum = 0;
  let amp = 0.5;
  let freq = 1;
  let norm = 0;
  for (let i = 0; i < octaves; i++) {
    sum += amp * valueNoise3D(x * freq, y * freq, z * freq, seed + i * 31);
    norm += amp;
    amp *= 0.5;
    freq *= 2.03;
  }
  return norm > 0 ? sum / norm : 0;
}

/** Convert unit sphere normal (Y-up planetocentric) to latitude and east longitude in degrees. */
export function normalToLatLonDeg(
  nx: number,
  ny: number,
  nz: number,
): {
  readonly latDeg: number;
  readonly lonDeg: number;
} {
  const latDeg = Math.asin(clamp(ny, -1, 1)) * RAD_TO_DEG;
  let lonDeg = Math.atan2(-nz, nx) * RAD_TO_DEG;
  if (lonDeg < 0) lonDeg += 360;
  return { latDeg, lonDeg };
}

/** Convert planetocentric lat/lon (degrees) to unit normal vector. */
export function latLonDegToNormal(
  latDeg: number,
  lonDeg: number,
): {
  readonly x: number;
  readonly y: number;
  readonly z: number;
} {
  const lat = latDeg * DEG_TO_RAD;
  const lon = lonDeg * DEG_TO_RAD;
  const cosLat = Math.cos(lat);
  return {
    x: cosLat * Math.cos(lon),
    y: Math.sin(lat),
    z: -cosLat * Math.sin(lon),
  };
}

/** Great-circle angular distance in degrees between two unit normals. */
export function angularDistanceDeg(
  ax: number,
  ay: number,
  az: number,
  bx: number,
  by: number,
  bz: number,
): number {
  const dot = clamp(ax * bx + ay * by + az * bz, -1, 1);
  return Math.acos(dot) * RAD_TO_DEG;
}

function evaluateLandmarkContribution(
  nx: number,
  ny: number,
  nz: number,
  landmark: PlanetaryLandmark,
): number {
  const target = latLonDegToNormal(landmark.latDeg, landmark.lonDeg);
  const distDeg = angularDistanceDeg(nx, ny, nz, target.x, target.y, target.z);
  if (distDeg >= landmark.radiusDeg * 1.5) return 0;

  const u = distDeg / landmark.radiusDeg;

  if (landmark.kind === 'crater' || landmark.kind === 'landing_site') {
    // Bowl depression with raised ejecta rim near u = 0.85..1.15
    if (u < 0.8) {
      const bowl = 1 - (u / 0.8) * (u / 0.8);
      return landmark.elevationM * bowl;
    }
    const rim = Math.exp(-Math.pow((u - 0.92) / 0.18, 2));
    return Math.abs(landmark.elevationM) * 0.25 * rim;
  }

  // Smooth Gaussian dome / basin / canyon profile
  const falloff = Math.exp(-u * u * 2.2);
  return landmark.elevationM * falloff;
}

/**
 * Evaluate exact planetary surface elevation in meters at unit normal (nx, ny, nz).
 * Combines real-range procedural macro/detail noise with real landmark topography.
 */
export function samplePlanetElevationM(
  planet: PlanetRecord,
  nx: number,
  ny: number,
  nz: number,
): number {
  if (planet.isGasGiant) return 0;

  const baseNoise = fbm3D(nx * 2.6, ny * 2.6, nz * 2.6, planet.seed, 5);
  const ridged = 1 - Math.abs(fbm3D(nx * 7.5, ny * 7.5, nz * 7.5, planet.seed + 101, 4));
  const combined = baseNoise * 0.65 + (ridged * 2 - 1) * 0.25;

  const baseSpan =
    Math.min(
      Math.max(Math.abs(planet.minElevationM), 2_000),
      Math.max(Math.abs(planet.maxElevationM), 2_000),
    ) * 0.48;
  let elevation = combined * baseSpan;

  for (const landmark of planet.landmarks) {
    elevation += evaluateLandmarkContribution(nx, ny, nz, landmark);
  }

  return clamp(elevation, planet.minElevationM, planet.maxElevationM);
}

/**
 * Find the nearest named real landmark to a given surface unit normal.
 */
export function findNearestLandmark(
  planet: PlanetRecord,
  nx: number,
  ny: number,
  nz: number,
): { readonly landmark: PlanetaryLandmark; readonly distanceDeg: number } | null {
  let best: { landmark: PlanetaryLandmark; distanceDeg: number } | null = null;
  for (const landmark of planet.landmarks) {
    const t = latLonDegToNormal(landmark.latDeg, landmark.lonDeg);
    const d = angularDistanceDeg(nx, ny, nz, t.x, t.y, t.z);
    if (!best || d < best.distanceDeg) {
      best = { landmark, distanceDeg: d };
    }
  }
  return best;
}
