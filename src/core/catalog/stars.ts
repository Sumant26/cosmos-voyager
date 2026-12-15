import { galacticToEquatorial } from '../coordinates';
import type { StarRecord } from './types';

const GAIA_REF = {
  dataset: 'ESA Gaia DR3 / Hipparcos Bright Star Subset',
  sourceUrl: 'https://gea.esac.esa.int/archive/',
  epistemicStatus: 'observed' as const,
  notes: 'ICRS J2000 Right Ascension, Declination, parallax distance, and effective temperature.',
};

/**
 * Curated real stars from Hipparcos / Gaia DR3 covering brightest constellations,
 * nearest neighbors, exoplanet hosts, and extreme stellar types.
 */
export const REAL_STAR_CATALOG: readonly StarRecord[] = [
  {
    id: 'sol',
    name: 'Sun (Sol)',
    raDeg: 0,
    decDeg: 0,
    distanceLy: 0,
    apparentMag: -26.74,
    absoluteMag: 4.83,
    spectralType: 'G2V',
    temperatureK: 5778,
    radiusSolar: 1.0,
    massSolar: 1.0,
    reference: {
      dataset: 'IAU / NASA Solar Fact Sheet',
      sourceUrl: 'https://nssdc.gsfc.nasa.gov/planetary/factsheet/sunfact.html',
      epistemicStatus: 'observed',
      notes: 'G-type main-sequence star at the Solar System barycenter.',
    },
  },
  {
    id: 'proxima-centauri',
    name: 'Proxima Centauri',
    raDeg: 217.4289,
    decDeg: -62.6795,
    distanceLy: 4.2465,
    apparentMag: 11.13,
    absoluteMag: 15.6,
    spectralType: 'M5.5Ve',
    temperatureK: 2992,
    radiusSolar: 0.154,
    massSolar: 0.122,
    pmRaMasYr: -3781.7,
    pmDecMasYr: 769.5,
    reference: GAIA_REF,
  },
  {
    id: 'alpha-centauri-a',
    name: 'Alpha Centauri A (Rigil Kentaurus)',
    raDeg: 219.9021,
    decDeg: -60.834,
    distanceLy: 4.344,
    apparentMag: -0.01,
    absoluteMag: 4.38,
    spectralType: 'G2V',
    temperatureK: 5790,
    radiusSolar: 1.217,
    massSolar: 1.079,
    pmRaMasYr: -3679.3,
    pmDecMasYr: 473.7,
    reference: GAIA_REF,
  },
  {
    id: 'barnards-star',
    name: "Barnard's Star",
    raDeg: 269.4521,
    decDeg: 4.6934,
    distanceLy: 5.963,
    apparentMag: 9.51,
    absoluteMag: 13.21,
    spectralType: 'M4.0V',
    temperatureK: 3134,
    radiusSolar: 0.196,
    massSolar: 0.144,
    pmRaMasYr: -801.55,
    pmDecMasYr: 10362.39,
    reference: GAIA_REF,
  },
  {
    id: 'sirius-a',
    name: 'Sirius A',
    raDeg: 101.2872,
    decDeg: -16.7161,
    distanceLy: 8.6,
    apparentMag: -1.46,
    absoluteMag: 1.42,
    spectralType: 'A1V',
    temperatureK: 9940,
    radiusSolar: 1.711,
    massSolar: 2.063,
    pmRaMasYr: -546.01,
    pmDecMasYr: -1223.07,
    reference: GAIA_REF,
  },
  {
    id: 'epsilon-eridani',
    name: 'Epsilon Eridani',
    raDeg: 53.2327,
    decDeg: -9.4583,
    distanceLy: 10.475,
    apparentMag: 3.73,
    absoluteMag: 6.19,
    spectralType: 'K2V',
    temperatureK: 5084,
    radiusSolar: 0.735,
    massSolar: 0.82,
    reference: GAIA_REF,
  },
  {
    id: 'tau-ceti',
    name: 'Tau Ceti',
    raDeg: 26.017,
    decDeg: -15.9375,
    distanceLy: 11.912,
    apparentMag: 3.5,
    absoluteMag: 5.69,
    spectralType: 'G8V',
    temperatureK: 5344,
    radiusSolar: 0.793,
    massSolar: 0.783,
    reference: GAIA_REF,
  },
  {
    id: 'altair',
    name: 'Altair',
    raDeg: 297.6958,
    decDeg: 8.8683,
    distanceLy: 16.73,
    apparentMag: 0.76,
    absoluteMag: 2.21,
    spectralType: 'A7V',
    temperatureK: 7550,
    radiusSolar: 1.8,
    massSolar: 1.86,
    reference: GAIA_REF,
  },
  {
    id: 'vega',
    name: 'Vega',
    raDeg: 279.2347,
    decDeg: 38.7837,
    distanceLy: 25.04,
    apparentMag: 0.03,
    absoluteMag: 0.58,
    spectralType: 'A0Va',
    temperatureK: 9602,
    radiusSolar: 2.362,
    massSolar: 2.135,
    reference: GAIA_REF,
  },
  {
    id: 'arcturus',
    name: 'Arcturus',
    raDeg: 213.9153,
    decDeg: 19.1824,
    distanceLy: 36.7,
    apparentMag: -0.05,
    absoluteMag: -0.31,
    spectralType: 'K1.5III',
    temperatureK: 4286,
    radiusSolar: 25.4,
    massSolar: 1.08,
    reference: GAIA_REF,
  },
  {
    id: 'trappist-1-star',
    name: 'TRAPPIST-1',
    raDeg: 346.6223,
    decDeg: -5.0414,
    distanceLy: 40.66,
    apparentMag: 18.8,
    absoluteMag: 18.4,
    spectralType: 'M8V',
    temperatureK: 2566,
    radiusSolar: 0.119,
    massSolar: 0.0898,
    reference: GAIA_REF,
  },
  {
    id: 'capella',
    name: 'Capella',
    raDeg: 79.1723,
    decDeg: 45.998,
    distanceLy: 42.9,
    apparentMag: 0.08,
    absoluteMag: -0.48,
    spectralType: 'G8III',
    temperatureK: 4970,
    radiusSolar: 11.98,
    massSolar: 2.57,
    reference: GAIA_REF,
  },
  {
    id: 'aldebaran',
    name: 'Aldebaran',
    raDeg: 68.9802,
    decDeg: 16.5093,
    distanceLy: 65.3,
    apparentMag: 0.86,
    absoluteMag: -0.64,
    spectralType: 'K5III',
    temperatureK: 3910,
    radiusSolar: 44.1,
    massSolar: 1.16,
    reference: GAIA_REF,
  },
  {
    id: 'canopus',
    name: 'Canopus',
    raDeg: 95.988,
    decDeg: -52.6957,
    distanceLy: 310,
    apparentMag: -0.74,
    absoluteMag: -5.71,
    spectralType: 'A9II',
    temperatureK: 7400,
    radiusSolar: 71.0,
    massSolar: 8.0,
    reference: GAIA_REF,
  },
  {
    id: 'polaris',
    name: 'Polaris',
    raDeg: 37.9546,
    decDeg: 89.2641,
    distanceLy: 447,
    apparentMag: 1.98,
    absoluteMag: -3.6,
    spectralType: 'F7Ib',
    temperatureK: 6015,
    radiusSolar: 37.5,
    massSolar: 5.4,
    reference: GAIA_REF,
  },
  {
    id: 'betelgeuse',
    name: 'Betelgeuse',
    raDeg: 88.7929,
    decDeg: 7.4071,
    distanceLy: 548,
    apparentMag: 0.42,
    absoluteMag: -5.85,
    spectralType: 'M1-2Ia-ab',
    temperatureK: 3600,
    radiusSolar: 764,
    massSolar: 16.5,
    reference: GAIA_REF,
  },
  {
    id: 'antares',
    name: 'Antares',
    raDeg: 247.3519,
    decDeg: -26.432,
    distanceLy: 550,
    apparentMag: 0.96,
    absoluteMag: -5.28,
    spectralType: 'M1.5Iab',
    temperatureK: 3660,
    radiusSolar: 680,
    massSolar: 12.0,
    reference: GAIA_REF,
  },
  {
    id: 'rigel',
    name: 'Rigel',
    raDeg: 78.6345,
    decDeg: -8.2016,
    distanceLy: 863,
    apparentMag: 0.13,
    absoluteMag: -7.84,
    spectralType: 'B8Ia',
    temperatureK: 12100,
    radiusSolar: 78.9,
    massSolar: 21.0,
    reference: GAIA_REF,
  },
  {
    id: 'deneb',
    name: 'Deneb',
    raDeg: 310.358,
    decDeg: 45.2803,
    distanceLy: 2615,
    apparentMag: 1.25,
    absoluteMag: -8.38,
    spectralType: 'A2Ia',
    temperatureK: 8525,
    radiusSolar: 203,
    massSolar: 19.0,
    reference: GAIA_REF,
  },
  {
    id: 'hde-226868',
    name: 'HDE 226868 (Cygnus X-1 Host)',
    raDeg: 299.5903,
    decDeg: 35.2016,
    distanceLy: 7200,
    apparentMag: 8.95,
    absoluteMag: -6.5,
    spectralType: 'O9.7Iab',
    temperatureK: 31000,
    radiusSolar: 22.3,
    massSolar: 40.6,
    reference: GAIA_REF,
  },
  {
    id: 'fomalhaut',
    name: 'Fomalhaut',
    raDeg: 344.4127,
    decDeg: -29.6222,
    distanceLy: 25.13,
    apparentMag: 1.16,
    absoluteMag: 1.72,
    spectralType: 'A3V',
    temperatureK: 8590,
    radiusSolar: 1.842,
    massSolar: 1.92,
    pmRaMasYr: 328.95,
    pmDecMasYr: -164.67,
    reference: GAIA_REF,
  },
  {
    id: 'spica',
    name: 'Spica',
    raDeg: 201.2983,
    decDeg: -11.1613,
    distanceLy: 250,
    apparentMag: 0.97,
    absoluteMag: -3.55,
    spectralType: 'B1III-IV',
    temperatureK: 25300,
    radiusSolar: 7.47,
    massSolar: 11.43,
    reference: GAIA_REF,
  },
  {
    id: 'pollux',
    name: 'Pollux',
    raDeg: 116.3289,
    decDeg: 28.0262,
    distanceLy: 33.78,
    apparentMag: 1.14,
    absoluteMag: 1.08,
    spectralType: 'K0III',
    temperatureK: 4666,
    radiusSolar: 9.06,
    massSolar: 1.91,
    pmRaMasYr: -626.55,
    pmDecMasYr: -45.8,
    reference: GAIA_REF,
  },
  {
    id: 'regulus',
    name: 'Regulus',
    raDeg: 152.0929,
    decDeg: 11.9672,
    distanceLy: 79.3,
    apparentMag: 1.35,
    absoluteMag: -0.57,
    spectralType: 'B8IVn',
    temperatureK: 12460,
    radiusSolar: 3.092,
    massSolar: 3.8,
    reference: GAIA_REF,
  },
  {
    id: 'wolf-359',
    name: 'Wolf 359 (CN Leonis)',
    raDeg: 164.1203,
    decDeg: 7.0147,
    distanceLy: 7.856,
    apparentMag: 13.54,
    absoluteMag: 16.65,
    spectralType: 'M6.5Ve',
    temperatureK: 2800,
    radiusSolar: 0.144,
    massSolar: 0.11,
    pmRaMasYr: -3842,
    pmDecMasYr: -2725,
    reference: GAIA_REF,
  },
  {
    id: 'eta-carinae',
    name: 'Eta Carinae (Homunculus LBV)',
    raDeg: 161.265,
    decDeg: -59.6845,
    distanceLy: 7_500,
    apparentMag: 4.3,
    absoluteMag: -8.6,
    spectralType: 'LBV (Hypergiant Binary)',
    temperatureK: 37_200,
    radiusSolar: 240,
    massSolar: 100,
    reference: GAIA_REF,
  },
  {
    id: 'uy-scuti',
    name: 'UY Scuti',
    raDeg: 276.9041,
    decDeg: -12.4654,
    distanceLy: 5_100,
    apparentMag: 8.29,
    absoluteMag: -6.2,
    spectralType: 'M4Ia (Red Hypergiant)',
    temperatureK: 3365,
    radiusSolar: 1708,
    massSolar: 8.5,
    reference: GAIA_REF,
  },
  {
    id: 'kepler-186',
    name: 'Kepler-186',
    raDeg: 298.6527,
    decDeg: 43.955,
    distanceLy: 579,
    apparentMag: 14.6,
    absoluteMag: 8.4,
    spectralType: 'M1V',
    temperatureK: 3755,
    radiusSolar: 0.523,
    massSolar: 0.544,
    reference: GAIA_REF,
  },
  {
    id: '55-cancri',
    name: '55 Cancri A (Copernicus)',
    raDeg: 133.1492,
    decDeg: 28.3308,
    distanceLy: 41.06,
    apparentMag: 5.95,
    absoluteMag: 5.47,
    spectralType: 'G8V',
    temperatureK: 5196,
    radiusSolar: 0.943,
    massSolar: 0.905,
    pmRaMasYr: -485.5,
    pmDecMasYr: -233.9,
    reference: GAIA_REF,
  },
];

export interface BackgroundStarSample {
  readonly raDeg: number;
  readonly decDeg: number;
  readonly distanceLy: number;
  readonly temperatureK: number;
  readonly apparentMag: number;
}

/**
 * Deterministic LCG PRNG so the Milky Way starfield is 100% reproducible across sessions & tests.
 */
function createSeededRng(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (Math.imul(1664525, s) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/**
 * Synthesize a realistic Galactic-plane-weighted background starfield matching the Milky Way
 * disk & central bulge distribution in Galactic coordinates (l, b) -> ICRS J2000 (RA, Dec).
 */
export function generateGalacticBackgroundStars(
  count = 6000,
  seed = 20260712,
): readonly BackgroundStarSample[] {
  const rng = createSeededRng(seed);
  const stars: BackgroundStarSample[] = [];
  const temperatures = [2800, 3600, 4600, 5800, 7200, 9500, 14500, 26000];

  for (let i = 0; i < count; i++) {
    const isDisk = rng() < 0.72;
    let lDeg: number;
    let bDeg: number;

    if (isDisk) {
      // Concentrate along galactic center (l ~ 0 / 360) and thin disk (|b| < 14 deg)
      const u = rng();
      lDeg = u < 0.35 ? (rng() - 0.5) * 70 : rng() * 360;
      if (lDeg < 0) lDeg += 360;
      // Box-Muller-like peaked latitude around galactic equator
      bDeg = ((rng() + rng() + rng()) / 3 - 0.5) * 32;
    } else {
      // Isotropic halo / foreground stars across the whole sky
      lDeg = rng() * 360;
      bDeg = Math.asin(rng() * 2 - 1) * (180 / Math.PI);
    }

    const eq = galacticToEquatorial(lDeg, bDeg);
    const distanceLy = 25 + Math.pow(rng(), 2) * 28_000;
    const tempIdx = Math.min(
      temperatures.length - 1,
      Math.floor(Math.pow(rng(), 1.65) * temperatures.length),
    );
    const temp = temperatures[tempIdx] ?? 5800;
    const apparentMag = 1.5 + rng() * 6.5;

    stars.push({
      raDeg: eq.raDeg,
      decDeg: eq.decDeg,
      distanceLy,
      temperatureK: temp,
      apparentMag,
    });
  }

  return stars;
}
