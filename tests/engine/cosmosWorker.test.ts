import { describe, expect, it } from 'vitest';
import { selectQuadtreeNodes } from '../../src/core/quadtreeTerrain';
import { CosmosWorkerClient } from '../../src/engine/workerClient';
import { processWorkerRequest } from '../../src/engine/workers/cosmosWorker';

describe('CosmosWorker off-main-thread starfield & quadtree terrain worker', () => {
  it('processes star_chunk and terrain_patches requests deterministically', () => {
    const starRes = processWorkerRequest({
      type: 'build_star_chunk',
      requestId: 1,
      backgroundCount: 300,
      daysSinceJ2000: 0,
    });
    expect(starRes.type).toBe('star_chunk_ready');
    if (starRes.type === 'star_chunk_ready') {
      expect(starRes.payload.positions.length).toBeGreaterThan(300 * 3);
    }

    const nodes = selectQuadtreeNodes({ x: 0, y: 1, z: 0 }, 0.1, 2).slice(0, 2);
    const terrainRes = processWorkerRequest({
      type: 'build_terrain_patches',
      requestId: 2,
      planetId: 'mars',
      nodes,
      gridSegments: 6,
    });
    expect(terrainRes.type).toBe('terrain_patches_ready');
    if (terrainRes.type === 'terrain_patches_ready') {
      expect(terrainRes.patches).toHaveLength(nodes.length);
    }
  });

  it('falls back seamlessly on main thread when Web Worker is disabled/unavailable', async () => {
    const client = new CosmosWorkerClient(false);
    expect(client.isUsingWorker).toBe(false);

    const stars = await client.requestStarChunk(120, 0);
    expect(stars.sizes.length).toBeGreaterThan(120);

    const nodes = selectQuadtreeNodes({ x: 0, y: 0, z: 1 }, 0.1, 2).slice(0, 1);
    const patches = await client.requestTerrainPatches('moon', nodes, 6);
    expect(patches).toHaveLength(nodes.length);

    const missingPlanet = await client.requestTerrainPatches('unknown-planet', nodes, 6);
    expect(missingPlanet).toHaveLength(0);

    client.dispose();
  });
});
