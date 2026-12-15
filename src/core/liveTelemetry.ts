/**
 * Optional live space telemetry adapter (ISS real-time orbital coordinates)
 * with timeout, validation, and graceful offline fallback.
 */

export interface LiveIssPosition {
  readonly latitudeDeg: number;
  readonly longitudeDeg: number;
  readonly altitudeKm: number;
  readonly velocityKmH: number;
  readonly timestampUnix: number;
  readonly source: 'live' | 'fallback';
}

export type FetchLike = (
  input: string,
  init?: { signal?: AbortSignal },
) => Promise<{
  ok: boolean;
  json: () => Promise<unknown>;
}>;

const FALLBACK_ISS: LiveIssPosition = {
  latitudeDeg: 28.5,
  longitudeDeg: -80.6,
  altitudeKm: 418.2,
  velocityKmH: 27_580,
  timestampUnix: 0,
  source: 'fallback',
};

function isFiniteNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value);
}

/**
 * Fetch current ISS telemetry from wheretheiss.at API, returning a verified
 * LiveIssPosition or a deterministic offline fallback if unavailable.
 */
export async function fetchLiveIssPosition(
  fetchImpl: FetchLike = globalThis.fetch,
  timeoutMs = 3000,
): Promise<LiveIssPosition> {
  const controller = new AbortController();
  const timer = setTimeout(() => {
    controller.abort();
  }, timeoutMs);

  try {
    const res = await fetchImpl('https://api.wheretheiss.at/v1/satellites/25544', {
      signal: controller.signal,
    });
    if (!res.ok) return FALLBACK_ISS;
    const raw: unknown = await res.json();
    if (typeof raw !== 'object' || raw === null) return FALLBACK_ISS;

    const record = raw as Record<string, unknown>;
    if (
      !isFiniteNumber(record.latitude) ||
      !isFiniteNumber(record.longitude) ||
      !isFiniteNumber(record.altitude) ||
      !isFiniteNumber(record.velocity) ||
      !isFiniteNumber(record.timestamp)
    ) {
      return FALLBACK_ISS;
    }

    return {
      latitudeDeg: record.latitude,
      longitudeDeg: record.longitude,
      altitudeKm: record.altitude,
      velocityKmH: record.velocity,
      timestampUnix: record.timestamp,
      source: 'live',
    };
  } catch {
    return FALLBACK_ISS;
  } finally {
    clearTimeout(timer);
  }
}

export interface SpaceWeatherTelemetry {
  readonly solarWindSpeedKmS: number;
  readonly protonDensityCm3: number;
  readonly kpIndex: number;
  readonly geomagneticStatus: 'Quiet' | 'Unsettled' | 'Active' | 'Storm';
  readonly timestampUtc: string;
  readonly source: 'live' | 'fallback';
}

const FALLBACK_SPACE_WEATHER: SpaceWeatherTelemetry = {
  solarWindSpeedKmS: 412,
  protonDensityCm3: 5.4,
  kpIndex: 2.3,
  geomagneticStatus: 'Quiet',
  timestampUtc: 'Offline nominal solar cycle baseline',
  source: 'fallback',
};

export function classifyKpStatus(kp: number): SpaceWeatherTelemetry['geomagneticStatus'] {
  if (kp >= 5) return 'Storm';
  if (kp >= 4) return 'Active';
  if (kp >= 3) return 'Unsettled';
  return 'Quiet';
}

/**
 * Fetch live solar wind plasma telemetry from NOAA SWPC JSON feeds,
 * falling back cleanly to nominal quiet-Sun values when offline or blocked.
 */
export async function fetchSpaceWeatherTelemetry(
  fetchImpl: FetchLike = globalThis.fetch,
  timeoutMs = 3000,
): Promise<SpaceWeatherTelemetry> {
  const controller = new AbortController();
  const timer = setTimeout(() => {
    controller.abort();
  }, timeoutMs);

  try {
    const [plasmaRes, kpRes] = await Promise.all([
      fetchImpl('https://services.swpc.noaa.gov/products/solar-wind/plasma-1-day.json', {
        signal: controller.signal,
      }),
      fetchImpl('https://services.swpc.noaa.gov/products/noaa-planetary-k-index.json', {
        signal: controller.signal,
      }),
    ]);

    if (!plasmaRes.ok) return FALLBACK_SPACE_WEATHER;
    const plasmaRaw: unknown = await plasmaRes.json();
    if (!Array.isArray(plasmaRaw) || plasmaRaw.length < 2) return FALLBACK_SPACE_WEATHER;

    const latestPlasma = plasmaRaw[plasmaRaw.length - 1] as unknown;
    if (!Array.isArray(latestPlasma) || latestPlasma.length < 3) return FALLBACK_SPACE_WEATHER;

    const timestampUtc = typeof latestPlasma[0] === 'string' ? latestPlasma[0] : 'Live UTC';
    const density = Number(latestPlasma[1]);
    const speed = Number(latestPlasma[2]);
    if (!Number.isFinite(density) || !Number.isFinite(speed) || speed <= 0) {
      return FALLBACK_SPACE_WEATHER;
    }

    let kpIndex = 2.0;
    if (kpRes.ok) {
      const kpRaw: unknown = await kpRes.json();
      if (Array.isArray(kpRaw) && kpRaw.length >= 2) {
        const lastKpRow = kpRaw[kpRaw.length - 1] as unknown;
        if (Array.isArray(lastKpRow) && lastKpRow.length >= 2) {
          const parsedKp = Number(lastKpRow[1]);
          if (Number.isFinite(parsedKp) && parsedKp >= 0) {
            kpIndex = parsedKp;
          }
        }
      }
    }

    return {
      solarWindSpeedKmS: speed,
      protonDensityCm3: density,
      kpIndex,
      geomagneticStatus: classifyKpStatus(kpIndex),
      timestampUtc,
      source: 'live',
    };
  } catch {
    return FALLBACK_SPACE_WEATHER;
  } finally {
    clearTimeout(timer);
  }
}
