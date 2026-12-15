import { LIGHT_YEAR_METERS } from './constants';

/**
 * Immutable 3D vector in IEEE-754 64-bit floating point.
 */
export interface Vec3 {
  readonly x: number;
  readonly y: number;
  readonly z: number;
}

/**
 * Dual-scale universe position eliminating Float32 and Float64 precision loss
 * across observable-universe scales (meters up to billions of light-years).
 *
 * Total position = sectorLy * LIGHT_YEAR_METERS + offsetM
 * Whenever |offsetM| exceeds SECTOR_THRESHOLD_M, excess is folded into sectorLy.
 */
export interface UniversePos {
  readonly sectorLy: Vec3;
  readonly offsetM: Vec3;
}

/** Threshold (0.01 light-year in meters) above which offsetM folds into sectorLy. */
export const SECTOR_FOLD_THRESHOLD_M = 0.01 * LIGHT_YEAR_METERS;

export const ZERO_VEC3: Vec3 = { x: 0, y: 0, z: 0 };

export function vec3(x: number, y: number, z: number): Vec3 {
  return { x, y, z };
}

export function addVec3(a: Vec3, b: Vec3): Vec3 {
  return { x: a.x + b.x, y: a.y + b.y, z: a.z + b.z };
}

export function subVec3(a: Vec3, b: Vec3): Vec3 {
  return { x: a.x - b.x, y: a.y - b.y, z: a.z - b.z };
}

export function scaleVec3(v: Vec3, s: number): Vec3 {
  return { x: v.x * s, y: v.y * s, z: v.z * s };
}

export function dotVec3(a: Vec3, b: Vec3): number {
  return a.x * b.x + a.y * b.y + a.z * b.z;
}

export function crossVec3(a: Vec3, b: Vec3): Vec3 {
  return {
    x: a.y * b.z - a.z * b.y,
    y: a.z * b.x - a.x * b.z,
    z: a.x * b.y - a.y * b.x,
  };
}

export function lengthSqVec3(v: Vec3): number {
  return v.x * v.x + v.y * v.y + v.z * v.z;
}

export function lengthVec3(v: Vec3): number {
  return Math.hypot(v.x, v.y, v.z);
}

export function normalizeVec3(v: Vec3): Vec3 {
  const len = lengthVec3(v);
  if (len === 0) return ZERO_VEC3;
  return { x: v.x / len, y: v.y / len, z: v.z / len };
}

export function lerpVec3(a: Vec3, b: Vec3, t: number): Vec3 {
  return {
    x: a.x + (b.x - a.x) * t,
    y: a.y + (b.y - a.y) * t,
    z: a.z + (b.z - a.z) * t,
  };
}

/** Create a normalized UniversePos from light-year coordinates and optional meter offset. */
export function universePosFromLy(sectorLy: Vec3, offsetM: Vec3 = ZERO_VEC3): UniversePos {
  return normalizeUniversePos({ sectorLy, offsetM });
}

/** Create a normalized UniversePos from meter coordinates near the Solar System origin. */
export function universePosFromMeters(offsetM: Vec3): UniversePos {
  return normalizeUniversePos({ sectorLy: ZERO_VEC3, offsetM });
}

/**
 * Fold large meter offsets into integer/exact light-year steps so offsetM stays bounded,
 * preserving sub-millimeter precision everywhere in the universe.
 */
export function normalizeUniversePos(pos: UniversePos): UniversePos {
  let sx = pos.sectorLy.x;
  let sy = pos.sectorLy.y;
  let sz = pos.sectorLy.z;
  let ox = pos.offsetM.x;
  let oy = pos.offsetM.y;
  let oz = pos.offsetM.z;

  if (Math.abs(ox) >= SECTOR_FOLD_THRESHOLD_M) {
    const step = Math.trunc(ox / LIGHT_YEAR_METERS);
    if (step !== 0) {
      sx += step;
      ox -= step * LIGHT_YEAR_METERS;
    } else {
      const frac = ox / LIGHT_YEAR_METERS;
      sx += frac;
      ox = 0;
    }
  }
  if (Math.abs(oy) >= SECTOR_FOLD_THRESHOLD_M) {
    const step = Math.trunc(oy / LIGHT_YEAR_METERS);
    if (step !== 0) {
      sy += step;
      oy -= step * LIGHT_YEAR_METERS;
    } else {
      const frac = oy / LIGHT_YEAR_METERS;
      sy += frac;
      oy = 0;
    }
  }
  if (Math.abs(oz) >= SECTOR_FOLD_THRESHOLD_M) {
    const step = Math.trunc(oz / LIGHT_YEAR_METERS);
    if (step !== 0) {
      sz += step;
      oz -= step * LIGHT_YEAR_METERS;
    } else {
      const frac = oz / LIGHT_YEAR_METERS;
      sz += frac;
      oz = 0;
    }
  }

  return {
    sectorLy: { x: sx, y: sy, z: sz },
    offsetM: { x: ox, y: oy, z: oz },
  };
}

/** Add a meter displacement vector to a UniversePos and normalize. */
export function addMetersToUniversePos(pos: UniversePos, deltaM: Vec3): UniversePos {
  return normalizeUniversePos({
    sectorLy: pos.sectorLy,
    offsetM: addVec3(pos.offsetM, deltaM),
  });
}

/**
 * Exact camera-relative vector in meters: (target - origin).
 * Subtracts sector_ly first while still in light-years before scaling to meters,
 * preventing catastrophic cancellation when both positions are far from Sol.
 */
export function relativeMeters(target: UniversePos, origin: UniversePos): Vec3 {
  const dSectorX = target.sectorLy.x - origin.sectorLy.x;
  const dSectorY = target.sectorLy.y - origin.sectorLy.y;
  const dSectorZ = target.sectorLy.z - origin.sectorLy.z;

  return {
    x: dSectorX * LIGHT_YEAR_METERS + (target.offsetM.x - origin.offsetM.x),
    y: dSectorY * LIGHT_YEAR_METERS + (target.offsetM.y - origin.offsetM.y),
    z: dSectorZ * LIGHT_YEAR_METERS + (target.offsetM.z - origin.offsetM.z),
  };
}

/** Euclidean distance in meters between two UniversePos values. */
export function distanceUniverseMeters(a: UniversePos, b: UniversePos): number {
  return lengthVec3(relativeMeters(a, b));
}

/** Euclidean distance in light-years between two UniversePos values. */
export function distanceUniverseLy(a: UniversePos, b: UniversePos): number {
  const dx = a.sectorLy.x - b.sectorLy.x + (a.offsetM.x - b.offsetM.x) / LIGHT_YEAR_METERS;
  const dy = a.sectorLy.y - b.sectorLy.y + (a.offsetM.y - b.offsetM.y) / LIGHT_YEAR_METERS;
  const dz = a.sectorLy.z - b.sectorLy.z + (a.offsetM.z - b.offsetM.z) / LIGHT_YEAR_METERS;
  return Math.hypot(dx, dy, dz);
}
