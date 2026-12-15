import type { Vec3 } from '../core/math64';

/**
 * Maximum render-space distance (500 billion meters ~ 3.34 AU) before smoothly
 * compressing distant objects onto a parallax-preserving far shell.
 * Keeps all GPU Float32 coordinates well-behaved alongside logarithmic depth.
 */
export const RENDER_SHELL_THRESHOLD_M = 1e11;
export const RENDER_SHELL_CEILING_M = 5e11;

export interface ProjectedTransform {
  readonly position: Vec3;
  readonly scaleFactor: number;
  readonly realDistanceM: number;
}

/**
 * Project a 64-bit camera-relative meter vector into bounded Three.js render space
 * while preserving exact direction and true angular size.
 */
export function projectRelativeToRenderSpace(
  relMeters: Vec3,
  thresholdM = RENDER_SHELL_THRESHOLD_M,
  ceilingM = RENDER_SHELL_CEILING_M,
): ProjectedTransform {
  const realDistanceM = Math.hypot(relMeters.x, relMeters.y, relMeters.z);
  if (realDistanceM === 0 || !Number.isFinite(realDistanceM)) {
    return { position: { x: 0, y: 0, z: 0 }, scaleFactor: 1, realDistanceM: 0 };
  }

  if (realDistanceM <= thresholdM) {
    return {
      position: relMeters,
      scaleFactor: 1,
      realDistanceM,
    };
  }

  // Smoothly compress [thresholdM, infinity) -> [thresholdM, ceilingM)
  const excess = realDistanceM - thresholdM;
  const span = ceilingM - thresholdM;
  const compressedDist = thresholdM + (span * excess) / (excess + thresholdM * 4);
  const scaleFactor = compressedDist / realDistanceM;

  return {
    position: {
      x: relMeters.x * scaleFactor,
      y: relMeters.y * scaleFactor,
      z: relMeters.z * scaleFactor,
    },
    scaleFactor,
    realDistanceM,
  };
}

export interface ScreenProjection {
  readonly xPct: number;
  readonly yPct: number;
  readonly visible: boolean;
}

/**
 * Convert Three.js Normalized Device Coordinates (ndcX, ndcY in [-1,1], ndcZ in [-1,1])
 * into viewport percentage coordinates for the HUD target-lock reticle.
 */
export function ndcToScreenPct(ndcX: number, ndcY: number, ndcZ: number): ScreenProjection {
  if (
    !Number.isFinite(ndcX) ||
    !Number.isFinite(ndcY) ||
    !Number.isFinite(ndcZ) ||
    ndcZ > 1 ||
    ndcZ < -1
  ) {
    return { xPct: 50, yPct: 50, visible: false };
  }
  const xPct = (ndcX * 0.5 + 0.5) * 100;
  const yPct = (-ndcY * 0.5 + 0.5) * 100;
  const visible = xPct >= 2 && xPct <= 98 && yPct >= 2 && yPct <= 98;
  return { xPct, yPct, visible };
}
