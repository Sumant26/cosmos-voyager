import { ALL_PLANETS, REAL_STAR_CATALOG } from '../../core/catalog';
import { buildTerrainPatchGeometryData } from '../../core/quadtreeTerrain';
import type { QuadtreeNodeSpec, TerrainPatchGeometryData } from '../../core/quadtreeTerrain';
import { packStarCatalogBinary, unpackStarChunkToAttributes } from '../../core/starCatalogPipeline';
import type { UnpackedStarVertexBuffers } from '../../core/starCatalogPipeline';

export type CosmosWorkerRequest =
  | {
      readonly type: 'build_star_chunk';
      readonly requestId: number;
      readonly backgroundCount: number;
      readonly daysSinceJ2000: number;
    }
  | {
      readonly type: 'build_terrain_patches';
      readonly requestId: number;
      readonly planetId: string;
      readonly nodes: readonly QuadtreeNodeSpec[];
      readonly gridSegments: number;
    };

export type CosmosWorkerResponse =
  | {
      readonly type: 'star_chunk_ready';
      readonly requestId: number;
      readonly payload: UnpackedStarVertexBuffers;
    }
  | {
      readonly type: 'terrain_patches_ready';
      readonly requestId: number;
      readonly planetId: string;
      readonly patches: readonly TerrainPatchGeometryData[];
    };

/**
 * Pure message handler shared by both Web Worker runtime and main-thread fallback/tests.
 */
export function processWorkerRequest(req: CosmosWorkerRequest): CosmosWorkerResponse {
  if (req.type === 'build_star_chunk') {
    const chunk = packStarCatalogBinary(REAL_STAR_CATALOG, req.backgroundCount, req.daysSinceJ2000);
    const payload = unpackStarChunkToAttributes(chunk);
    return {
      type: 'star_chunk_ready',
      requestId: req.requestId,
      payload,
    };
  }

  const planet = ALL_PLANETS.find((p) => p.id === req.planetId);
  const patches: TerrainPatchGeometryData[] = planet
    ? req.nodes.map((node) => buildTerrainPatchGeometryData(planet, node, req.gridSegments))
    : [];

  return {
    type: 'terrain_patches_ready',
    requestId: req.requestId,
    planetId: req.planetId,
    patches,
  };
}

interface WorkerGlobalLike {
  onmessage: ((ev: MessageEvent<CosmosWorkerRequest>) => void) | null;
  postMessage: (message: CosmosWorkerResponse, transfer: Transferable[]) => void;
}

if (
  typeof self !== 'undefined' &&
  typeof (self as unknown as { document?: unknown }).document === 'undefined'
) {
  const scope = self as unknown as WorkerGlobalLike;
  scope.onmessage = (ev: MessageEvent<CosmosWorkerRequest>) => {
    const res = processWorkerRequest(ev.data);
    if (res.type === 'star_chunk_ready') {
      scope.postMessage(res, [
        res.payload.positions.buffer,
        res.payload.colors.buffer,
        res.payload.sizes.buffer,
      ]);
      return;
    }
    const transfers: Transferable[] = [];
    for (const p of res.patches) {
      transfers.push(p.positions.buffer, p.normals.buffer, p.colors.buffer, p.indices.buffer);
    }
    scope.postMessage(res, transfers);
  };
}
