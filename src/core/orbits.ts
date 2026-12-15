import { AU_METERS, DEG_TO_RAD } from './constants';
import type { Vec3 } from './math64';

/**
 * Keplerian orbital elements at J2000.0 epoch (NASA JPL Solar System Dynamics convention).
 */
export interface KeplerianElements {
  /** Semi-major axis in Astronomical Units (AU). */
  readonly semiMajorAxisAu: number;
  /** Orbital eccentricity (0 <= e < 1 for bound elliptic orbits). */
  readonly eccentricity: number;
  /** Inclination to the ecliptic plane in degrees. */
  readonly inclinationDeg: number;
  /** Longitude of the ascending node (Omega) in degrees. */
  readonly ascendingNodeDeg: number;
  /** Argument of perihelion (omega) in degrees (or longitude of perihelion - Omega). */
  readonly argPeriapsisDeg: number;
  /** Mean anomaly at J2000.0 epoch in degrees. */
  readonly meanAnomalyJ2000Deg: number;
  /** Sidereal orbital period in Earth days. */
  readonly orbitalPeriodDays: number;
}

export interface OrbitalState {
  /** Position in meters in heliocentric ecliptic-mapped scene space (Y-up ecliptic north). */
  readonly positionM: Vec3;
  /** Velocity in meters per second. */
  readonly velocityMs: Vec3;
  /** True anomaly in radians. */
  readonly trueAnomalyRad: number;
}

/**
 * Solve Kepler's Equation M = E - e * sin(E) for eccentric anomaly E using Newton-Raphson.
 * Converges to < 1e-12 rad within 6-10 iterations for all elliptic orbits (0 <= e < 0.99).
 */
export function solveKeplerEquation(meanAnomalyRad: number, eccentricity: number): number {
  if (eccentricity < 0 || eccentricity >= 1) {
    throw new RangeError(`Elliptic eccentricity must be in [0, 1); got ${eccentricity}`);
  }
  const twoPi = Math.PI * 2;
  let M = meanAnomalyRad % twoPi;
  if (M < -Math.PI) M += twoPi;
  if (M > Math.PI) M -= twoPi;

  let E = eccentricity < 0.8 ? M : Math.sign(M || 1) * Math.PI;
  for (let iter = 0; iter < 32; iter++) {
    const f = E - eccentricity * Math.sin(E) - M;
    const fPrime = 1 - eccentricity * Math.cos(E);
    const delta = f / fPrime;
    E -= delta;
    if (Math.abs(delta) < 1e-12) break;
  }
  return E;
}

/**
 * Propagate Keplerian elements at time t (days since J2000.0) into 3D position (m) and velocity (m/s).
 * Uses Y-up ecliptic coordinates: +X = vernal equinox, +Y = ecliptic north, -Z = +90 deg ecliptic longitude.
 */
export function propagateKeplerOrbit(
  elements: KeplerianElements,
  daysSinceJ2000: number,
  centralMuM3S2 = 1.32712440018e20, // Standard Solar GM (m^3/s^2)
): OrbitalState {
  const aMeters = elements.semiMajorAxisAu * AU_METERS;
  const e = elements.eccentricity;
  const inc = elements.inclinationDeg * DEG_TO_RAD;
  const omegaBig = elements.ascendingNodeDeg * DEG_TO_RAD;
  const omegaSmall = elements.argPeriapsisDeg * DEG_TO_RAD;

  const meanMotionRadPerDay = (Math.PI * 2) / elements.orbitalPeriodDays;
  const meanAnomaly =
    elements.meanAnomalyJ2000Deg * DEG_TO_RAD + meanMotionRadPerDay * daysSinceJ2000;

  const E = solveKeplerEquation(meanAnomaly, e);
  const cosE = Math.cos(E);
  const sinE = Math.sin(E);
  const sqrtOneMinusESq = Math.sqrt(1 - e * e);

  // Perifocal coordinates (x_p along periapsis, y_p in orbital plane)
  const rMeters = aMeters * (1 - e * cosE);
  const xOrb = aMeters * (cosE - e);
  const yOrb = aMeters * sqrtOneMinusESq * sinE;

  const trueAnomalyRad = Math.atan2(sqrtOneMinusESq * sinE, cosE - e);

  // Orbital velocity in perifocal frame
  const vFactor = Math.sqrt(centralMuM3S2 * aMeters) / rMeters;
  const vxOrb = -vFactor * sinE;
  const vyOrb = vFactor * sqrtOneMinusESq * cosE;

  // Rotation from perifocal to ecliptic (X_ecl, Y_ecl, Z_ecl)
  const cosO = Math.cos(omegaBig);
  const sinO = Math.sin(omegaBig);
  const cosW = Math.cos(omegaSmall);
  const sinW = Math.sin(omegaSmall);
  const cosI = Math.cos(inc);
  const sinI = Math.sin(inc);

  const px = cosO * cosW - sinO * sinW * cosI;
  const py = sinO * cosW + cosO * sinW * cosI;
  const pz = sinW * sinI;

  const qx = -cosO * sinW - sinO * cosW * cosI;
  const qy = -sinO * sinW + cosO * cosW * cosI;
  const qz = cosW * sinI;

  const xEcl = px * xOrb + qx * yOrb;
  const yEcl = py * xOrb + qy * yOrb;
  const zEcl = pz * xOrb + qz * yOrb;

  const vxEcl = px * vxOrb + qx * vyOrb;
  const vyEcl = py * vxOrb + qy * vyOrb;
  const vzEcl = pz * vxOrb + qz * vyOrb;

  // Map right-handed ecliptic (X, Y, Z_north) -> scene Y-up (X, Z_north, -Y)
  return {
    positionM: { x: xEcl, y: zEcl, z: -yEcl },
    velocityMs: { x: vxEcl, y: vzEcl, z: -vyEcl },
    trueAnomalyRad,
  };
}

/**
 * Sample `segments` closed-loop 3D points (in meters relative to parent body)
 * along a Keplerian orbit ellipse for 3D orbit trails and the Orrery map.
 */
export function sampleKeplerOrbitPoints(
  elements: KeplerianElements,
  segments = 96,
): readonly Vec3[] {
  const count = Math.max(12, Math.floor(segments));
  const points: Vec3[] = [];
  for (let i = 0; i <= count; i++) {
    const frac = i / count;
    const days = frac * elements.orbitalPeriodDays;
    const state = propagateKeplerOrbit(elements, days);
    points.push(state.positionM);
  }
  return points;
}
