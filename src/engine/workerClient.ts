import type { QuadtreeNodeSpec, TerrainPatchGeometryData } from '../core/quadtreeTerrain';
import type { UnpackedStarVertexBuffers } from '../core/starCatalogPipeline';
import { processWorkerRequest } from './workers/cosmosWorker';
import type { CosmosWorkerRequest, CosmosWorkerResponse } from './workers/cosmosWorker';

interface PendingCallback {
  readonly resolve: (res: CosmosWorkerResponse) => void;
}

/**
 * Off-main-thread Web Worker client for starfield chunk packing and
 * cube-sphere quadtree terrain generation, with automatic synchronous fallback
 * when Web Workers are unavailable (e.g., jsdom tests).
 */
export class CosmosWorkerClient {
  private worker: Worker | null = null;
  private nextRequestId = 1;
  private readonly pending = new Map<number, PendingCallback>();

  public constructor(enableWorker = true) {
    if (enableWorker && typeof Worker !== 'undefined') {
      try {
        this.worker = new Worker(new URL('./workers/cosmosWorker.ts', import.meta.url), {
          type: 'module',
        });
        this.worker.onmessage = (ev: MessageEvent<CosmosWorkerResponse>) => {
          const cb = this.pending.get(ev.data.requestId);
          if (cb) {
            this.pending.delete(ev.data.requestId);
            cb.resolve(ev.data);
          }
        };
        this.worker.onerror = () => {
          // Graceful fallback if worker fails to load in a restricted environment
          this.worker?.terminate();
          this.worker = null;
        };
      } catch {
        this.worker = null;
      }
    }
  }

  public get isUsingWorker(): boolean {
    return this.worker !== null;
  }

  private dispatch(req: CosmosWorkerRequest): Promise<CosmosWorkerResponse> {
    if (!this.worker) {
      return Promise.resolve(processWorkerRequest(req));
    }

    return new Promise((resolve) => {
      this.pending.set(req.requestId, { resolve });
      this.worker?.postMessage(req);
    });
  }

  public async requestStarChunk(
    backgroundCount = 50_000,
    daysSinceJ2000 = 0,
  ): Promise<UnpackedStarVertexBuffers> {
    const requestId = this.nextRequestId++;
    const res = await this.dispatch({
      type: 'build_star_chunk',
      requestId,
      backgroundCount,
      daysSinceJ2000,
    });
    if (res.type === 'star_chunk_ready') {
      return res.payload;
    }
    throw new Error('Unexpected worker response for star chunk');
  }

  public async requestTerrainPatches(
    planetId: string,
    nodes: readonly QuadtreeNodeSpec[],
    gridSegments = 16,
  ): Promise<readonly TerrainPatchGeometryData[]> {
    const requestId = this.nextRequestId++;
    const res = await this.dispatch({
      type: 'build_terrain_patches',
      requestId,
      planetId,
      nodes,
      gridSegments,
    });
    if (res.type === 'terrain_patches_ready') {
      return res.patches;
    }
    throw new Error('Unexpected worker response for terrain patches');
  }

  public dispose(): void {
    this.pending.clear();
    if (this.worker) {
      this.worker.terminate();
      this.worker = null;
    }
  }
}
