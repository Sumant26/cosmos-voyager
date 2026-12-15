import {
  ALL_PLANETS,
  ALL_SPACE_OBJECTS,
  BLACK_HOLE_CATALOG,
  REAL_STAR_CATALOG,
  WORMHOLE_CATALOG,
  buildDestinationDirectory,
  resolveObjectUniversePos,
} from '../src/core/catalog';
import { schwarzschildRadius } from '../src/core/relativity';

/**
 * Validate scientific integrity, physical bounds, and epistemic labels across all catalogs.
 */
function assert(condition: boolean, message: string): void {
  if (!condition) {
    throw new Error(`Catalog validation failed: ${message}`);
  }
}

function main(): void {
  assert(REAL_STAR_CATALOG.length >= 15, 'Expected at least 15 real Gaia/Hipparcos stars');
  for (const star of REAL_STAR_CATALOG) {
    assert(star.raDeg >= 0 && star.raDeg <= 360, `Invalid RA on star ${star.id}`);
    assert(star.decDeg >= -90 && star.decDeg <= 90, `Invalid Dec on star ${star.id}`);
    assert(star.temperatureK > 1000, `Invalid temperature on star ${star.id}`);
    assert(star.reference.dataset.length > 0, `Missing dataset citation on ${star.id}`);
  }

  for (const planet of ALL_PLANETS) {
    assert(planet.radiusM > 0 && planet.massKg > 0, `Invalid mass/radius on ${planet.id}`);
    assert(
      planet.minElevationM <= planet.maxElevationM,
      `Invalid elevation bounds on ${planet.id}`,
    );
    const pos = resolveObjectUniversePos(planet.id, 0);
    assert(pos !== null, `Could not resolve J2000 position for ${planet.id}`);
    assert(planet.reference.dataset.length > 0, `Missing dataset citation on ${planet.id}`);
  }

  for (const bh of BLACK_HOLE_CATALOG) {
    const rs = schwarzschildRadius(bh.massKg);
    assert(rs > 1000, `Expected macroscopic Schwarzschild radius on ${bh.id}`);
    assert(bh.spinDimensionless >= 0 && bh.spinDimensionless < 1, `Invalid Kerr spin on ${bh.id}`);
  }

  for (const wh of WORMHOLE_CATALOG) {
    assert(wh.throatRadiusM > 0, `Invalid wormhole throat on ${wh.id}`);
    assert(
      wh.reference.epistemicStatus === 'theoretical',
      `Wormhole ${wh.id} must be labeled theoretical`,
    );
  }

  for (const obj of ALL_SPACE_OBJECTS) {
    assert(obj.radiusM > 0, `Invalid radius on ${obj.id}`);
    assert(obj.reference.dataset.length > 0, `Missing dataset citation on ${obj.id}`);
  }

  const dests = buildDestinationDirectory();
  assert(dests.length >= 25, `Expected >=25 destinations, found ${dests.length}`);

  console.log(
    `Validated ${REAL_STAR_CATALOG.length} stars, ${ALL_PLANETS.length} planets/moons/exoplanets, ` +
      `${BLACK_HOLE_CATALOG.length} black holes, ${WORMHOLE_CATALOG.length} wormholes, ` +
      `and ${ALL_SPACE_OBJECTS.length} deep-space & cosmic-scale objects (${dests.length} destinations).`,
  );
}

main();
