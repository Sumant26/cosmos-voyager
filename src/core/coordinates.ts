import {
  DEG_TO_RAD,
  J2000_EPOCH_MS,
  J2000_JULIAN_DATE,
  PARSEC_LIGHT_YEARS,
  RAD_TO_DEG,
} from './constants';
import type { Vec3 } from './math64';

/**
 * Convert ICRS / J2000 equatorial coordinates (Right Ascension, Declination, distance)
 * into a right-handed 3D Cartesian coordinate system (Y-up in scene space, X=vernal equinox,
 * Z=-sin(RA) so RA increases counter-clockwise looking from +Y North Celestial Pole).
 */
export function equatorialToCartesian(raDeg: number, decDeg: number, distance: number): Vec3 {
  const ra = raDeg * DEG_TO_RAD;
  const dec = decDeg * DEG_TO_RAD;
  const cosDec = Math.cos(dec);

  return {
    x: distance * cosDec * Math.cos(ra),
    y: distance * Math.sin(dec),
    z: -distance * cosDec * Math.sin(ra),
  };
}

/**
 * Inverse of equatorialToCartesian: converts 3D Cartesian vector back to (raDeg, decDeg, distance).
 */
export function cartesianToEquatorial(v: Vec3): {
  readonly raDeg: number;
  readonly decDeg: number;
  readonly distance: number;
} {
  const distance = Math.hypot(v.x, v.y, v.z);
  if (distance === 0) {
    return { raDeg: 0, decDeg: 0, distance: 0 };
  }
  const decRad = Math.asin(Math.max(-1, Math.min(1, v.y / distance)));
  let raRad = Math.atan2(-v.z, v.x);
  if (raRad < 0) raRad += Math.PI * 2;
  return {
    raDeg: raRad * RAD_TO_DEG,
    decDeg: decRad * RAD_TO_DEG,
    distance,
  };
}

/**
 * Convert parallax in milliarcseconds (Gaia DR3 standard) to distance in parsecs.
 */
export function parallaxMasToParsecs(parallaxMas: number): number {
  if (parallaxMas <= 0) {
    throw new RangeError('Parallax in mas must be positive to compute finite distance.');
  }
  return 1_000 / parallaxMas;
}

/**
 * Convert parallax in milliarcseconds directly to light-years.
 */
export function parallaxMasToLightYears(parallaxMas: number): number {
  return parallaxMasToParsecs(parallaxMas) * PARSEC_LIGHT_YEARS;
}

/**
 * Convert galactic longitude (l) and latitude (b) in degrees to ICRS J2000 (raDeg, decDeg).
 * Uses standard Hipparcos/IAU 1958 galactic pole:
 *   alpha_G = 192.85948 deg, delta_G = 27.12825 deg, l_NCP = 122.93192 deg.
 */
export function galacticToEquatorial(
  lDeg: number,
  bDeg: number,
): { readonly raDeg: number; readonly decDeg: number } {
  const alphaG = 192.85948 * DEG_TO_RAD;
  const deltaG = 27.12825 * DEG_TO_RAD;
  const lNcp = 122.93192 * DEG_TO_RAD;

  const l = lDeg * DEG_TO_RAD;
  const b = bDeg * DEG_TO_RAD;

  const sinDec =
    Math.sin(b) * Math.sin(deltaG) + Math.cos(b) * Math.cos(deltaG) * Math.cos(lNcp - l);
  const dec = Math.asin(Math.max(-1, Math.min(1, sinDec)));

  const y = Math.cos(b) * Math.sin(lNcp - l);
  const x = Math.sin(b) * Math.cos(deltaG) - Math.cos(b) * Math.sin(deltaG) * Math.cos(lNcp - l);

  let ra = Math.atan2(y, x) + alphaG;
  ra = ((ra % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);

  return {
    raDeg: ra * RAD_TO_DEG,
    decDeg: dec * RAD_TO_DEG,
  };
}

/**
 * Convert a UTC Date (or Unix ms timestamp) to Julian Date.
 */
export function dateToJulianDate(utcMs: number): number {
  return J2000_JULIAN_DATE + (utcMs - J2000_EPOCH_MS) / 86_400_000;
}

/**
 * Days elapsed since J2000.0 (2000-01-01T12:00:00Z).
 */
export function daysSinceJ2000(utcMs: number): number {
  return (utcMs - J2000_EPOCH_MS) / 86_400_000;
}
