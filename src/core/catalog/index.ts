import { AU_METERS } from '../constants';
import { equatorialToCartesian } from '../coordinates';
import {
  ZERO_VEC3,
  addMetersToUniversePos,
  universePosFromLy,
  universePosFromMeters,
} from '../math64';
import type { UniversePos } from '../math64';
import { propagateKeplerOrbit } from '../orbits';
import { BLACK_HOLE_CATALOG, WORMHOLE_CATALOG } from './blackHolesAndWormholes';
import { COSMIC_SCALE_CATALOG } from './cosmicWeb';
import { SOLAR_SYSTEM_PLANETS } from './solarSystem';
import { EXOPLANET_CATALOG, SPACE_OBJECT_CATALOG } from './spaceObjects';
import { REAL_STAR_CATALOG } from './stars';
import type {
  BlackHoleRecord,
  DestinationEntry,
  PlanetRecord,
  SpaceObjectRecord,
  StarRecord,
  WormholeRecord,
} from './types';

export * from './types';
export * from './stars';
export * from './solarSystem';
export * from './blackHolesAndWormholes';
export * from './spaceObjects';
export * from './cosmicWeb';

export const ALL_PLANETS: readonly PlanetRecord[] = [...SOLAR_SYSTEM_PLANETS, ...EXOPLANET_CATALOG];
export const ALL_SPACE_OBJECTS: readonly SpaceObjectRecord[] = [
  ...SPACE_OBJECT_CATALOG,
  ...COSMIC_SCALE_CATALOG,
];

let streamedPlanets: PlanetRecord[] = [];
let streamedStars: StarRecord[] = [];

export function registerStreamedCatalogs(
  planets: readonly PlanetRecord[],
  stars: readonly StarRecord[],
): void {
  const existingPlanetIds = new Set(ALL_PLANETS.map((p) => p.id));
  const planetMap = new Map<string, PlanetRecord>();
  for (const p of [...streamedPlanets, ...planets]) {
    if (!existingPlanetIds.has(p.id)) {
      planetMap.set(p.id, p);
    }
  }
  streamedPlanets = [...planetMap.values()];

  const existingStarIds = new Set(REAL_STAR_CATALOG.map((s) => s.id));
  const starMap = new Map<string, StarRecord>();
  for (const s of [...streamedStars, ...stars]) {
    if (!existingStarIds.has(s.id)) {
      starMap.set(s.id, s);
    }
  }
  streamedStars = [...starMap.values()];
}

export function getStreamedPlanets(): readonly PlanetRecord[] {
  return streamedPlanets;
}

export function getStreamedStars(): readonly StarRecord[] {
  return streamedStars;
}

export function clearStreamedCatalogs(): void {
  streamedPlanets = [];
  streamedStars = [];
}

/**
 * Resolve any catalog object's exact 64-bit UniversePos at a given epoch (daysSinceJ2000).
 */
export function resolveObjectUniversePos(id: string, daysSinceJ2000: number): UniversePos | null {
  const star = REAL_STAR_CATALOG.find((s) => s.id === id) ?? streamedStars.find((s) => s.id === id);
  if (star) {
    if (star.distanceLy === 0) return universePosFromMeters(ZERO_VEC3);
    return universePosFromLy(equatorialToCartesian(star.raDeg, star.decDeg, star.distanceLy));
  }

  const planet = ALL_PLANETS.find((p) => p.id === id) ?? streamedPlanets.find((p) => p.id === id);
  if (planet) {
    if (planet.anchorUniversePos) return planet.anchorUniversePos;
    if (!planet.orbit) return universePosFromMeters(ZERO_VEC3);

    const state = propagateKeplerOrbit(planet.orbit, daysSinceJ2000);
    if (planet.parentId === 'sol') {
      return universePosFromMeters(state.positionM);
    }
    const parentPos = resolveObjectUniversePos(planet.parentId, daysSinceJ2000);
    if (!parentPos) return universePosFromMeters(state.positionM);
    return addMetersToUniversePos(parentPos, state.positionM);
  }

  const bh = BLACK_HOLE_CATALOG.find((b) => b.id === id);
  if (bh) return bh.universePos;

  const wh = WORMHOLE_CATALOG.find((w) => w.id === id);
  if (wh) return wh.entrancePos;

  const obj = ALL_SPACE_OBJECTS.find((o) => o.id === id);
  if (obj) {
    if (obj.orbit && obj.parentId) {
      const state = propagateKeplerOrbit(obj.orbit, daysSinceJ2000);
      const parentPos = resolveObjectUniversePos(obj.parentId, daysSinceJ2000);
      if (parentPos) return addMetersToUniversePos(parentPos, state.positionM);
      return universePosFromMeters(state.positionM);
    }
    return obj.universePos;
  }

  return null;
}

/**
 * Build the unified destination catalog shown in the spacecraft navigation computer.
 */
export function buildDestinationDirectory(): readonly DestinationEntry[] {
  const entries: DestinationEntry[] = [];

  for (const planet of [...ALL_PLANETS, ...streamedPlanets]) {
    entries.push({
      id: planet.id,
      name: planet.name,
      category: planet.category,
      subtitle:
        planet.category === 'exoplanet'
          ? `Exoplanet · ${planet.reference.epistemicStatus}`
          : `${planet.category === 'moon' ? 'Moon' : planet.category === 'dwarf_planet' ? 'Dwarf Planet' : 'Planet'} · ${planet.orbit ? `${planet.orbit.semiMajorAxisAu.toFixed(2)} AU` : 'Local'}`,
      recommendedApproachDistanceM: planet.radiusM * 2.8,
      epistemicStatus: planet.reference.epistemicStatus,
      dataSource: planet.reference.dataset,
    });
  }

  for (const bh of BLACK_HOLE_CATALOG) {
    entries.push({
      id: bh.id,
      name: bh.name,
      category: 'blackhole',
      subtitle: `Black Hole · ${bh.distanceFromEarthLy >= 1e9 ? `${(bh.distanceFromEarthLy / 1e9).toFixed(2)} Gly` : `${bh.distanceFromEarthLy.toLocaleString()} ly`}`,
      recommendedApproachDistanceM: 4.5e10, // scaled dynamically in renderer based on r_s
      epistemicStatus: bh.reference.epistemicStatus,
      dataSource: bh.reference.dataset,
    });
  }

  for (const wh of WORMHOLE_CATALOG) {
    entries.push({
      id: wh.id,
      name: wh.name,
      category: 'wormhole',
      subtitle: `Wormhole → ${wh.destinationLabel}`,
      recommendedApproachDistanceM: wh.throatRadiusM * 4.5,
      epistemicStatus: wh.reference.epistemicStatus,
      dataSource: wh.reference.dataset,
    });
  }

  for (const obj of ALL_SPACE_OBJECTS) {
    const label = obj.category.replace('_', ' ').toUpperCase();
    const distLabel =
      obj.distanceFromEarthLy < 0.01
        ? `${(obj.distanceFromEarthLy * 63241.1).toFixed(1)} AU`
        : obj.distanceFromEarthLy >= 1e9
          ? `${(obj.distanceFromEarthLy / 1e9).toFixed(2)} Gly`
          : `${obj.distanceFromEarthLy.toLocaleString()} ly`;
    entries.push({
      id: obj.id,
      name: obj.name,
      category: obj.category,
      subtitle: `${label} · ${distLabel}`,
      recommendedApproachDistanceM:
        obj.category === 'cmb'
          ? obj.radiusM * 0.45
          : obj.category === 'cosmic_web'
            ? obj.radiusM * 0.9
            : Math.max(obj.radiusM * 3.5, 500),
      epistemicStatus: obj.reference.epistemicStatus,
      dataSource: obj.reference.dataset,
    });
  }

  // Add all real catalog stars (Sol, Proxima, Alpha Centauri, Sirius, Vega, Betelgeuse, etc.)
  for (const star of REAL_STAR_CATALOG) {
    entries.push({
      id: star.id,
      name: star.name,
      category: 'star',
      subtitle: `${star.spectralType} Star · ${star.distanceLy === 0 ? '0 ly' : `${star.distanceLy} ly`}`,
      recommendedApproachDistanceM: star.id === 'sol' ? 0.12 * AU_METERS : 4e10,
      epistemicStatus: star.reference.epistemicStatus,
      dataSource: star.reference.dataset,
    });
  }

  for (const star of streamedStars) {
    entries.push({
      id: star.id,
      name: star.name,
      category: 'star',
      subtitle: `${star.spectralType} Gaia DR3 · ${star.distanceLy.toFixed(1)} ly`,
      recommendedApproachDistanceM: 4e10,
      epistemicStatus: star.reference.epistemicStatus,
      dataSource: star.reference.dataset,
    });
  }

  return entries;
}

export type AnyCatalogRecord =
  | { readonly kind: 'planet'; readonly record: PlanetRecord }
  | { readonly kind: 'star'; readonly record: StarRecord }
  | { readonly kind: 'blackhole'; readonly record: BlackHoleRecord }
  | { readonly kind: 'wormhole'; readonly record: WormholeRecord }
  | { readonly kind: 'spaceobject'; readonly record: SpaceObjectRecord };

export function findCatalogRecordById(id: string): AnyCatalogRecord | null {
  const planet = ALL_PLANETS.find((p) => p.id === id) ?? streamedPlanets.find((p) => p.id === id);
  if (planet) return { kind: 'planet', record: planet };

  const bh = BLACK_HOLE_CATALOG.find((b) => b.id === id);
  if (bh) return { kind: 'blackhole', record: bh };

  const wh = WORMHOLE_CATALOG.find((w) => w.id === id);
  if (wh) return { kind: 'wormhole', record: wh };

  const obj = ALL_SPACE_OBJECTS.find((o) => o.id === id);
  if (obj) return { kind: 'spaceobject', record: obj };

  const star = REAL_STAR_CATALOG.find((s) => s.id === id) ?? streamedStars.find((s) => s.id === id);
  if (star) return { kind: 'star', record: star };

  return null;
}
