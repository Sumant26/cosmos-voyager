export interface DiscoveryEntry {
  readonly id: string;
  readonly label: string;
  readonly kind: 'destination' | 'landmark' | 'relativity' | 'wormhole';
  readonly discoveredAtIso: string;
}

export interface DiscoveryCheckInput {
  readonly existingIds: readonly string[];
  readonly nearestObjectId: string | null;
  readonly nearestObjectName: string;
  readonly nearestDistanceM: number;
  readonly surfaceAltitudeM: number | null;
  readonly nearestLandmarkName: string | null;
  readonly blackHolePhase: string;
  readonly activeWormholeId: string | null;
  readonly nowIso?: string;
}

/**
 * Check if the spacecraft has reached a new milestone (close body approach,
 * landmark flyover, photon-sphere entry, or wormhole traversal) without duplicating entries.
 */
export function evaluateDiscoveries(input: DiscoveryCheckInput): readonly DiscoveryEntry[] {
  const existing = new Set(input.existingIds);
  const added: DiscoveryEntry[] = [];
  const timestamp = input.nowIso ?? new Date().toISOString().slice(0, 19) + 'Z';

  // Close proximity to a catalog destination
  if (
    input.nearestObjectId &&
    (input.nearestDistanceM < 1.2e8 ||
      (input.surfaceAltitudeM !== null && input.surfaceAltitudeM < 4e7)) &&
    !existing.has(input.nearestObjectId)
  ) {
    existing.add(input.nearestObjectId);
    added.push({
      id: input.nearestObjectId,
      label: `Visited ${input.nearestObjectName}`,
      kind: 'destination',
      discoveredAtIso: timestamp,
    });
  }

  // Low-altitude planetary landmark flyover
  if (
    input.nearestLandmarkName &&
    input.surfaceAltitudeM !== null &&
    input.surfaceAltitudeM < 3.5e6
  ) {
    const lmId = `landmark:${input.nearestLandmarkName}`;
    if (!existing.has(lmId)) {
      existing.add(lmId);
      added.push({
        id: lmId,
        label: `Surveyed ${input.nearestLandmarkName}`,
        kind: 'landmark',
        discoveredAtIso: timestamp,
      });
    }
  }

  // Relativistic milestone
  if (input.blackHolePhase !== 'outside' && !existing.has(`rel:${input.blackHolePhase}`)) {
    const id = `rel:${input.blackHolePhase}`;
    existing.add(id);
    added.push({
      id,
      label:
        input.blackHolePhase === 'inside_horizon'
          ? 'Crossed Event Horizon'
          : input.blackHolePhase === 'crossing_horizon'
            ? 'Entered Horizon Boundary'
            : 'Reached Photon Sphere',
      kind: 'relativity',
      discoveredAtIso: timestamp,
    });
  }

  // Wormhole traversal milestone
  if (input.activeWormholeId && !existing.has(`wh:${input.activeWormholeId}`)) {
    const id = `wh:${input.activeWormholeId}`;
    existing.add(id);
    added.push({
      id,
      label: `Traversed ${input.activeWormholeId}`,
      kind: 'wormhole',
      discoveredAtIso: timestamp,
    });
  }

  return added;
}
