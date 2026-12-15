import { C_LIGHT, EARTH_GRAVITY_MS2, G_CONST, clamp } from './constants';

/**
 * General & Special Relativity analytical physics used for HUD telemetry,
 * black hole orbital dynamics, event-horizon transitions, and wormhole traversal.
 */

/** Schwarzschild radius r_s = 2 G M / c^2 (meters). */
export function schwarzschildRadius(massKg: number): number {
  if (massKg <= 0) return 0;
  return (2 * G_CONST * massKg) / (C_LIGHT * C_LIGHT);
}

/**
 * Kerr outer event horizon radius r_+ = (G M / c^2) * (1 + sqrt(1 - a_*^2)),
 * where dimensionless spin parameter a_* is in [0, 1).
 */
export function kerrEventHorizonRadius(massKg: number, spinDimensionless: number): number {
  if (massKg <= 0) return 0;
  const a = clamp(Math.abs(spinDimensionless), 0, 0.9999);
  const rg = (G_CONST * massKg) / (C_LIGHT * C_LIGHT);
  return rg * (1 + Math.sqrt(1 - a * a));
}

/** Photon sphere radius for a Schwarzschild black hole: 1.5 * r_s (meters). */
export function photonSphereRadius(massKg: number): number {
  return 1.5 * schwarzschildRadius(massKg);
}

/**
 * Innermost Stable Circular Orbit (ISCO) radius in meters.
 * Schwarzschild (spin=0) = 3 * r_s = 6 * r_g.
 * Prograde Kerr approaches r_g as spin -> 1 (Bardeen, Press & Teukolsky 1972).
 */
export function iscoRadius(massKg: number, spinDimensionless = 0): number {
  if (massKg <= 0) return 0;
  const a = clamp(spinDimensionless, -0.9999, 0.9999);
  const rg = (G_CONST * massKg) / (C_LIGHT * C_LIGHT);
  const z1 = 1 + Math.cbrt(1 - a * a) * (Math.cbrt(1 + a) + Math.cbrt(1 - a));
  const z2 = Math.sqrt(3 * a * a + z1 * z1);
  const sign = a >= 0 ? 1 : -1;
  return rg * (3 + z2 - sign * Math.sqrt((3 - z1) * (3 + z1 + 2 * z2)));
}

/**
 * Gravitational time dilation factor d_tau / d_t = sqrt(1 - r_s / r) in [0, 1].
 * Returns 0 at or inside the Schwarzschild event horizon.
 */
export function gravitationalTimeDilation(radiusMeters: number, massKg: number): number {
  const rs = schwarzschildRadius(massKg);
  if (rs <= 0) return 1;
  if (radiusMeters <= rs) return 0;
  return Math.sqrt(1 - rs / radiusMeters);
}

/**
 * Special-relativistic Lorentz factor gamma = 1 / sqrt(1 - v^2 / c^2).
 * Clamped safely below c for sub-luminal physical speeds (for supercruise warp above c,
 * returns NaN or caller handles FTL coordinate mode explicitly).
 */
export function lorentzFactor(speedMs: number): number {
  const beta = Math.abs(speedMs) / C_LIGHT;
  if (beta >= 1) return Number.POSITIVE_INFINITY;
  return 1 / Math.sqrt(1 - beta * beta);
}

/**
 * Combined proper-time rate d_tau / d_t combining gravity and sub-luminal motion.
 */
export function combinedProperTimeRate(
  radiusMeters: number,
  massKg: number,
  speedMs: number,
): number {
  const gravFactor = gravitationalTimeDilation(radiusMeters, massKg);
  const beta = Math.min(Math.abs(speedMs) / C_LIGHT, 0.999999999);
  const kinFactor = Math.sqrt(1 - beta * beta);
  return gravFactor * kinFactor;
}

/**
 * Relativistic Doppler factor D = 1 / (gamma * (1 - beta * cos(theta))).
 * D > 1 => blueshift / brighter approaching emission; D < 1 => redshift / dimmer.
 */
export function relativisticDopplerFactor(beta: number, cosTheta: number): number {
  const safeBeta = clamp(beta, 0, 0.999999);
  const gamma = 1 / Math.sqrt(1 - safeBeta * safeBeta);
  return 1 / (gamma * (1 - safeBeta * clamp(cosTheta, -1, 1)));
}

/**
 * Newtonian-equivalent tidal acceleration across a body of length L (meters)
 * at radius r from mass M: delta_a = 2 * G * M * L / r^3, expressed in Earth g's.
 */
export function tidalForceInG(radiusMeters: number, massKg: number, bodyLengthMeters = 2): number {
  if (radiusMeters <= 0 || massKg <= 0) return 0;
  const r3 = radiusMeters * radiusMeters * radiusMeters;
  const deltaA = (2 * G_CONST * massKg * bodyLengthMeters) / r3;
  return deltaA / EARTH_GRAVITY_MS2;
}

/**
 * Morris–Thorne traversable wormhole radial circumference function:
 * r(l) = sqrt(b0^2 + l^2), where l is signed proper radial distance from the throat
 * (l < 0 = Universe A, l = 0 = throat of radius b0, l > 0 = Universe B).
 */
export function morrisThorneRadius(
  throatRadiusMeters: number,
  properDistanceMeters: number,
): number {
  return Math.hypot(throatRadiusMeters, properDistanceMeters);
}

/**
 * Light-bending deflection angle approximation for weak/moderate fields:
 * delta_phi = 2 * r_s / b (Einstein deflection, radians) for impact parameter b > 1.5 r_s.
 */
export function einsteinDeflectionAngleRad(impactParamMeters: number, massKg: number): number {
  const rs = schwarzschildRadius(massKg);
  if (impactParamMeters <= rs) return Math.PI;
  return (2 * rs) / impactParamMeters;
}

/**
 * Special-relativistic aberration of an incoming star direction unit vector
 * when an observer moves along `shipDirUnit` at normalized speed `beta` in [0, 1).
 * Stars appear concentrated ahead of the spacecraft ("relativity headlight effect").
 */
export function relativisticAberrationDirection(
  starDirUnit: { readonly x: number; readonly y: number; readonly z: number },
  shipDirUnit: { readonly x: number; readonly y: number; readonly z: number },
  beta: number,
): { readonly x: number; readonly y: number; readonly z: number; readonly dopplerFactor: number } {
  const safeBeta = clamp(beta, 0, 0.995);
  if (safeBeta < 1e-6) {
    return { x: starDirUnit.x, y: starDirUnit.y, z: starDirUnit.z, dopplerFactor: 1 };
  }

  const gamma = 1 / Math.sqrt(1 - safeBeta * safeBeta);
  // Photon travels from star toward ship (-starDirUnit), so cosTheta wrt ship velocity:
  const cosTheta =
    starDirUnit.x * shipDirUnit.x + starDirUnit.y * shipDirUnit.y + starDirUnit.z * shipDirUnit.z;
  const denom = 1 + safeBeta * cosTheta;
  const parFactor = (cosTheta + safeBeta) / denom;
  const perpScale = 1 / (gamma * denom);

  const perpX = starDirUnit.x - cosTheta * shipDirUnit.x;
  const perpY = starDirUnit.y - cosTheta * shipDirUnit.y;
  const perpZ = starDirUnit.z - cosTheta * shipDirUnit.z;

  const ax = shipDirUnit.x * parFactor + perpX * perpScale;
  const ay = shipDirUnit.y * parFactor + perpY * perpScale;
  const az = shipDirUnit.z * parFactor + perpZ * perpScale;
  const len = Math.hypot(ax, ay, az) || 1;
  const dopplerFactor = gamma * (1 + safeBeta * cosTheta);

  return {
    x: ax / len,
    y: ay / len,
    z: az / len,
    dopplerFactor,
  };
}

/**
 * Relativistic blackbody apparent color temperature shift: T_obs = D * T_emit.
 */
export function relativisticDopplerTempK(emitTempK: number, dopplerFactor: number): number {
  return clamp(emitTempK * Math.max(dopplerFactor, 0.1), 1200, 38_000);
}
