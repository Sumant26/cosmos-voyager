import { describe, expect, it, vi } from 'vitest';
import {
  fetchLiveExoplanetBatch,
  fetchLiveGaiaStars,
  mapExoplanetRowToRecord,
  mapGaiaRowToStarRecord,
  streamLiveAstronomicalCatalogs,
} from '../../src/core/liveCatalogs';

describe('live NASA Exoplanet & ESA Gaia TAP catalog streaming', () => {
  it('maps valid NASA Exoplanet TAP rows and rejects invalid rows', () => {
    const rocky = mapExoplanetRowToRecord({
      pl_name: 'Proxima Cen b',
      hostname: 'Proxima Cen',
      ra: 217.4289,
      dec: -62.6795,
      sy_dist: 1.301,
      pl_rade: 1.07,
      pl_bmasse: 1.07,
      pl_orbper: 11.186,
      pl_eqt: 234,
    });
    expect(rocky).not.toBeNull();
    expect(rocky?.id).toBe('exo-proxima-cen-b');
    expect(rocky?.category).toBe('exoplanet');
    expect(rocky?.isGasGiant).toBe(false);
    expect(rocky?.reference.epistemicStatus).toBe('simulated');

    const hotGiant = mapExoplanetRowToRecord({
      pl_name: 'HD 209458 b',
      hostname: 'HD 209458',
      ra: 330.795,
      dec: 18.884,
      sy_dist: 48.3,
      pl_rade: 15.6,
      pl_bmasse: 220,
      pl_orbper: 3.52,
      pl_eqt: 1449,
    });
    expect(hotGiant?.isGasGiant).toBe(true);
    expect(hotGiant?.palette.bandColors?.length).toBeGreaterThanOrEqual(3);

    expect(
      mapExoplanetRowToRecord({
        pl_name: '',
        ra: 10,
        dec: 10,
        sy_dist: 5,
        pl_rade: 1,
        pl_bmasse: 1,
      }),
    ).toBeNull();
    expect(
      mapExoplanetRowToRecord({
        pl_name: 'Bad Dist',
        ra: 10,
        dec: 10,
        sy_dist: -1,
        pl_rade: 1,
        pl_bmasse: 1,
      }),
    ).toBeNull();
  });

  it('maps valid ESA Gaia DR3 TAP rows and rejects distant/invalid rows', () => {
    const star = mapGaiaRowToStarRecord({
      source_id: '5853498713190525696',
      ra: 217.429,
      dec: -62.679,
      parallax: 768.07,
      phot_g_mean_mag: 8.98,
      teff_gspphot: 2980,
      pmra: -3781.7,
      pmdec: 769.4,
    });
    expect(star).not.toBeNull();
    expect(star?.id).toBe('gaia-5853498713190525696');
    expect(star?.distanceLy).toBeCloseTo(4.246, 1);
    expect(star?.spectralType).toBe('K/M');

    expect(
      mapGaiaRowToStarRecord({
        source_id: 'bad',
        ra: 10,
        dec: 10,
        parallax: 0.01,
        phot_g_mean_mag: 5,
      }),
    ).toBeNull();
  });

  it('fetches live NASA exoplanets & Gaia DR3 TAP JSON when online and falls back gracefully offline', async () => {
    const liveFetch = vi.fn((input: string | URL | Request) => {
      const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;
      if (url.includes('exoplanetarchive.ipac.caltech.edu')) {
        return Promise.resolve({
          ok: true,
          json: () =>
            Promise.resolve([
              {
                pl_name: 'GJ 1214 b',
                hostname: 'GJ 1214',
                ra: 258.828,
                dec: 4.963,
                sy_dist: 14.65,
                pl_rade: 2.74,
                pl_bmasse: 8.17,
                pl_orbper: 1.58,
                pl_eqt: 596,
              },
            ]),
        } as unknown as Response);
      }
      return Promise.resolve({
        ok: true,
        json: () =>
          Promise.resolve({
            metadata: [
              { name: 'source_id' },
              { name: 'ra' },
              { name: 'dec' },
              { name: 'parallax' },
              { name: 'phot_g_mean_mag' },
              { name: 'teff_gspphot' },
              { name: 'pmra' },
              { name: 'pmdec' },
            ],
            data: [['1234567890', 101.287, -16.716, 379.21, -1.46, 9940, -546.0, -1223.1]],
          }),
      } as unknown as Response);
    });

    const exoLive = await fetchLiveExoplanetBatch(10, liveFetch);
    expect(exoLive.source).toBe('live');
    expect(exoLive.planets[0]?.id).toBe('exo-gj-1214-b');

    const gaiaLive = await fetchLiveGaiaStars(10, liveFetch);
    expect(gaiaLive.source).toBe('live');
    expect(gaiaLive.stars[0]?.id).toBe('gaia-1234567890');

    const streamLive = await streamLiveAstronomicalCatalogs(liveFetch);
    expect(streamLive.exoplanetSource).toBe('live');
    expect(streamLive.gaiaSource).toBe('live');

    const failingFetch = vi.fn(() => Promise.reject(new Error('offline')));
    const streamFallback = await streamLiveAstronomicalCatalogs(failingFetch);
    expect(streamFallback.exoplanetSource).toBe('fallback');
    expect(streamFallback.gaiaSource).toBe('fallback');
    expect(streamFallback.planets.length).toBeGreaterThanOrEqual(5);
    expect(streamFallback.stars.length).toBeGreaterThanOrEqual(4);
  });
});
