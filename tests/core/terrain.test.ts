import { describe, expect, it } from 'vitest';
import { SOLAR_SYSTEM_PLANETS } from '../../src/core/catalog/solarSystem';
import {
  angularDistanceDeg,
  fbm3D,
  findNearestLandmark,
  latLonDegToNormal,
  normalToLatLonDeg,
  samplePlanetElevationM,
  valueNoise3D,
} from '../../src/core/terrain';

describe('planetary terrain & landmarks', () => {
  it('evaluates deterministic 3D noise and fBm inside [-1, 1]', () => {
    const v1 = valueNoise3D(1.2, 3.4, -0.7, 42);
    const v2 = valueNoise3D(1.2, 3.4, -0.7, 42);
    expect(v1).toBe(v2);
    expect(v1).toBeGreaterThanOrEqual(-1);
    expect(v1).toBeLessThanOrEqual(1);

    const f = fbm3D(2.1, -1.5, 0.8, 99, 4);
    expect(f).toBeGreaterThanOrEqual(-1);
    expect(f).toBeLessThanOrEqual(1);
  });

  it('round-trips planetocentric lat/lon and surface unit normals', () => {
    const n = latLonDegToNormal(18.65, 226.2); // Olympus Mons
    const back = normalToLatLonDeg(n.x, n.y, n.z);
    expect(back.latDeg).toBeCloseTo(18.65, 6);
    expect(back.lonDeg).toBeCloseTo(226.2, 6);
    expect(angularDistanceDeg(n.x, n.y, n.z, n.x, n.y, n.z)).toBeCloseTo(0, 6);
  });

  it('samples Mars terrain within real MOLA elevation bounds and resolves landmarks', () => {
    const mars = SOLAR_SYSTEM_PLANETS.find((p) => p.id === 'mars');
    const jupiter = SOLAR_SYSTEM_PLANETS.find((p) => p.id === 'jupiter');
    expect(mars).toBeDefined();
    expect(jupiter).toBeDefined();
    if (!mars || !jupiter) return;

    const olympusNormal = latLonDegToNormal(18.65, 226.2);
    const olympusElev = samplePlanetElevationM(
      mars,
      olympusNormal.x,
      olympusNormal.y,
      olympusNormal.z,
    );
    expect(olympusElev).toBeGreaterThan(15_000);
    expect(olympusElev).toBeLessThanOrEqual(mars.maxElevationM);

    const hellasNormal = latLonDegToNormal(-42.4, 70.5);
    const hellasElev = samplePlanetElevationM(mars, hellasNormal.x, hellasNormal.y, hellasNormal.z);
    expect(hellasElev).toBeLessThan(-3_000);
    expect(hellasElev).toBeGreaterThanOrEqual(mars.minElevationM);

    const jezeroNormal = latLonDegToNormal(18.38, 77.58);
    const nearest = findNearestLandmark(mars, jezeroNormal.x, jezeroNormal.y, jezeroNormal.z);
    expect(nearest?.landmark.name).toBe('Jezero Crater');
    expect(nearest?.distanceDeg).toBeCloseTo(0, 4);

    // Gas giants have zero terrain displacement
    expect(samplePlanetElevationM(jupiter, 0, 1, 0)).toBe(0);
    expect(findNearestLandmark(jupiter, 0, 1, 0)).toBeNull();
  });
});
