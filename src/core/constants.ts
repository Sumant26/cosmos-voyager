/**
 * Fundamental physical and astronomical constants (SI units unless explicitly suffixed)
 * plus unit conversion, formatting, and Planckian blackbody color utilities.
 */

/** Newtonian gravitational constant (m^3 kg^-1 s^-2), CODATA 2018. */
export const G_CONST = 6.6743e-11;

/** Exact speed of light in vacuum (m s^-1), SI definition. */
export const C_LIGHT = 299_792_458;

/** Astronomical Unit (m), IAU 2012 exact definition. */
export const AU_METERS = 149_597_870_700;

/** Julian year in seconds (365.25 days * 86400 s). */
export const JULIAN_YEAR_SECONDS = 31_557_600;

/** Light-year in meters (exact IAU Julian light-year = c * 31,557,600 s). */
export const LIGHT_YEAR_METERS = C_LIGHT * JULIAN_YEAR_SECONDS;

/** Parsec in meters (IAU 2015 Resolution B2: 648000 / pi * AU). */
export const PARSEC_METERS = (648_000 / Math.PI) * AU_METERS;

/** Parsec in light-years (~3.261563777 ly). */
export const PARSEC_LIGHT_YEARS = PARSEC_METERS / LIGHT_YEAR_METERS;

/** Solar mass (kg), IAU nominal solar mass parameter GM_S / G. */
export const SOLAR_MASS_KG = 1.98847e30;

/** Solar radius (m), IAU 2015 nominal solar radius. */
export const SOLAR_RADIUS_M = 6.957e8;

/** Earth mass (kg), IAU nominal. */
export const EARTH_MASS_KG = 5.972168e24;

/** Earth volumetric mean radius (m), NASA Planetary Fact Sheet. */
export const EARTH_RADIUS_M = 6_371_000;

/** Standard Earth surface gravity (m s^-2). */
export const EARTH_GRAVITY_MS2 = 9.80665;

/** J2000.0 epoch (2000-01-01T12:00:00Z) in Unix milliseconds. */
export const J2000_EPOCH_MS = Date.UTC(2000, 0, 1, 12, 0, 0, 0);

/** J2000.0 epoch as Julian Date. */
export const J2000_JULIAN_DATE = 2_451_545.0;

/** Degrees to radians factor. */
export const DEG_TO_RAD = Math.PI / 180;

/** Radians to degrees factor. */
export const RAD_TO_DEG = 180 / Math.PI;

/** Convert Astronomical Units to meters. */
export function auToMeters(au: number): number {
  return au * AU_METERS;
}

/** Convert meters to Astronomical Units. */
export function metersToAu(meters: number): number {
  return meters / AU_METERS;
}

/** Convert light-years to meters. */
export function lyToMeters(ly: number): number {
  return ly * LIGHT_YEAR_METERS;
}

/** Convert meters to light-years. */
export function metersToLy(meters: number): number {
  return meters / LIGHT_YEAR_METERS;
}

/** Convert parsecs to light-years. */
export function pcToLy(pc: number): number {
  return pc * PARSEC_LIGHT_YEARS;
}

/** Convert parsecs to meters. */
export function pcToMeters(pc: number): number {
  return pc * PARSEC_METERS;
}

/** Clamp a finite number between min and max. */
export function clamp(value: number, min: number, max: number): number {
  if (value < min) return min;
  if (value > max) return max;
  return value;
}

/**
 * Format an astronomical distance in the most human-readable unit (m, km, AU, ly, Mly).
 */
export function formatDistance(meters: number): string {
  const abs = Math.abs(meters);
  if (!Number.isFinite(abs)) return '—';
  if (abs < 1_000) return `${meters.toFixed(1)} m`;
  if (abs < 1_000_000) return `${(meters / 1_000).toFixed(2)} km`;
  if (abs < 0.01 * AU_METERS) return `${(meters / 1_000).toFixed(0)} km`;
  if (abs < 0.1 * LIGHT_YEAR_METERS) return `${metersToAu(meters).toFixed(4)} AU`;
  const ly = metersToLy(meters);
  if (Math.abs(ly) < 1_000_000) return `${ly.toFixed(3)} ly`;
  return `${(ly / 1_000_000).toFixed(2)} Mly`;
}

/**
 * Format velocity in m/s, km/s, or fraction/multiple of speed of light c.
 */
export function formatSpeed(metersPerSecond: number): string {
  const abs = Math.abs(metersPerSecond);
  if (!Number.isFinite(abs)) return '—';
  if (abs < 1_000) return `${metersPerSecond.toFixed(1)} m/s`;
  if (abs < 0.01 * C_LIGHT) return `${(metersPerSecond / 1_000).toFixed(2)} km/s`;
  const cFraction = metersPerSecond / C_LIGHT;
  if (Math.abs(cFraction) < 1) return `${cFraction.toFixed(4)} c`;
  if (Math.abs(cFraction) < 10_000) return `${cFraction.toFixed(2)} c`;
  const lyPerSec = metersPerSecond / LIGHT_YEAR_METERS;
  return `${lyPerSec.toFixed(2)} ly/s`;
}

/**
 * Format mass relative to Earth or Solar masses.
 */
export function formatMass(massKg: number): string {
  if (!Number.isFinite(massKg) || massKg <= 0) return '—';
  if (massKg >= 0.01 * SOLAR_MASS_KG) {
    const solar = massKg / SOLAR_MASS_KG;
    if (solar >= 1_000_000) return `${(solar / 1_000_000).toFixed(3)} × 10⁶ M☉`;
    return `${solar.toFixed(3)} M☉`;
  }
  const earth = massKg / EARTH_MASS_KG;
  if (earth >= 0.01) return `${earth.toFixed(3)} M⊕`;
  return `${massKg.toExponential(2)} kg`;
}

export interface RgbColor {
  readonly r: number;
  readonly g: number;
  readonly b: number;
}

/**
 * Approximate Planckian blackbody color (0..1 linear-ish sRGB) from effective temperature in Kelvin.
 * Based on Tanner Helland's fit to CIE 1964 10-deg color matching functions (1000 K – 40000 K).
 */
export function kelvinToRgb(kelvin: number): RgbColor {
  const temp = clamp(kelvin, 1000, 40_000) / 100;

  let r: number;
  let g: number;
  let b: number;

  if (temp <= 66) {
    r = 255;
    g = 99.4708025861 * Math.log(temp) - 161.1195681661;
    if (temp <= 19) {
      b = 0;
    } else {
      b = 138.5177312231 * Math.log(temp - 10) - 305.0447927307;
    }
  } else {
    r = 329.698727446 * Math.pow(temp - 60, -0.1332047592);
    g = 288.1221695283 * Math.pow(temp - 60, -0.0755148492);
    b = 255;
  }

  return {
    r: clamp(r / 255, 0, 1),
    g: clamp(g / 255, 0, 1),
    b: clamp(b / 255, 0, 1),
  };
}
