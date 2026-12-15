import { describe, expect, it } from 'vitest';
import { REAL_STAR_CATALOG, findCatalogRecordById } from '../../src/core/catalog';
import {
  STAR_RECORD_FLOAT_STRIDE,
  packStarCatalogBinary,
  propagateStarEquatorial,
  unpackStarChunkToAttributes,
} from '../../src/core/starCatalogPipeline';
import { GUIDED_TOURS, getGuidedTourById } from '../../src/core/tours';

describe('star catalog binary pipeline, proper motion & guided tours', () => {
  it('propagates Gaia/Hipparcos proper motion accurately over decades', () => {
    const barnard = REAL_STAR_CATALOG.find((s) => s.id === 'barnards-star');
    expect(barnard).toBeDefined();
    if (!barnard) return;

    const atJ2000 = propagateStarEquatorial(barnard, 0);
    expect(atJ2000.raDeg).toBe(barnard.raDeg);
    expect(atJ2000.decDeg).toBe(barnard.decDeg);

    // Barnard's Star moves ~10.36 arcseconds/yr north (+Dec)
    const after100Yr = propagateStarEquatorial(barnard, 36_525);
    expect(after100Yr.decDeg).toBeGreaterThan(barnard.decDeg + 0.25);

    // Zero proper motion shortcut
    const noPm = propagateStarEquatorial({ raDeg: 120, decDeg: -10 }, 36_525);
    expect(noPm).toEqual({ raDeg: 120, decDeg: -10 });
  });

  it('packs deterministic star chunks into Float32Array and unpacks WebGL attributes', () => {
    const chunkA = packStarCatalogBinary(REAL_STAR_CATALOG, 1_000, 0, 42);
    const chunkB = packStarCatalogBinary(REAL_STAR_CATALOG, 1_000, 0, 42);
    expect(chunkA.count).toBeGreaterThan(1_000);
    expect(chunkA.buffer.length).toBe(chunkA.count * STAR_RECORD_FLOAT_STRIDE);
    expect(chunkA.buffer).toEqual(chunkB.buffer);

    const attrs = unpackStarChunkToAttributes(chunkA, 4e11);
    expect(attrs.positions.length).toBe(chunkA.count * 3);
    expect(attrs.colors.length).toBe(chunkA.count * 3);
    expect(attrs.sizes.length).toBe(chunkA.count);
  });

  it('provides guided tours whose stops all resolve to valid catalog destinations', () => {
    expect(GUIDED_TOURS.length).toBeGreaterThanOrEqual(3);
    for (const tour of GUIDED_TOURS) {
      expect(getGuidedTourById(tour.id)).toBe(tour);
      expect(tour.stops.length).toBeGreaterThanOrEqual(3);
      for (const stop of tour.stops) {
        expect(findCatalogRecordById(stop.targetId)).not.toBeNull();
      }
    }
    expect(getGuidedTourById('non-existent')).toBeUndefined();
  });
});
