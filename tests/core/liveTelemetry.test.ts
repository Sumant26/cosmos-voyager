import { describe, expect, it, vi } from 'vitest';
import {
  classifyKpStatus,
  fetchLiveIssPosition,
  fetchSpaceWeatherTelemetry,
} from '../../src/core/liveTelemetry';
import type { FetchLike } from '../../src/core/liveTelemetry';

describe('live ISS telemetry adapter', () => {
  it('parses valid live ISS API responses', async () => {
    const mockFetch: FetchLike = vi.fn().mockResolvedValue({
      ok: true,
      json: () =>
        Promise.resolve({
          latitude: 51.5,
          longitude: -0.12,
          altitude: 420.5,
          velocity: 27_600,
          timestamp: 1_700_000_000,
        }),
    });

    const iss = await fetchLiveIssPosition(mockFetch);
    expect(iss.source).toBe('live');
    expect(iss.latitudeDeg).toBe(51.5);
    expect(iss.altitudeKm).toBe(420.5);
  });

  it('falls back gracefully on non-OK HTTP, malformed payload, or network rejection', async () => {
    const httpErr: FetchLike = vi.fn().mockResolvedValue({
      ok: false,
      json: () => Promise.resolve({}),
    });
    expect((await fetchLiveIssPosition(httpErr)).source).toBe('fallback');

    const badShape: FetchLike = vi.fn().mockResolvedValue({
      ok: true,
      json: () => Promise.resolve({ latitude: 'invalid' }),
    });
    expect((await fetchLiveIssPosition(badShape)).source).toBe('fallback');

    const rejected: FetchLike = vi.fn().mockRejectedValue(new Error('offline'));
    expect((await fetchLiveIssPosition(rejected)).source).toBe('fallback');
  });

  it('parses live NOAA SWPC space weather and falls back cleanly when offline', async () => {
    expect(classifyKpStatus(1.5)).toBe('Quiet');
    expect(classifyKpStatus(3.3)).toBe('Unsettled');
    expect(classifyKpStatus(4.2)).toBe('Active');
    expect(classifyKpStatus(6.0)).toBe('Storm');

    const mockSwpcFetch: FetchLike = vi.fn().mockImplementation((url: string) => {
      if (url.includes('plasma')) {
        return Promise.resolve({
          ok: true,
          json: () =>
            Promise.resolve([
              ['time_tag', 'density', 'speed', 'temperature'],
              ['2026-12-07 14:00:00.000', '7.2', '535.4', '120000'],
            ]),
        });
      }
      return Promise.resolve({
        ok: true,
        json: () =>
          Promise.resolve([
            ['time_tag', 'Kp'],
            ['2026-12-07 12:00:00.000', '4.33'],
          ]),
      });
    });

    const weather = await fetchSpaceWeatherTelemetry(mockSwpcFetch);
    expect(weather.source).toBe('live');
    expect(weather.solarWindSpeedKmS).toBeCloseTo(535.4, 1);
    expect(weather.kpIndex).toBeCloseTo(4.33, 2);
    expect(weather.geomagneticStatus).toBe('Active');

    const failFetch: FetchLike = vi.fn().mockRejectedValue(new Error('network error'));
    const fallback = await fetchSpaceWeatherTelemetry(failFetch);
    expect(fallback.source).toBe('fallback');
    expect(fallback.geomagneticStatus).toBe('Quiet');
  });
});
