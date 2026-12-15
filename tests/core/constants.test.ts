import { describe, expect, it } from 'vitest';
import {
  AU_METERS,
  C_LIGHT,
  LIGHT_YEAR_METERS,
  PARSEC_LIGHT_YEARS,
  SOLAR_MASS_KG,
  EARTH_MASS_KG,
  auToMeters,
  clamp,
  formatDistance,
  formatMass,
  formatSpeed,
  kelvinToRgb,
  lyToMeters,
  metersToAu,
  metersToLy,
  pcToLy,
  pcToMeters,
} from '../../src/core/constants';

describe('constants & unit conversions', () => {
  it('converts AU, light-years, and parsecs accurately', () => {
    expect(auToMeters(1)).toBe(AU_METERS);
    expect(metersToAu(AU_METERS)).toBeCloseTo(1, 12);
    expect(lyToMeters(1)).toBe(LIGHT_YEAR_METERS);
    expect(metersToLy(LIGHT_YEAR_METERS)).toBeCloseTo(1, 12);
    expect(pcToLy(1)).toBeCloseTo(PARSEC_LIGHT_YEARS, 10);
    expect(pcToLy(1)).toBeCloseTo(3.26156, 4);
    expect(pcToMeters(1)).toBeGreaterThan(LIGHT_YEAR_METERS * 3.26);
  });

  it('clamps values cleanly', () => {
    expect(clamp(5, 0, 10)).toBe(5);
    expect(clamp(-3, 0, 10)).toBe(0);
    expect(clamp(42, 0, 10)).toBe(10);
  });

  it('formats distances across astronomical regimes', () => {
    expect(formatDistance(450)).toBe('450.0 m');
    expect(formatDistance(12_500)).toBe('12.50 km');
    expect(formatDistance(0.5 * AU_METERS)).toContain('AU');
    expect(formatDistance(4.246 * LIGHT_YEAR_METERS)).toContain('ly');
    expect(formatDistance(53_500_000 * LIGHT_YEAR_METERS)).toContain('Mly');
    expect(formatDistance(Number.NaN)).toBe('—');
  });

  it('formats speeds from walking pace to superluminal warp', () => {
    expect(formatSpeed(250)).toBe('250.0 m/s');
    expect(formatSpeed(29_780)).toBe('29.78 km/s');
    expect(formatSpeed(0.5 * C_LIGHT)).toBe('0.5000 c');
    expect(formatSpeed(25 * C_LIGHT)).toBe('25.00 c');
    expect(formatSpeed(2 * LIGHT_YEAR_METERS)).toBe('2.00 ly/s');
    expect(formatSpeed(Number.POSITIVE_INFINITY)).toBe('—');
  });

  it('formats planetary and black hole masses', () => {
    expect(formatMass(EARTH_MASS_KG)).toBe('1.000 M⊕');
    expect(formatMass(SOLAR_MASS_KG)).toBe('1.000 M☉');
    expect(formatMass(4.297e6 * SOLAR_MASS_KG)).toContain('10⁶ M☉');
    expect(formatMass(7.329e10)).toContain('kg');
    expect(formatMass(-5)).toBe('—');
  });

  it('maps Planckian star temperatures to physically sensible RGB colors', () => {
    const coolRed = kelvinToRgb(3000);
    const solarWhite = kelvinToRgb(5778);
    const hotBlue = kelvinToRgb(25000);

    expect(coolRed.r).toBeGreaterThan(coolRed.b);
    expect(solarWhite.r).toBeGreaterThan(0.9);
    expect(solarWhite.g).toBeGreaterThan(0.8);
    expect(hotBlue.b).toBeGreaterThan(hotBlue.r);
  });
});
