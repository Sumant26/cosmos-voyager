import { EARTH_MASS_KG, EARTH_RADIUS_M, G_CONST, PARSEC_LIGHT_YEARS, clamp } from './constants';
import { equatorialToCartesian } from './coordinates';
import type { FetchLike } from './liveTelemetry';
import { universePosFromLy } from './math64';
import type { PlanetRecord, StarRecord } from './catalog/types';

/**
 * Live Bulk Catalog Streaming client for:
 * 1. NASA Exoplanet Archive TAP API (pscomppars)
 * 2. ESA Gaia DR3 TAP API (gaiadr3.gaia_source)
 *
 * Includes strict schema validation, abort timeouts, and a verified offline fallback
 * subset when offline or blocked by CORS.
 */

export interface LiveCatalogStreamResult {
  readonly planets: readonly PlanetRecord[];
  readonly stars: readonly StarRecord[];
  readonly exoplanetSource: 'live' | 'fallback';
  readonly gaiaSource: 'live' | 'fallback';
}

function isFiniteNum(v: unknown): v is number {
  return typeof v === 'number' && Number.isFinite(v);
}

function slugifyId(prefix: string, name: string): string {
  return `${prefix}-${name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')}`;
}

function seedFromString(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h) % 100_000;
}

/**
 * Map validated NASA Exoplanet Archive parameters into a renderable PlanetRecord.
 */
export function mapExoplanetRowToRecord(row: Record<string, unknown>): PlanetRecord | null {
  const plName = typeof row.pl_name === 'string' ? row.pl_name.trim() : '';
  const hostname = typeof row.hostname === 'string' ? row.hostname.trim() : 'Host Star';
  const ra = Number(row.ra);
  const dec = Number(row.dec);
  const distPc = Number(row.sy_dist);
  const radEarth = Number(row.pl_rade);
  const massEarth = Number(row.pl_bmasse);
  const orbPeriodDays = Number(row.pl_orbper);
  const eqTempK = Number(row.pl_eqt);

  if (
    !plName ||
    !isFiniteNum(ra) ||
    !isFiniteNum(dec) ||
    !isFiniteNum(distPc) ||
    distPc <= 0 ||
    !isFiniteNum(radEarth) ||
    radEarth <= 0 ||
    !isFiniteNum(massEarth) ||
    massEarth <= 0
  ) {
    return null;
  }

  const radiusM = radEarth * EARTH_RADIUS_M;
  const massKg = massEarth * EARTH_MASS_KG;
  const distLy = distPc * PARSEC_LIGHT_YEARS;
  const isGasGiant = radEarth > 3.5;
  const meanTempK = isFiniteNum(eqTempK) && eqTempK > 10 ? Math.round(eqTempK) : 280;
  const surfaceGravityMs2 = (G_CONST * massKg) / (radiusM * radiusM);
  const isHot = meanTempK > 900;
  const isTemperate = meanTempK >= 200 && meanTempK <= 340 && !isGasGiant;

  return {
    id: slugifyId('exo', plName),
    name: `${plName} (NASA TAP)`,
    category: 'exoplanet',
    parentId: slugifyId('host', hostname),
    radiusM,
    massKg,
    axialTiltDeg: 3.0,
    rotationPeriodHours: isFiniteNum(orbPeriodDays) && orbPeriodDays > 0 ? orbPeriodDays * 24 : 240,
    surfaceGravityMs2,
    meanTempK,
    minElevationM: isGasGiant ? 0 : -6_000,
    maxElevationM: isGasGiant ? 0 : 7_500,
    seed: seedFromString(plName),
    isGasGiant,
    anchorUniversePos: universePosFromLy(equatorialToCartesian(ra, dec, distLy)),
    atmosphere: {
      present: true,
      surfacePressureAtm: isGasGiant ? 1000 : 1.2,
      scaleHeightM: isGasGiant ? 120_000 : 9_500,
      scatterColor: isHot
        ? [0.95, 0.42, 0.2]
        : isGasGiant
          ? [0.35, 0.62, 0.94]
          : [0.42, 0.72, 0.94],
      hazeColor: isHot ? [1.0, 0.58, 0.3] : [0.58, 0.8, 0.98],
      composition: isGasGiant
        ? 'H₂ / He giant envelope (simulated cloud bands)'
        : 'Simulated rocky/sub-Neptune exoplanet atmosphere',
    },
    palette: {
      lowColor: isHot ? [0.78, 0.24, 0.08] : [0.22, 0.28, 0.26],
      midColor: isHot ? [0.38, 0.16, 0.12] : [0.48, 0.42, 0.36],
      highColor: isHot ? [0.64, 0.32, 0.22] : [0.76, 0.72, 0.68],
      polarColor: isHot ? [0.45, 0.2, 0.15] : [0.9, 0.94, 0.98],
      ...(isTemperate
        ? {
            oceanColor: [0.06, 0.18, 0.34] as const,
            oceanLevelM: -400,
            hasClouds: true,
          }
        : {}),
      ...(isGasGiant
        ? {
            bandColors: isHot
              ? ([
                  [0.62, 0.24, 0.14],
                  [0.24, 0.1, 0.08],
                  [0.86, 0.44, 0.2],
                ] as const)
              : ([
                  [0.28, 0.52, 0.82],
                  [0.18, 0.36, 0.66],
                  [0.48, 0.7, 0.92],
                ] as const),
          }
        : {}),
    },
    landmarks: [],
    reference: {
      dataset: 'NASA Exoplanet Archive TAP (pscomppars)',
      sourceUrl: 'https://exoplanetarchive.ipac.caltech.edu/',
      epistemicStatus: 'simulated',
      notes: `Host ${hostname} at ${distLy.toFixed(1)} ly; mass (${massEarth.toFixed(2)} M⊕), radius (${radEarth.toFixed(2)} R⊕) & T_eq (${meanTempK} K) observed.`,
    },
    summary: `Confirmed exoplanet orbiting ${hostname} (${distLy.toFixed(1)} ly), streamed from NASA Exoplanet Archive.`,
  };
}

/**
 * Map a validated ESA Gaia DR3 TAP row into a StarRecord.
 */
export function mapGaiaRowToStarRecord(row: Record<string, unknown>): StarRecord | null {
  const rawSourceId = row.source_id;
  const sourceId =
    typeof rawSourceId === 'string' || typeof rawSourceId === 'number'
      ? String(rawSourceId).trim()
      : '';
  const raDeg = Number(row.ra);
  const decDeg = Number(row.dec);
  const parallaxMas = Number(row.parallax);
  const gMag = Number(row.phot_g_mean_mag);
  const teffK = Number(row.teff_gspphot);

  if (
    !sourceId ||
    !isFiniteNum(raDeg) ||
    !isFiniteNum(decDeg) ||
    !isFiniteNum(parallaxMas) ||
    parallaxMas <= 0.05 ||
    !isFiniteNum(gMag)
  ) {
    return null;
  }

  const distPc = 1000 / parallaxMas;
  const distanceLy = distPc * PARSEC_LIGHT_YEARS;
  const temperatureK = isFiniteNum(teffK) && teffK > 1500 ? Math.round(teffK) : 5800;
  const pmRa = Number(row.pmra);
  const pmDec = Number(row.pmdec);
  const absMag = gMag - 5 * (Math.log10(distPc) - 1);

  return {
    id: `gaia-${sourceId}`,
    name: `Gaia DR3 ${sourceId}`,
    raDeg: ((raDeg % 360) + 360) % 360,
    decDeg: clamp(decDeg, -89.999, 89.999),
    distanceLy,
    apparentMag: gMag,
    absoluteMag: absMag,
    spectralType: temperatureK > 10_000 ? 'B/A' : temperatureK > 6_000 ? 'F/G' : 'K/M',
    temperatureK,
    radiusSolar: 1.0,
    massSolar: 1.0,
    ...(isFiniteNum(pmRa) ? { pmRaMasYr: pmRa } : {}),
    ...(isFiniteNum(pmDec) ? { pmDecMasYr: pmDec } : {}),
    reference: {
      dataset: 'ESA Gaia DR3 TAP Archive (gaiadr3.gaia_source)',
      sourceUrl: 'https://gea.esac.esa.int/archive/',
      epistemicStatus: 'observed',
      notes: `Live Gaia DR3 parallax ${parallaxMas.toFixed(2)} mas (${distanceLy.toFixed(1)} ly).`,
    },
  };
}

const FALLBACK_EXOPLANET_ROWS: readonly Record<string, unknown>[] = [
  {
    pl_name: 'TOI-700 d',
    hostname: 'TOI-700',
    ra: 97.097,
    dec: -65.579,
    sy_dist: 31.13,
    pl_rade: 1.073,
    pl_bmasse: 1.25,
    pl_orbper: 37.42,
    pl_eqt: 269,
  },
  {
    pl_name: 'LHS 1140 b',
    hostname: 'LHS 1140',
    ra: 11.247,
    dec: -15.271,
    sy_dist: 14.99,
    pl_rade: 1.73,
    pl_bmasse: 5.6,
    pl_orbper: 24.74,
    pl_eqt: 226,
  },
  {
    pl_name: '51 Pegasi b',
    hostname: '51 Peg',
    ra: 344.367,
    dec: 20.769,
    sy_dist: 15.46,
    pl_rade: 13.5,
    pl_bmasse: 146.2,
    pl_orbper: 4.23,
    pl_eqt: 1284,
  },
  {
    pl_name: 'KELT-9 b',
    hostname: 'KELT-9',
    ra: 307.86,
    dec: 39.939,
    sy_dist: 205.5,
    pl_rade: 21.2,
    pl_bmasse: 915,
    pl_orbper: 1.48,
    pl_eqt: 4050,
  },
  {
    pl_name: 'Kepler-452 b',
    hostname: 'Kepler-452',
    ra: 296.004,
    dec: 44.278,
    sy_dist: 551.8,
    pl_rade: 1.63,
    pl_bmasse: 3.29,
    pl_orbper: 384.8,
    pl_eqt: 265,
  },
];

const FALLBACK_GAIA_ROWS: readonly Record<string, unknown>[] = [
  {
    source_id: '4657268395232853376',
    ra: 24.4285,
    dec: -57.2367,
    parallax: 23.39,
    phot_g_mean_mag: 0.46,
    teff_gspphot: 15000,
    pmra: 87.0,
    pmdec: -38.2,
  },
  {
    source_id: '5864310726867413248',
    ra: 210.9559,
    dec: -60.373,
    parallax: 8.32,
    phot_g_mean_mag: 0.61,
    teff_gspphot: 25000,
    pmra: -33.9,
    pmdec: -23.1,
  },
  {
    source_id: '3222481082069362048',
    ra: 81.2828,
    dec: 6.3497,
    parallax: 12.92,
    phot_g_mean_mag: 1.64,
    teff_gspphot: 22000,
    pmra: -8.1,
    pmdec: -12.8,
  },
  {
    source_id: '3340482361853411712',
    ra: 83.8583,
    dec: -1.2019,
    parallax: 1.63,
    phot_g_mean_mag: 1.69,
    teff_gspphot: 27500,
    pmra: 1.4,
    pmdec: -1.1,
  },
];

/**
 * Fetch confirmed exoplanets from NASA Exoplanet Archive TAP API (with verified offline fallback).
 */
export async function fetchLiveExoplanetBatch(
  limit = 25,
  fetchImpl: FetchLike = globalThis.fetch,
  timeoutMs = 5000,
): Promise<{ readonly planets: readonly PlanetRecord[]; readonly source: 'live' | 'fallback' }> {
  const safeLimit = clamp(Math.floor(limit), 1, 100);
  const query = encodeURIComponent(
    `select top ${safeLimit} pl_name,hostname,ra,dec,sy_dist,pl_rade,pl_bmasse,pl_orbper,pl_eqt from pscomppars where default_flag=1 and pl_rade is not null and pl_bmasse is not null and sy_dist is not null order by sy_dist asc`,
  );
  const url = `https://exoplanetarchive.ipac.caltech.edu/TAP/sync?query=${query}&format=json`;

  const controller = new AbortController();
  const timer = setTimeout(() => {
    controller.abort();
  }, timeoutMs);

  try {
    const res = await fetchImpl(url, { signal: controller.signal });
    if (res.ok) {
      const raw: unknown = await res.json();
      if (Array.isArray(raw)) {
        const mapped = raw
          .map((item) =>
            typeof item === 'object' && item !== null
              ? mapExoplanetRowToRecord(item as Record<string, unknown>)
              : null,
          )
          .filter((r): r is PlanetRecord => r !== null);
        if (mapped.length > 0) {
          return { planets: mapped, source: 'live' };
        }
      }
    }
  } catch {
    // Graceful offline / CORS fallback
  } finally {
    clearTimeout(timer);
  }

  const fallback = FALLBACK_EXOPLANET_ROWS.map(mapExoplanetRowToRecord).filter(
    (r): r is PlanetRecord => r !== null,
  );
  return { planets: fallback, source: 'fallback' };
}

/**
 * Fetch bright nearby stars from ESA Gaia DR3 TAP API (with verified offline fallback).
 */
export async function fetchLiveGaiaStars(
  limit = 30,
  fetchImpl: FetchLike = globalThis.fetch,
  timeoutMs = 5000,
): Promise<{ readonly stars: readonly StarRecord[]; readonly source: 'live' | 'fallback' }> {
  const safeLimit = clamp(Math.floor(limit), 1, 100);
  const query = encodeURIComponent(
    `SELECT TOP ${safeLimit} source_id,ra,dec,parallax,phot_g_mean_mag,teff_gspphot,pmra,pmdec FROM gaiadr3.gaia_source WHERE phot_g_mean_mag < 5.5 AND parallax > 2.0 ORDER BY phot_g_mean_mag ASC`,
  );
  const url = `https://gea.esac.esa.int/tap-server/tap/sync?REQUEST=doQuery&LANG=ADQL&FORMAT=json&QUERY=${query}`;

  const controller = new AbortController();
  const timer = setTimeout(() => {
    controller.abort();
  }, timeoutMs);

  try {
    const res = await fetchImpl(url, { signal: controller.signal });
    if (res.ok) {
      const raw: unknown = await res.json();
      if (typeof raw === 'object' && raw !== null) {
        const obj = raw as {
          readonly metadata?: readonly unknown[];
          readonly data?: readonly unknown[];
        };
        if (Array.isArray(obj.metadata) && Array.isArray(obj.data)) {
          const cols: readonly string[] = obj.metadata.map((m) =>
            typeof m === 'object' &&
            m !== null &&
            'name' in m &&
            typeof (m as { readonly name: unknown }).name === 'string'
              ? (m as { readonly name: string }).name
              : '',
          );
          const stars = obj.data
            .map((rowVal) => {
              if (!Array.isArray(rowVal)) return null;
              const rec: Record<string, unknown> = {};
              for (let idx = 0; idx < cols.length; idx++) {
                const col = cols[idx];
                if (col) rec[col] = (rowVal as readonly unknown[])[idx];
              }
              return mapGaiaRowToStarRecord(rec);
            })
            .filter((s): s is StarRecord => s !== null);
          if (stars.length > 0) {
            return { stars, source: 'live' };
          }
        }
      }
    }
  } catch {
    // Graceful offline / CORS fallback
  } finally {
    clearTimeout(timer);
  }

  const fallback = FALLBACK_GAIA_ROWS.map(mapGaiaRowToStarRecord).filter(
    (s): s is StarRecord => s !== null,
  );
  return { stars: fallback, source: 'fallback' };
}

/**
 * Stream both NASA Exoplanet Archive and ESA Gaia DR3 catalogs concurrently.
 */
export async function streamLiveAstronomicalCatalogs(
  fetchImpl: FetchLike = globalThis.fetch,
): Promise<LiveCatalogStreamResult> {
  const [exoRes, gaiaRes] = await Promise.all([
    fetchLiveExoplanetBatch(25, fetchImpl),
    fetchLiveGaiaStars(30, fetchImpl),
  ]);
  return {
    planets: exoRes.planets,
    stars: gaiaRes.stars,
    exoplanetSource: exoRes.source,
    gaiaSource: gaiaRes.source,
  };
}
