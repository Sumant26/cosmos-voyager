import { describe, expect, it } from 'vitest';
import { SOLAR_SYSTEM_PLANETS } from '../../src/core/catalog/solarSystem';
import { AU_METERS } from '../../src/core/constants';
import { evaluateDiscoveries } from '../../src/core/discoveryLog';
import { stepOrbitLock } from '../../src/core/flight';
import { universePosFromMeters } from '../../src/core/math64';
import { sampleKeplerOrbitPoints } from '../../src/core/orbits';
import { stepRealismMetrics } from '../../src/core/realism';
import { buildVoyagerShareUrl, parseVoyagerUrlParams } from '../../src/core/urlState';

describe('orbit trails, orbit lock, realism telemetry, discovery log & URL state', () => {
  it('samples closed Keplerian orbit trail ellipses around Sol', () => {
    const mars = SOLAR_SYSTEM_PLANETS.find((p) => p.id === 'mars');
    expect(mars?.orbit).toBeDefined();
    if (!mars?.orbit) return;

    const pts = sampleKeplerOrbitPoints(mars.orbit, 48);
    expect(pts).toHaveLength(49);
    const first = pts[0];
    const last = pts[pts.length - 1];
    expect(first && last).toBeDefined();
    if (first && last) {
      expect(Math.hypot(first.x - last.x, first.y - last.y, first.z - last.z)).toBeLessThan(1e5);
    }
  });

  it('computes velocity-matched circular orbit lock steps around moving targets', () => {
    const target = universePosFromMeters({ x: AU_METERS, y: 0, z: 0 });
    const step1 = stepOrbitLock(target, 1e7, 0, 0.1);
    const step2 = stepOrbitLock(target, 1e7, step1.nextPhaseRad, 0.1);
    expect(step2.nextPhaseRad).toBeGreaterThan(step1.nextPhaseRad);
    expect(Math.hypot(step1.velocityMs.x, step1.velocityMs.z)).toBeGreaterThan(100_000);
  });

  it('simulates hull heating, radiation belts, and delta-v expenditure in Realism Mode', () => {
    const deepSpace = stepRealismMetrics({
      prevHullTempK: 278,
      speedMs: 500,
      solarDistanceM: AU_METERS,
      nearestPlanetAltM: null,
      nearestPlanetAtmoAtm: 0,
      nearestPlanetScaleHeightM: 0,
      nearestObjectId: 'earth',
      blackHolePhase: 'outside',
      dtSeconds: 0.1,
    });
    expect(deepSpace.radiationMsvHr).toBeCloseTo(0.05, 2);

    const extreme = stepRealismMetrics({
      prevHullTempK: 300,
      speedMs: 25_000,
      solarDistanceM: 0.08 * AU_METERS,
      nearestPlanetAltM: 5_000,
      nearestPlanetAtmoAtm: 1.5,
      nearestPlanetScaleHeightM: 8_500,
      nearestObjectId: 'sgr-1806-20',
      blackHolePhase: 'photon_sphere',
      dtSeconds: 0.1,
    });
    expect(extreme.hullTempK).toBeGreaterThan(320);
    expect(extreme.radiationMsvHr).toBeGreaterThan(200);
    expect(extreme.deltaVStepMs).toBeGreaterThan(0);
  });

  it('logs unique discoveries across destinations, landmarks, black holes, and wormholes', () => {
    const added = evaluateDiscoveries({
      existingIds: ['earth'],
      nearestObjectId: 'mars',
      nearestObjectName: 'Mars',
      nearestDistanceM: 5_000_000,
      surfaceAltitudeM: 1_200_000,
      nearestLandmarkName: 'Olympus Mons',
      blackHolePhase: 'photon_sphere',
      activeWormholeId: 'wormhole-galactic-core',
      nowIso: '2026-12-07T14:00:00Z',
    });

    expect(added.map((d) => d.id)).toEqual([
      'mars',
      'landmark:Olympus Mons',
      'rel:photon_sphere',
      'wh:wormhole-galactic-core',
    ]);

    // Deduplicated on repeat call
    const dupes = evaluateDiscoveries({
      existingIds: ['earth', ...added.map((d) => d.id)],
      nearestObjectId: 'mars',
      nearestObjectName: 'Mars',
      nearestDistanceM: 5_000_000,
      surfaceAltitudeM: 1_200_000,
      nearestLandmarkName: 'Olympus Mons',
      blackHolePhase: 'photon_sphere',
      activeWormholeId: 'wormhole-galactic-core',
    });
    expect(dupes).toHaveLength(0);
  });

  it('parses and builds shareable deep-link URLs cleanly', () => {
    const shareUrl = buildVoyagerShareUrl('https://cosmos.example.com/?old=1', {
      targetId: 'titan',
      cameraMode: 'cockpit',
      tourId: 'tour-solar-worlds',
    });
    expect(shareUrl).toBe(
      'https://cosmos.example.com/?target=titan&cam=cockpit&tour=tour-solar-worlds',
    );

    const parsed = parseVoyagerUrlParams('?target=titan&cam=cockpit&tour=tour-solar-worlds');
    expect(parsed).toEqual({
      targetId: 'titan',
      cameraMode: 'cockpit',
      tourId: 'tour-solar-worlds',
    });

    const invalidCam = parseVoyagerUrlParams('?cam=unknown');
    expect(invalidCam.cameraMode).toBeUndefined();
  });
});
