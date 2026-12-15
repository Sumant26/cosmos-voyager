import { describe, expect, it } from 'vitest';
import { SOLAR_SYSTEM_PLANETS } from '../../src/core/catalog/solarSystem';
import {
  buildTerrainPatchGeometryData,
  cubeFaceUvToSphereNormal,
  selectQuadtreeNodes,
} from '../../src/core/quadtreeTerrain';
import type { CubeFaceId } from '../../src/core/quadtreeTerrain';

describe('cube-sphere quadtree terrain LOD', () => {
  it('maps all 6 cube faces onto unit sphere normals', () => {
    for (let f = 0; f < 6; f++) {
      const n = cubeFaceUvToSphereNormal(f as CubeFaceId, 0.35, -0.45);
      expect(Math.hypot(n.x, n.y, n.z)).toBeCloseTo(1, 6);
    }
  });

  it('selects refined quadtree patches only when approaching planetary surface', () => {
    const highOrbit = selectQuadtreeNodes({ x: 0, y: 0, z: 1 }, 3.5, 3);
    expect(highOrbit).toHaveLength(0);

    const lowOrbit = selectQuadtreeNodes({ x: 0, y: 0, z: 1 }, 0.08, 3);
    expect(lowOrbit.length).toBeGreaterThan(0);
    expect(lowOrbit.some((n) => n.level >= 2)).toBe(true);
  });

  it('builds terrain patch vertex buffers, normals, colors, and triangle indices', () => {
    const mars = SOLAR_SYSTEM_PLANETS.find((p) => p.id === 'mars');
    const earth = SOLAR_SYSTEM_PLANETS.find((p) => p.id === 'earth');
    expect(mars).toBeDefined();
    expect(earth).toBeDefined();
    if (!mars || !earth) return;

    const nodes = selectQuadtreeNodes({ x: 1, y: 0, z: 0 }, 0.08, 2);
    const node = nodes[0];
    expect(node).toBeDefined();
    if (!node) return;

    const marsPatch = buildTerrainPatchGeometryData(mars, node, 8);
    expect(marsPatch.positions.length).toBe(9 * 9 * 3);
    expect(marsPatch.normals.length).toBe(9 * 9 * 3);
    expect(marsPatch.colors.length).toBe(9 * 9 * 3);
    expect(marsPatch.indices.length).toBe(8 * 8 * 6);

    const earthPatch = buildTerrainPatchGeometryData(earth, node, 6);
    expect(earthPatch.positions.length).toBe(7 * 7 * 3);
  });
});
