import { describe, expect, it } from 'vitest';
import { C_LIGHT, SOLAR_MASS_KG } from '../../src/core/constants';
import {
  combinedProperTimeRate,
  einsteinDeflectionAngleRad,
  gravitationalTimeDilation,
  iscoRadius,
  kerrEventHorizonRadius,
  lorentzFactor,
  morrisThorneRadius,
  photonSphereRadius,
  relativisticAberrationDirection,
  relativisticDopplerFactor,
  relativisticDopplerTempK,
  schwarzschildRadius,
  tidalForceInG,
} from '../../src/core/relativity';

describe('General & Special Relativity physics', () => {
  it('computes Schwarzschild, Kerr, photon sphere, and ISCO radii', () => {
    const solarRs = schwarzschildRadius(SOLAR_MASS_KG);
    expect(solarRs).toBeCloseTo(2953.25, 0);
    expect(photonSphereRadius(SOLAR_MASS_KG)).toBeCloseTo(1.5 * solarRs, 4);
    expect(iscoRadius(SOLAR_MASS_KG, 0)).toBeCloseTo(3 * solarRs, 3);
    expect(iscoRadius(SOLAR_MASS_KG, 0.99)).toBeLessThan(solarRs);
    expect(kerrEventHorizonRadius(SOLAR_MASS_KG, 0)).toBeCloseTo(solarRs, 3);
    expect(kerrEventHorizonRadius(SOLAR_MASS_KG, 0.9)).toBeLessThan(solarRs);
    expect(schwarzschildRadius(0)).toBe(0);
    expect(kerrEventHorizonRadius(0, 0.5)).toBe(0);
    expect(iscoRadius(0, 0)).toBe(0);
  });

  it('computes gravitational and kinematic time dilation accurately', () => {
    const rs = schwarzschildRadius(SOLAR_MASS_KG);
    expect(gravitationalTimeDilation(rs, SOLAR_MASS_KG)).toBe(0);
    expect(gravitationalTimeDilation(rs * 0.5, SOLAR_MASS_KG)).toBe(0);
    expect(gravitationalTimeDilation(rs * 4, SOLAR_MASS_KG)).toBeCloseTo(Math.sqrt(0.75), 10);
    expect(gravitationalTimeDilation(1e9, 0)).toBe(1);

    expect(lorentzFactor(0)).toBe(1);
    expect(lorentzFactor(0.6 * C_LIGHT)).toBeCloseTo(1.25, 8);
    expect(lorentzFactor(C_LIGHT)).toBe(Number.POSITIVE_INFINITY);

    const combined = combinedProperTimeRate(rs * 4, SOLAR_MASS_KG, 0.6 * C_LIGHT);
    expect(combined).toBeCloseTo(Math.sqrt(0.75) * 0.8, 8);
  });

  it('models Doppler beaming, tidal spaghettification, wormholes, and lensing', () => {
    const approaching = relativisticDopplerFactor(0.5, 1);
    const receding = relativisticDopplerFactor(0.5, -1);
    expect(approaching).toBeGreaterThan(1);
    expect(receding).toBeLessThan(1);

    // Stellar-mass BH has lethal tidal forces near r_s; SMBH M87* is gentle at r_s!
    const stellarRs = schwarzschildRadius(10 * SOLAR_MASS_KG);
    const smbhRs = schwarzschildRadius(6.5e9 * SOLAR_MASS_KG);
    expect(tidalForceInG(stellarRs * 1.1, 10 * SOLAR_MASS_KG)).toBeGreaterThan(1e7);
    expect(tidalForceInG(smbhRs * 1.1, 6.5e9 * SOLAR_MASS_KG)).toBeLessThan(0.01);
    expect(tidalForceInG(0, SOLAR_MASS_KG)).toBe(0);

    expect(morrisThorneRadius(100, 0)).toBe(100);
    expect(morrisThorneRadius(30, 40)).toBe(50);

    const solarGrazingDeflection = einsteinDeflectionAngleRad(6.957e8, SOLAR_MASS_KG);
    // ~1.75 arcseconds = ~8.48e-6 rad
    expect(solarGrazingDeflection).toBeCloseTo(8.49e-6, 7);
    expect(einsteinDeflectionAngleRad(100, SOLAR_MASS_KG)).toBe(Math.PI);

    // Relativistic headlight aberration & Doppler temperature shift
    const sideStar = relativisticAberrationDirection(
      { x: 1, y: 0, z: 0 },
      { x: 0, y: 0, z: -1 },
      0.8,
    );
    expect(sideStar.z).toBeLessThan(-0.5); // bent forward toward -Z ship direction
    expect(sideStar.dopplerFactor).toBeGreaterThan(1);

    const restStar = relativisticAberrationDirection(
      { x: 1, y: 0, z: 0 },
      { x: 0, y: 0, z: -1 },
      0,
    );
    expect(restStar.dopplerFactor).toBe(1);
    expect(relativisticDopplerTempK(5800, 2.0)).toBeGreaterThan(10_000);
    expect(relativisticDopplerTempK(5800, 0.4)).toBeLessThan(3_000);
  });
});
