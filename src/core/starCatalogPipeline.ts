import { clamp, kelvinToRgb } from './constants';
import { equatorialToCartesian, galacticToEquatorial } from './coordinates';
import type { StarRecord } from './catalog/types';

/**
 * Pure TypeScript star-catalog packing & proper-motion propagation pipeline.
 * Replaces external Python ETL scripts by producing compact Float32Array chunks
 * directly in strict TypeScript for both runtime Web Workers and CLI chunk validation.
 *
 * Binary stride (8 floats per star):
 * [dirX, dirY, dirZ, r, g, b, size, distanceLy]
 */
export const STAR_RECORD_FLOAT_STRIDE = 8;

export interface PackedStarChunk {
  readonly count: number;
  readonly buffer: Float32Array;
}

export interface PropagatedEquatorial {
  readonly raDeg: number;
  readonly decDeg: number;
}

/**
 * Propagate ICRS J2000 star coordinates using Gaia/Hipparcos proper motion (mas/yr).
 */
export function propagateStarEquatorial(
  star: Pick<StarRecord, 'raDeg' | 'decDeg' | 'pmRaMasYr' | 'pmDecMasYr'>,
  daysSinceJ2000: number,
): PropagatedEquatorial {
  const years = daysSinceJ2000 / 365.25;
  const pmRa = star.pmRaMasYr ?? 0;
  const pmDec = star.pmDecMasYr ?? 0;
  if (years === 0 || (pmRa === 0 && pmDec === 0)) {
    return { raDeg: star.raDeg, decDeg: star.decDeg };
  }

  const masToDeg = 1 / 3_600_000;
  const decRad = (star.decDeg * Math.PI) / 180;
  const cosDec = Math.max(Math.abs(Math.cos(decRad)), 1e-4);

  const dDecDeg = pmDec * years * masToDeg;
  const dRaDeg = (pmRa * years * masToDeg) / cosDec;

  let raDeg = (star.raDeg + dRaDeg) % 360;
  if (raDeg < 0) raDeg += 360;
  const decDeg = clamp(star.decDeg + dDecDeg, -89.999, 89.999);

  return { raDeg, decDeg };
}

function createRng(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (Math.imul(1664525, s) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/**
 * Pack real catalog stars + high-density Milky Way Gaia-distribution starfield
 * into a single Float32Array binary chunk ready for zero-copy Web Worker transfer.
 */
export function packStarCatalogBinary(
  catalogStars: readonly StarRecord[],
  backgroundCount = 50_000,
  daysSinceJ2000 = 0,
  seed = 20260712,
): PackedStarChunk {
  const activeCatalog = catalogStars.filter((s) => s.distanceLy > 0);
  const total = activeCatalog.length + Math.max(0, backgroundCount);
  const buffer = new Float32Array(total * STAR_RECORD_FLOAT_STRIDE);

  let ptr = 0;
  for (const s of activeCatalog) {
    const eq = propagateStarEquatorial(s, daysSinceJ2000);
    const dir = equatorialToCartesian(eq.raDeg, eq.decDeg, 1);
    const rgb = kelvinToRgb(s.temperatureK);
    const boost = clamp(1.45 - s.apparentMag * 0.08, 0.55, 1.55);
    const size = clamp(6.8 - s.apparentMag * 0.55, 2.2, 8.8);

    const base = ptr * STAR_RECORD_FLOAT_STRIDE;
    buffer[base] = dir.x;
    buffer[base + 1] = dir.y;
    buffer[base + 2] = dir.z;
    buffer[base + 3] = rgb.r * boost;
    buffer[base + 4] = rgb.g * boost;
    buffer[base + 5] = rgb.b * boost;
    buffer[base + 6] = size;
    buffer[base + 7] = s.distanceLy;
    ptr++;
  }

  const rng = createRng(seed);
  const temperatures = [2800, 3400, 4200, 5100, 5800, 6800, 8600, 12500, 22000, 31000];

  for (let i = 0; i < backgroundCount; i++) {
    const pop = rng();
    let lDeg: number;
    let bDeg: number;

    if (pop < 0.78) {
      // Spiral disk + Sagittarius Galactic Center bulge concentration
      const u = rng();
      if (u < 0.28) {
        lDeg = ((rng() + rng()) * 0.5 - 0.5) * 65;
      } else {
        // 4 logarithmic spiral arm density peaks along galactic longitude
        const armIdx = Math.floor(rng() * 4);
        lDeg = armIdx * 90 + (rng() - 0.5) * 58 + (rng() - 0.5) * 28;
      }
      lDeg = ((lDeg % 360) + 360) % 360;
      bDeg = ((rng() + rng() + rng() + rng()) / 4 - 0.5) * 28;
    } else {
      // Isotropic stellar halo
      lDeg = rng() * 360;
      bDeg = Math.asin(rng() * 2 - 1) * (180 / Math.PI);
    }

    const eq = galacticToEquatorial(lDeg, bDeg);
    const dir = equatorialToCartesian(eq.raDeg, eq.decDeg, 1);
    const distanceLy = 20 + Math.pow(rng(), 2.1) * 32_000;
    const tempIdx = Math.min(
      temperatures.length - 1,
      Math.floor(Math.pow(rng(), 1.75) * temperatures.length),
    );
    const temp = temperatures[tempIdx] ?? 5800;
    const apparentMag = 1.6 + Math.pow(rng(), 0.75) * 7.4;

    const rgb = kelvinToRgb(temp);
    const brightness = clamp(1.15 - apparentMag * 0.105, 0.22, 1.0);
    const size = clamp(3.6 - apparentMag * 0.28, 1.1, 4.3);

    const base = ptr * STAR_RECORD_FLOAT_STRIDE;
    buffer[base] = dir.x;
    buffer[base + 1] = dir.y;
    buffer[base + 2] = dir.z;
    buffer[base + 3] = rgb.r * brightness;
    buffer[base + 4] = rgb.g * brightness;
    buffer[base + 5] = rgb.b * brightness;
    buffer[base + 6] = size;
    buffer[base + 7] = distanceLy;
    ptr++;
  }

  return { count: total, buffer };
}

export interface UnpackedStarVertexBuffers {
  readonly positions: Float32Array;
  readonly colors: Float32Array;
  readonly sizes: Float32Array;
}

/**
 * Expand packed star chunk onto a celestial sphere of radius `skyRadiusM`
 * for direct WebGL BufferAttribute upload.
 */
export function unpackStarChunkToAttributes(
  chunk: PackedStarChunk,
  skyRadiusM = 4.2e11,
): UnpackedStarVertexBuffers {
  const positions = new Float32Array(chunk.count * 3);
  const colors = new Float32Array(chunk.count * 3);
  const sizes = new Float32Array(chunk.count);

  for (let i = 0; i < chunk.count; i++) {
    const src = i * STAR_RECORD_FLOAT_STRIDE;
    const dst = i * 3;
    positions[dst] = (chunk.buffer[src] ?? 0) * skyRadiusM;
    positions[dst + 1] = (chunk.buffer[src + 1] ?? 0) * skyRadiusM;
    positions[dst + 2] = (chunk.buffer[src + 2] ?? 0) * skyRadiusM;

    colors[dst] = chunk.buffer[src + 3] ?? 1;
    colors[dst + 1] = chunk.buffer[src + 4] ?? 1;
    colors[dst + 2] = chunk.buffer[src + 5] ?? 1;

    sizes[i] = chunk.buffer[src + 6] ?? 2;
  }

  return { positions, colors, sizes };
}
