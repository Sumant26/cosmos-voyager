import { describe, expect, it } from 'vitest';
import { LIGHT_YEAR_METERS } from '../../src/core/constants';
import {
  ZERO_VEC3,
  addMetersToUniversePos,
  addVec3,
  crossVec3,
  distanceUniverseLy,
  distanceUniverseMeters,
  dotVec3,
  lengthSqVec3,
  lengthVec3,
  lerpVec3,
  normalizeVec3,
  relativeMeters,
  scaleVec3,
  subVec3,
  universePosFromLy,
  universePosFromMeters,
  vec3,
} from '../../src/core/math64';

describe('math64 & dual-scale UniversePos', () => {
  it('computes basic 3D vector algebra accurately', () => {
    const a = vec3(1, 2, 3);
    const b = vec3(4, -5, 6);
    expect(addVec3(a, b)).toEqual({ x: 5, y: -3, z: 9 });
    expect(subVec3(b, a)).toEqual({ x: 3, y: -7, z: 3 });
    expect(scaleVec3(a, 2)).toEqual({ x: 2, y: 4, z: 6 });
    expect(dotVec3(a, b)).toBe(12);
    expect(crossVec3(vec3(1, 0, 0), vec3(0, 1, 0))).toEqual({ x: 0, y: 0, z: 1 });
    expect(lengthSqVec3(vec3(3, 4, 0))).toBe(25);
    expect(lengthVec3(vec3(3, 4, 0))).toBe(5);
    expect(normalizeVec3(ZERO_VEC3)).toEqual(ZERO_VEC3);
    expect(lengthVec3(normalizeVec3(vec3(3, 4, 12)))).toBeCloseTo(1, 12);
    expect(lerpVec3(vec3(0, 0, 0), vec3(10, 20, 30), 0.25)).toEqual({
      x: 2.5,
      y: 5,
      z: 7.5,
    });
  });

  it('folds large meter offsets into light-year sectors automatically', () => {
    const pos = universePosFromMeters({
      x: 2.5 * LIGHT_YEAR_METERS,
      y: -0.05 * LIGHT_YEAR_METERS,
      z: 500,
    });
    expect(pos.sectorLy.x).toBe(2);
    expect(pos.offsetM.x).toBeCloseTo(0.5 * LIGHT_YEAR_METERS, -3);
    expect(pos.sectorLy.y).toBeCloseTo(-0.05, 8);
    expect(pos.offsetM.y).toBe(0);
    expect(pos.offsetM.z).toBe(500);
  });

  it('preserves sub-meter relative precision even 100,000 light-years from Sol', () => {
    const target = universePosFromLy(
      { x: 100_000, y: -25_000, z: 40_000 },
      { x: 12.5, y: 0, z: -3.25 },
    );
    const origin = universePosFromLy({ x: 100_000, y: -25_000, z: 40_000 }, { x: 0, y: 0, z: 0 });

    const rel = relativeMeters(target, origin);
    expect(rel.x).toBeCloseTo(12.5, 9);
    expect(rel.y).toBe(0);
    expect(rel.z).toBeCloseTo(-3.25, 9);
    expect(distanceUniverseMeters(target, origin)).toBeCloseTo(Math.hypot(12.5, -3.25), 9);
  });

  it('computes distances in light-years and accumulates displacements cleanly', () => {
    const a = universePosFromLy({ x: 0, y: 0, z: 0 });
    const b = universePosFromLy({ x: 3, y: 4, z: 0 });
    expect(distanceUniverseLy(a, b)).toBeCloseTo(5, 12);

    const moved = addMetersToUniversePos(a, { x: LIGHT_YEAR_METERS, y: 0, z: 0 });
    expect(moved.sectorLy.x).toBe(1);
    expect(moved.offsetM.x).toBe(0);
  });
});
