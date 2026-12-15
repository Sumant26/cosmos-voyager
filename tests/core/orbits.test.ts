import { describe, expect, it } from 'vitest';
import { SOLAR_SYSTEM_PLANETS } from '../../src/core/catalog/solarSystem';
import { AU_METERS } from '../../src/core/constants';
import { lengthVec3 } from '../../src/core/math64';
import { propagateKeplerOrbit, solveKeplerEquation } from '../../src/core/orbits';

describe('Keplerian orbital mechanics', () => {
  it('solves Kepler equation accurately across elliptic eccentricities', () => {
    for (const e of [0, 0.0167, 0.2056, 0.85, 0.96]) {
      const M = 1.2345;
      const E = solveKeplerEquation(M, e);
      expect(E - e * Math.sin(E)).toBeCloseTo(M, 11);
    }

    expect(() => solveKeplerEquation(1, -0.1)).toThrow(RangeError);
    expect(() => solveKeplerEquation(1, 1.0)).toThrow(RangeError);
  });

  it('propagates Earth orbit at ~1 AU and ~29.78 km/s', () => {
    const earth = SOLAR_SYSTEM_PLANETS.find((p) => p.id === 'earth');
    expect(earth?.orbit).toBeDefined();
    if (!earth?.orbit) return;

    const state = propagateKeplerOrbit(earth.orbit, 0);
    const rAu = lengthVec3(state.positionM) / AU_METERS;
    const speedKmS = lengthVec3(state.velocityMs) / 1000;

    expect(rAu).toBeGreaterThan(0.983);
    expect(rAu).toBeLessThan(1.017);
    expect(speedKmS).toBeGreaterThan(29.2);
    expect(speedKmS).toBeLessThan(30.4);
  });

  it('returns to the same position after one full orbital period', () => {
    const mars = SOLAR_SYSTEM_PLANETS.find((p) => p.id === 'mars');
    expect(mars?.orbit).toBeDefined();
    if (!mars?.orbit) return;

    const s0 = propagateKeplerOrbit(mars.orbit, 100);
    const s1 = propagateKeplerOrbit(mars.orbit, 100 + mars.orbit.orbitalPeriodDays);

    expect(s1.positionM.x).toBeCloseTo(s0.positionM.x, -3);
    expect(s1.positionM.y).toBeCloseTo(s0.positionM.y, -3);
    expect(s1.positionM.z).toBeCloseTo(s0.positionM.z, -3);
  });
});
