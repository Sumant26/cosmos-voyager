import { describe, expect, it } from 'vitest';
import { J2000_EPOCH_MS, J2000_JULIAN_DATE } from '../../src/core/constants';
import {
  cartesianToEquatorial,
  dateToJulianDate,
  daysSinceJ2000,
  equatorialToCartesian,
  galacticToEquatorial,
  parallaxMasToLightYears,
  parallaxMasToParsecs,
} from '../../src/core/coordinates';

describe('astronomical coordinate transforms', () => {
  it('round-trips equatorial (RA, Dec, d) <-> Cartesian coordinates', () => {
    const samples = [
      { ra: 0, dec: 0, dist: 10 },
      { ra: 101.2872, dec: -16.7161, dist: 8.6 }, // Sirius
      { ra: 266.4168, dec: -29.0078, dist: 26_673 }, // Sgr A*
      { ra: 37.9546, dec: 89.2641, dist: 447 }, // Polaris
    ];

    for (const s of samples) {
      const cart = equatorialToCartesian(s.ra, s.dec, s.dist);
      const back = cartesianToEquatorial(cart);
      expect(back.distance).toBeCloseTo(s.dist, 6);
      expect(back.decDeg).toBeCloseTo(s.dec, 6);
      expect(back.raDeg).toBeCloseTo(s.ra, 5);
    }

    expect(cartesianToEquatorial({ x: 0, y: 0, z: 0 }).distance).toBe(0);
  });

  it('converts Gaia DR3 parallax (mas) to parsecs and light-years', () => {
    // Proxima Centauri Gaia parallax ~768.0665 mas -> ~4.2465 ly
    const pc = parallaxMasToParsecs(768.0665);
    const ly = parallaxMasToLightYears(768.0665);
    expect(pc).toBeCloseTo(1.30197, 4);
    expect(ly).toBeCloseTo(4.2465, 3);
    expect(() => parallaxMasToParsecs(0)).toThrow(RangeError);
    expect(() => parallaxMasToParsecs(-1.2)).toThrow(RangeError);
  });

  it('transforms Galactic Center (l=0, b=0) to Sagittarius ICRS coordinates', () => {
    const eq = galacticToEquatorial(0, 0);
    // Galactic center sits near RA ~266.4 deg, Dec ~-28.9 deg
    expect(eq.raDeg).toBeCloseTo(266.4, 0);
    expect(eq.decDeg).toBeCloseTo(-28.94, 0);
  });

  it('computes Julian Date and days since J2000.0 epoch', () => {
    expect(dateToJulianDate(J2000_EPOCH_MS)).toBe(J2000_JULIAN_DATE);
    expect(daysSinceJ2000(J2000_EPOCH_MS)).toBe(0);
    expect(daysSinceJ2000(J2000_EPOCH_MS + 86_400_000)).toBe(1);
  });
});
