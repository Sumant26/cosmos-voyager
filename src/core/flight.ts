import { C_LIGHT, LIGHT_YEAR_METERS, clamp } from './constants';
import {
  addMetersToUniversePos,
  distanceUniverseMeters,
  normalizeVec3,
  relativeMeters,
  scaleVec3,
  subVec3,
} from './math64';
import type { UniversePos, Vec3 } from './math64';

export interface Quat {
  readonly x: number;
  readonly y: number;
  readonly z: number;
  readonly w: number;
}

export const IDENTITY_QUAT: Quat = { x: 0, y: 0, z: 0, w: 1 };

export interface FlightInput {
  readonly forward: number; // -1..1 (W/S)
  readonly strafe: number; // -1..1 (A/D)
  readonly vertical: number; // -1..1 (Space/Shift or R/F)
  readonly pitch: number; // -1..1
  readonly yaw: number; // -1..1
  readonly roll: number; // -1..1 (Q/E)
  readonly boost: boolean;
}

export const EMPTY_FLIGHT_INPUT: FlightInput = {
  forward: 0,
  strafe: 0,
  vertical: 0,
  pitch: 0,
  yaw: 0,
  roll: 0,
  boost: false,
};

export type BlackHolePhase = 'outside' | 'photon_sphere' | 'crossing_horizon' | 'inside_horizon';
export type SurfaceMode = 'flight' | 'landed' | 'rover';

export interface AutopilotState {
  readonly active: boolean;
  readonly targetId: string | null;
  readonly targetPos: UniversePos | null;
  readonly stopDistanceM: number;
}

export interface SpacecraftState {
  readonly position: UniversePos;
  readonly orientation: Quat;
  readonly velocityMs: Vec3;
  /** Throttle power exponent (-1 = precision 10 m/s, 0 = 100 m/s ... 11 = 1000 ly/s). */
  readonly throttleExponent: number;
  readonly autopilot: AutopilotState;
  readonly blackHolePhase: BlackHolePhase;
  readonly activeWormholeId: string | null;
  /** 0 when outside, 0..1 while traversing throat. */
  readonly wormholeTransitProgress: number;
  readonly surfaceMode?: SurfaceMode;
  readonly landedBodyId?: string | null;
}

/** Multiply two unit quaternions (a * b). */
export function multiplyQuat(a: Quat, b: Quat): Quat {
  return normalizeQuat({
    x: a.w * b.x + a.x * b.w + a.y * b.z - a.z * b.y,
    y: a.w * b.y - a.x * b.z + a.y * b.w + a.z * b.x,
    z: a.w * b.z + a.x * b.y - a.y * b.x + a.z * b.w,
    w: a.w * b.w - a.x * b.x - a.y * b.y - a.z * b.z,
  });
}

export function normalizeQuat(q: Quat): Quat {
  const len = Math.hypot(q.x, q.y, q.z, q.w);
  if (len === 0) return IDENTITY_QUAT;
  return { x: q.x / len, y: q.y / len, z: q.z / len, w: q.w / len };
}

/** Create quaternion from axis (must be unit) and angle in radians. */
export function quatFromAxisAngle(axis: Vec3, angleRad: number): Quat {
  const half = angleRad * 0.5;
  const s = Math.sin(half);
  return {
    x: axis.x * s,
    y: axis.y * s,
    z: axis.z * s,
    w: Math.cos(half),
  };
}

/** Rotate vector v by unit quaternion q. */
export function rotateVec3ByQuat(v: Vec3, q: Quat): Vec3 {
  const ix = q.w * v.x + q.y * v.z - q.z * v.y;
  const iy = q.w * v.y + q.z * v.x - q.x * v.z;
  const iz = q.w * v.z + q.x * v.y - q.y * v.x;
  const iw = -q.x * v.x - q.y * v.y - q.z * v.z;

  return {
    x: ix * q.w + iw * -q.x + iy * -q.z - iz * -q.y,
    y: iy * q.w + iw * -q.y + iz * -q.x - ix * -q.z,
    z: iz * q.w + iw * -q.z + ix * -q.y - iy * -q.x,
  };
}

/** Compute quaternion rotating unit vector `from` to unit vector `to`. */
export function quatLookDirection(forwardDir: Vec3, worldUp: Vec3 = { x: 0, y: 1, z: 0 }): Quat {
  const f = normalizeVec3(forwardDir);
  // Camera looks down -Z, so local -Z aligns with f -> local +Z aligns with -f
  const zAxis = { x: -f.x, y: -f.y, z: -f.z };
  let xAxis = {
    x: worldUp.y * zAxis.z - worldUp.z * zAxis.y,
    y: worldUp.z * zAxis.x - worldUp.x * zAxis.z,
    z: worldUp.x * zAxis.y - worldUp.y * zAxis.x,
  };
  const xLen = Math.hypot(xAxis.x, xAxis.y, xAxis.z);
  if (xLen < 1e-6) {
    xAxis = { x: 1, y: 0, z: 0 };
  } else {
    xAxis = scaleVec3(xAxis, 1 / xLen);
  }
  const yAxis = {
    x: zAxis.y * xAxis.z - zAxis.z * xAxis.y,
    y: zAxis.z * xAxis.x - zAxis.x * xAxis.z,
    z: zAxis.x * xAxis.y - zAxis.y * xAxis.x,
  };

  // Convert 3x3 basis [xAxis, yAxis, zAxis] to quaternion
  const trace = xAxis.x + yAxis.y + zAxis.z;
  if (trace > 0) {
    const s = Math.sqrt(trace + 1.0) * 2;
    return normalizeQuat({
      w: 0.25 * s,
      x: (yAxis.z - zAxis.y) / s,
      y: (zAxis.x - xAxis.z) / s,
      z: (xAxis.y - yAxis.x) / s,
    });
  } else if (xAxis.x > yAxis.y && xAxis.x > zAxis.z) {
    const s = Math.sqrt(1.0 + xAxis.x - yAxis.y - zAxis.z) * 2;
    return normalizeQuat({
      w: (yAxis.z - zAxis.y) / s,
      x: 0.25 * s,
      y: (yAxis.x + xAxis.y) / s,
      z: (zAxis.x + xAxis.z) / s,
    });
  } else if (yAxis.y > zAxis.z) {
    const s = Math.sqrt(1.0 + yAxis.y - xAxis.x - zAxis.z) * 2;
    return normalizeQuat({
      w: (zAxis.x - xAxis.z) / s,
      x: (yAxis.x + xAxis.y) / s,
      y: 0.25 * s,
      z: (zAxis.y + yAxis.z) / s,
    });
  }
  const s = Math.sqrt(1.0 + zAxis.z - xAxis.x - yAxis.y) * 2;
  return normalizeQuat({
    w: (xAxis.y - yAxis.x) / s,
    x: (zAxis.x + xAxis.z) / s,
    y: (zAxis.y + yAxis.z) / s,
    z: 0.25 * s,
  });
}

/**
 * Compute base cruise speed in m/s from throttle exponent (-1..12) and nearest body altitude.
 * Prevents overshooting planetary surfaces while allowing superluminal interstellar transit.
 */
export function computeMaxSpeedMs(
  throttleExponent: number,
  nearestSurfaceAltitudeM?: number,
): number {
  const baseSpeed = Math.pow(10, clamp(throttleExponent + 2, 1, 18.5));
  if (nearestSurfaceAltitudeM === undefined || !Number.isFinite(nearestSurfaceAltitudeM)) {
    return baseSpeed;
  }
  // Cap maximum comfortable cruise speed near planetary surfaces
  const safeAlt = Math.max(nearestSurfaceAltitudeM, 200);
  const surfaceCeiling = safeAlt * 0.65;
  return Math.min(baseSpeed, Math.max(surfaceCeiling, 50));
}

/**
 * Effortless adaptive cruise speed scaling: automatically matches flight velocity
 * to the scale of nearby objects (meters/sec near ground -> km/s in orbit -> AU/s or ly/s in deep space),
 * scaled by the user's throttle bias (`throttleExponent - 3`).
 */
export function computeAdaptiveMaxSpeedMs(
  throttleExponent: number,
  nearestSurfaceAltitudeM?: number,
  nearestDistanceM?: number,
): number {
  const biasScale = Math.pow(10, clamp((throttleExponent - 3) * 0.45, -2.5, 4.5));
  if (nearestSurfaceAltitudeM !== undefined && Number.isFinite(nearestSurfaceAltitudeM)) {
    const safeAlt = Math.max(nearestSurfaceAltitudeM, 60);
    const adaptive = clamp(safeAlt * 0.72 * biasScale, 35, 2e13);
    return adaptive;
  }
  if (nearestDistanceM !== undefined && Number.isFinite(nearestDistanceM)) {
    return clamp(Math.max(nearestDistanceM * 0.35, 1e6) * biasScale, 100, 1e18);
  }
  return computeMaxSpeedMs(throttleExponent, nearestSurfaceAltitudeM);
}

/**
 * Step spacecraft state forward by dtSeconds (pure function, zero side effects).
 */
export function stepSpacecraft(
  state: SpacecraftState,
  input: FlightInput,
  dtSeconds: number,
  nearestSurfaceAltitudeM?: number,
  adaptiveDistanceM?: number,
): SpacecraftState {
  const dt = clamp(dtSeconds, 0, 0.1);
  if (dt === 0) return state;

  // Autopilot guided transit
  if (state.autopilot.active && state.autopilot.targetPos) {
    const toTarget = relativeMeters(state.autopilot.targetPos, state.position);
    const dist = Math.hypot(toTarget.x, toTarget.y, toTarget.z);
    const stopDist = state.autopilot.stopDistanceM;

    if (dist <= stopDist * 1.05) {
      // Arrived cleanly in orbit
      const dir = dist > 0 ? scaleVec3(toTarget, 1 / dist) : { x: 0, y: 0, z: -1 };
      return {
        ...state,
        orientation: quatLookDirection(dir),
        velocityMs: { x: 0, y: 0, z: 0 },
        autopilot: {
          ...state.autopilot,
          active: false,
        },
      };
    }

    const remaining = dist - stopDist;
    // Exponential approach (~1.8s characteristic arrival time regardless of AU vs Mly scale)
    const desiredSpeed = Math.max(remaining * 1.45, Math.min(remaining / dt, 100));
    const dir = scaleVec3(toTarget, 1 / dist);
    const stepDist = Math.min(desiredSpeed * dt, remaining);
    const velocityMs = scaleVec3(dir, stepDist / dt);

    return {
      ...state,
      position: addMetersToUniversePos(state.position, scaleVec3(dir, stepDist)),
      orientation: quatLookDirection(dir),
      velocityMs,
    };
  }

  // Manual 6-DOF control
  const rotRate = 1.45; // rad/s
  let orientation = state.orientation;

  if (input.pitch !== 0) {
    const localRight = rotateVec3ByQuat({ x: 1, y: 0, z: 0 }, orientation);
    orientation = multiplyQuat(
      quatFromAxisAngle(localRight, input.pitch * rotRate * dt),
      orientation,
    );
  }
  if (input.yaw !== 0) {
    const localUp = rotateVec3ByQuat({ x: 0, y: 1, z: 0 }, orientation);
    orientation = multiplyQuat(quatFromAxisAngle(localUp, input.yaw * rotRate * dt), orientation);
  }
  if (input.roll !== 0) {
    const localFwd = rotateVec3ByQuat({ x: 0, y: 0, z: -1 }, orientation);
    orientation = multiplyQuat(quatFromAxisAngle(localFwd, input.roll * rotRate * dt), orientation);
  }

  const forward = rotateVec3ByQuat({ x: 0, y: 0, z: -1 }, orientation);
  const right = rotateVec3ByQuat({ x: 1, y: 0, z: 0 }, orientation);
  const up = rotateVec3ByQuat({ x: 0, y: 1, z: 0 }, orientation);

  const baseCruise =
    adaptiveDistanceM !== undefined
      ? computeAdaptiveMaxSpeedMs(
          state.throttleExponent,
          nearestSurfaceAltitudeM,
          adaptiveDistanceM,
        )
      : computeMaxSpeedMs(state.throttleExponent, nearestSurfaceAltitudeM);
  const maxSpeed = baseCruise * (input.boost ? 4 : 1);

  const thrustDir = {
    x: forward.x * input.forward + right.x * input.strafe + up.x * input.vertical,
    y: forward.y * input.forward + right.y * input.strafe + up.y * input.vertical,
    z: forward.z * input.forward + right.z * input.strafe + up.z * input.vertical,
  };

  const hasInput =
    Math.abs(input.forward) > 0.001 ||
    Math.abs(input.strafe) > 0.001 ||
    Math.abs(input.vertical) > 0.001;

  const targetVelocity = hasInput
    ? scaleVec3(normalizeVec3(thrustDir), maxSpeed)
    : { x: 0, y: 0, z: 0 };

  // Smooth inertial damping (spacecraft fly-by-wire inertia)
  const blend = 1 - Math.exp(-dt * (hasInput ? 4.5 : 3.2));
  const velocityMs: Vec3 = {
    x: state.velocityMs.x + (targetVelocity.x - state.velocityMs.x) * blend,
    y: state.velocityMs.y + (targetVelocity.y - state.velocityMs.y) * blend,
    z: state.velocityMs.z + (targetVelocity.z - state.velocityMs.z) * blend,
  };

  const deltaM = scaleVec3(velocityMs, dt);
  const nextPos = addMetersToUniversePos(state.position, deltaM);

  return {
    ...state,
    position: nextPos,
    orientation,
    velocityMs,
  };
}

/** Evaluate whether ship is approaching/inside a black hole horizon. */
export function evaluateBlackHolePhase(
  distanceToCenterM: number,
  eventHorizonRadiusM: number,
): BlackHolePhase {
  if (eventHorizonRadiusM <= 0) return 'outside';
  const ratio = distanceToCenterM / eventHorizonRadiusM;
  if (ratio <= 0.98) return 'inside_horizon';
  if (ratio <= 1.15) return 'crossing_horizon';
  if (ratio <= 2.4) return 'photon_sphere';
  return 'outside';
}

/** Evaluate wormhole proximity & handle throat traversal teleportation. */
export function evaluateWormholeTransit(
  shipPos: UniversePos,
  wormholeId: string,
  entrancePos: UniversePos,
  exitPos: UniversePos,
  throatRadiusM: number,
  prevProgress: number,
  dtSeconds: number,
): {
  readonly position: UniversePos;
  readonly activeWormholeId: string | null;
  readonly wormholeTransitProgress: number;
  readonly completedTransit: boolean;
} {
  const distM = distanceUniverseMeters(shipPos, entrancePos);
  if (distM <= throatRadiusM * 1.15 || prevProgress > 0) {
    const nextProgress = clamp(prevProgress + dtSeconds * 0.55, 0, 1);
    if (nextProgress >= 1) {
      // Emerge cleanly outside the exit aperture
      const offset = subVec3({ x: 0, y: 0, z: throatRadiusM * 3.5 }, { x: 0, y: 0, z: 0 });
      return {
        position: addMetersToUniversePos(exitPos, offset),
        activeWormholeId: null,
        wormholeTransitProgress: 0,
        completedTransit: true,
      };
    }
    return {
      position: shipPos,
      activeWormholeId: wormholeId,
      wormholeTransitProgress: nextProgress,
      completedTransit: false,
    };
  }
  return {
    position: shipPos,
    activeWormholeId: null,
    wormholeTransitProgress: 0,
    completedTransit: false,
  };
}

export function isSuperluminal(speedMs: number): boolean {
  return speedMs > C_LIGHT;
}

export function speedInLightYearsPerSec(speedMs: number): number {
  return speedMs / LIGHT_YEAR_METERS;
}

export interface SurfaceContactResult {
  readonly position: UniversePos;
  readonly velocityMs: Vec3;
  readonly surfaceMode: SurfaceMode;
  readonly landedBodyId: string | null;
}

/**
 * Enforce planetary surface collision / soft landing & liftoff transitions.
 * Prevents the ship from clipping below real planetary terrain elevation.
 */
export function evaluatePlanetarySurfaceContact(
  shipPos: UniversePos,
  velocityMs: Vec3,
  bodyId: string,
  bodyPos: UniversePos,
  surfaceRadiusM: number,
  currentMode: SurfaceMode,
  verticalThrust: number,
): SurfaceContactResult {
  const rel = relativeMeters(shipPos, bodyPos);
  const r = Math.hypot(rel.x, rel.y, rel.z);
  const clearanceM = 2.4;
  const minRadiusM = surfaceRadiusM + clearanceM;

  if (r <= 0 || r > minRadiusM + 12) {
    return {
      position: shipPos,
      velocityMs,
      surfaceMode: 'flight',
      landedBodyId: null,
    };
  }

  // Liftoff when upward vertical thruster is engaged
  if (verticalThrust > 0.15) {
    const nx = rel.x / r;
    const ny = rel.y / r;
    const nz = rel.z / r;
    const liftPos = addMetersToUniversePos(bodyPos, {
      x: nx * (minRadiusM + 14),
      y: ny * (minRadiusM + 14),
      z: nz * (minRadiusM + 14),
    });
    return {
      position: liftPos,
      velocityMs: { x: nx * 35, y: ny * 35, z: nz * 35 },
      surfaceMode: 'flight',
      landedBodyId: null,
    };
  }

  if (r <= minRadiusM + 1.5) {
    const nx = rel.x / r;
    const ny = rel.y / r;
    const nz = rel.z / r;
    const clampedPos = addMetersToUniversePos(bodyPos, {
      x: nx * minRadiusM,
      y: ny * minRadiusM,
      z: nz * minRadiusM,
    });
    // Strip inward radial velocity
    const radialVel = velocityMs.x * nx + velocityMs.y * ny + velocityMs.z * nz;
    const nextVel =
      radialVel < 0
        ? {
            x: velocityMs.x - radialVel * nx,
            y: velocityMs.y - radialVel * ny,
            z: velocityMs.z - radialVel * nz,
          }
        : velocityMs;

    const nextMode: SurfaceMode = currentMode === 'rover' ? 'rover' : 'landed';
    return {
      position: clampedPos,
      velocityMs: nextMode === 'landed' ? { x: 0, y: 0, z: 0 } : nextVel,
      surfaceMode: nextMode,
      landedBodyId: bodyId,
    };
  }

  return {
    position: shipPos,
    velocityMs,
    surfaceMode: currentMode === 'flight' ? 'flight' : currentMode,
    landedBodyId: currentMode === 'flight' ? null : bodyId,
  };
}

/**
 * Drive along a planet/moon's curved tangent plane in Rover surface mode.
 */
export function stepSurfaceRover(
  state: SpacecraftState,
  input: FlightInput,
  bodyPos: UniversePos,
  surfaceRadiusM: number,
  dtSeconds: number,
): SpacecraftState {
  const dt = clamp(dtSeconds, 0, 0.1);
  if (dt === 0) return state;

  const rel = relativeMeters(state.position, bodyPos);
  const r = Math.hypot(rel.x, rel.y, rel.z) || 1;
  const normal = { x: rel.x / r, y: rel.y / r, z: rel.z / r };

  // Steer around local surface normal (A/D or Yaw)
  const steer = input.yaw - input.strafe * 0.85;
  let orientation = state.orientation;
  if (Math.abs(steer) > 0.001) {
    orientation = multiplyQuat(quatFromAxisAngle(normal, steer * 1.35 * dt), orientation);
  }
  if (Math.abs(input.pitch) > 0.001) {
    const localRight = rotateVec3ByQuat({ x: 1, y: 0, z: 0 }, orientation);
    orientation = multiplyQuat(quatFromAxisAngle(localRight, input.pitch * 0.9 * dt), orientation);
  }

  const fwd3D = rotateVec3ByQuat({ x: 0, y: 0, z: -1 }, orientation);
  // Project forward direction onto tangent plane
  const dotN = fwd3D.x * normal.x + fwd3D.y * normal.y + fwd3D.z * normal.z;
  const tangentFwd = normalizeVec3({
    x: fwd3D.x - dotN * normal.x,
    y: fwd3D.y - dotN * normal.y,
    z: fwd3D.z - dotN * normal.z,
  });

  const roverSpeedMs = (input.boost ? 95 : 28) * input.forward;
  const vel = scaleVec3(tangentFwd, roverSpeedMs);
  const moved = addMetersToUniversePos(state.position, scaleVec3(vel, dt));
  const movedRel = relativeMeters(moved, bodyPos);
  const movedLen = Math.hypot(movedRel.x, movedRel.y, movedRel.z) || 1;
  const targetR = surfaceRadiusM + 2.4;

  const snappedPos = addMetersToUniversePos(bodyPos, {
    x: (movedRel.x / movedLen) * targetR,
    y: (movedRel.y / movedLen) * targetR,
    z: (movedRel.z / movedLen) * targetR,
  });

  return {
    ...state,
    position: snappedPos,
    orientation,
    velocityMs: vel,
    surfaceMode: 'rover',
  };
}

/**
 * Compute a velocity-matched circular viewing orbit step around a moving target.
 */
export function stepOrbitLock(
  targetPos: UniversePos,
  orbitRadiusM: number,
  prevPhaseRad: number,
  dtSeconds: number,
  angularSpeedRadPerSec = 0.16,
): {
  readonly position: UniversePos;
  readonly orientation: Quat;
  readonly velocityMs: Vec3;
  readonly nextPhaseRad: number;
} {
  const dt = clamp(dtSeconds, 0, 0.1);
  const nextPhaseRad = (prevPhaseRad + angularSpeedRadPerSec * dt) % (Math.PI * 2);
  const r = Math.max(orbitRadiusM, 500);
  const offset = {
    x: Math.cos(nextPhaseRad) * r,
    y: r * 0.18 * Math.sin(nextPhaseRad * 0.5),
    z: Math.sin(nextPhaseRad) * r,
  };
  const position = addMetersToUniversePos(targetPos, offset);
  const lookDir = normalizeVec3({ x: -offset.x, y: -offset.y, z: -offset.z });
  const tangentSpeed = r * angularSpeedRadPerSec;
  const velocityMs = {
    x: -Math.sin(nextPhaseRad) * tangentSpeed,
    y: 0,
    z: Math.cos(nextPhaseRad) * tangentSpeed,
  };
  return {
    position,
    orientation: quatLookDirection(lookDir),
    velocityMs,
    nextPhaseRad,
  };
}
