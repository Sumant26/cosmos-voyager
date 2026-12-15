import { describe, expect, it } from 'vitest';
import { C_LIGHT, LIGHT_YEAR_METERS } from '../../src/core/constants';
import {
  EMPTY_FLIGHT_INPUT,
  IDENTITY_QUAT,
  computeAdaptiveMaxSpeedMs,
  computeMaxSpeedMs,
  evaluateBlackHolePhase,
  evaluatePlanetarySurfaceContact,
  evaluateWormholeTransit,
  isSuperluminal,
  multiplyQuat,
  normalizeQuat,
  quatFromAxisAngle,
  quatLookDirection,
  rotateVec3ByQuat,
  speedInLightYearsPerSec,
  stepSpacecraft,
  stepSurfaceRover,
} from '../../src/core/flight';
import type { SpacecraftState } from '../../src/core/flight';
import { universePosFromMeters } from '../../src/core/math64';

describe('spacecraft 6-DOF flight, autopilot, black hole & wormhole transit', () => {
  const baseState: SpacecraftState = {
    position: universePosFromMeters({ x: 0, y: 0, z: 0 }),
    orientation: IDENTITY_QUAT,
    velocityMs: { x: 0, y: 0, z: 0 },
    throttleExponent: 3,
    autopilot: { active: false, targetId: null, targetPos: null, stopDistanceM: 0 },
    blackHolePhase: 'outside',
    activeWormholeId: null,
    wormholeTransitProgress: 0,
  };

  it('rotates vectors cleanly with unit quaternions', () => {
    const q = quatFromAxisAngle({ x: 0, y: 1, z: 0 }, Math.PI / 2);
    const rotated = rotateVec3ByQuat({ x: 0, y: 0, z: -1 }, q);
    expect(rotated.x).toBeCloseTo(-1, 6);
    expect(rotated.z).toBeCloseTo(0, 6);

    const combined = multiplyQuat(q, q);
    const rotated180 = rotateVec3ByQuat({ x: 0, y: 0, z: -1 }, combined);
    expect(rotated180.z).toBeCloseTo(1, 6);

    expect(normalizeQuat({ x: 0, y: 0, z: 0, w: 0 })).toEqual(IDENTITY_QUAT);

    const lookRight = quatLookDirection({ x: 1, y: 0, z: 0 });
    const fwd = rotateVec3ByQuat({ x: 0, y: 0, z: -1 }, lookRight);
    expect(fwd.x).toBeCloseTo(1, 5);
  });

  it('caps cruise speed near planetary surfaces and unlocks superluminal speed in deep space', () => {
    const nearGround = computeMaxSpeedMs(10, 1000);
    const deepSpace = computeMaxSpeedMs(10);
    expect(nearGround).toBeLessThan(1000);
    expect(deepSpace).toBeGreaterThan(C_LIGHT);
    expect(isSuperluminal(deepSpace)).toBe(true);
    expect(speedInLightYearsPerSec(LIGHT_YEAR_METERS)).toBeCloseTo(1, 10);

    // Adaptive cruise automatically scales speed from surface to deep space
    const adaptiveNear = computeAdaptiveMaxSpeedMs(3, 1_000, 1_000);
    const adaptiveFar = computeAdaptiveMaxSpeedMs(3, undefined, 1e13);
    expect(adaptiveNear).toBeLessThan(1_000);
    expect(adaptiveFar).toBeGreaterThan(1e10);
  });

  it('accelerates forward under manual thrust and steers with pitch/yaw/roll', () => {
    const next = stepSpacecraft(
      baseState,
      { ...EMPTY_FLIGHT_INPUT, forward: 1, pitch: 0.5, yaw: -0.5, roll: 0.25, boost: true },
      0.05,
    );
    expect(next.position.offsetM.z).toBeLessThan(0);
    expect(next.orientation).not.toEqual(IDENTITY_QUAT);
  });

  it('approaches and halts cleanly on autopilot arrival', () => {
    const apState: SpacecraftState = {
      ...baseState,
      autopilot: {
        active: true,
        targetId: 'mars',
        targetPos: universePosFromMeters({ x: 0, y: 0, z: -1000 }),
        stopDistanceM: 990,
      },
    };
    const arrived = stepSpacecraft(apState, EMPTY_FLIGHT_INPUT, 0.05);
    expect(arrived.autopilot.active).toBe(false);
    expect(arrived.velocityMs).toEqual({ x: 0, y: 0, z: 0 });

    const farAp: SpacecraftState = {
      ...baseState,
      autopilot: {
        active: true,
        targetId: 'mars',
        targetPos: universePosFromMeters({ x: 0, y: 0, z: -1_000_000 }),
        stopDistanceM: 1000,
      },
    };
    const enRoute = stepSpacecraft(farAp, EMPTY_FLIGHT_INPUT, 0.05);
    expect(enRoute.autopilot.active).toBe(true);
    expect(enRoute.position.offsetM.z).toBeLessThan(0);
  });

  it('evaluates black hole horizon phases and wormhole throat completion', () => {
    expect(evaluateBlackHolePhase(1000, 100)).toBe('outside');
    expect(evaluateBlackHolePhase(200, 100)).toBe('photon_sphere');
    expect(evaluateBlackHolePhase(110, 100)).toBe('crossing_horizon');
    expect(evaluateBlackHolePhase(50, 100)).toBe('inside_horizon');
    expect(evaluateBlackHolePhase(50, 0)).toBe('outside');

    const entrance = universePosFromMeters({ x: 0, y: 0, z: 0 });
    const exit = universePosFromMeters({ x: LIGHT_YEAR_METERS * 5, y: 0, z: 0 });

    const mid = evaluateWormholeTransit(entrance, 'wh-1', entrance, exit, 100, 0.2, 0.1);
    expect(mid.activeWormholeId).toBe('wh-1');
    expect(mid.completedTransit).toBe(false);

    const done = evaluateWormholeTransit(entrance, 'wh-1', entrance, exit, 100, 0.96, 0.2);
    expect(done.completedTransit).toBe(true);
    expect(done.position.sectorLy.x).toBe(5);
  });

  it('handles planetary surface soft-landing, tangent-plane rover drive, and liftoff', () => {
    const bodyPos = universePosFromMeters({ x: 0, y: 0, z: 0 });
    const surfaceR = 3_389_500;
    const nearSurfacePos = universePosFromMeters({ x: 0, y: surfaceR + 1, z: 0 });

    const landed = evaluatePlanetarySurfaceContact(
      nearSurfacePos,
      { x: 0, y: -50, z: 0 },
      'mars',
      bodyPos,
      surfaceR,
      'flight',
      0,
    );
    expect(landed.surfaceMode).toBe('landed');
    expect(landed.landedBodyId).toBe('mars');
    expect(landed.velocityMs).toEqual({ x: 0, y: 0, z: 0 });
    expect(landed.position.offsetM.y).toBeCloseTo(surfaceR + 2.4, 2);

    const roverDriven = stepSurfaceRover(
      { ...baseState, position: landed.position, surfaceMode: 'rover', landedBodyId: 'mars' },
      { ...EMPTY_FLIGHT_INPUT, forward: 1, yaw: 0.5, boost: true },
      bodyPos,
      surfaceR,
      0.1,
    );
    expect(roverDriven.surfaceMode).toBe('rover');
    expect(
      Math.hypot(roverDriven.position.offsetM.x, roverDriven.position.offsetM.z),
    ).toBeGreaterThan(0);

    const liftoff = evaluatePlanetarySurfaceContact(
      landed.position,
      { x: 0, y: 0, z: 0 },
      'mars',
      bodyPos,
      surfaceR,
      'landed',
      1,
    );
    expect(liftoff.surfaceMode).toBe('flight');
    expect(liftoff.landedBodyId).toBeNull();
    expect(liftoff.velocityMs.y).toBeGreaterThan(0);
  });
});
