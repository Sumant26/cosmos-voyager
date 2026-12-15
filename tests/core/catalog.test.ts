import { describe, expect, it } from 'vitest';
import {
  ALL_PLANETS,
  ALL_SPACE_OBJECTS,
  BLACK_HOLE_CATALOG,
  REAL_STAR_CATALOG,
  SUPERCLUSTER_NODES,
  WORMHOLE_CATALOG,
  buildDestinationDirectory,
  clearStreamedCatalogs,
  findCatalogRecordById,
  generateCosmicWebGalaxies,
  generateGalacticBackgroundStars,
  registerStreamedCatalogs,
  resolveObjectUniversePos,
} from '../../src/core/catalog';
import { mapExoplanetRowToRecord, mapGaiaRowToStarRecord } from '../../src/core/liveCatalogs';

describe('astronomical catalogs & destination directory', () => {
  it('generates deterministic Milky Way background stars', () => {
    const a = generateGalacticBackgroundStars(200, 1234);
    const b = generateGalacticBackgroundStars(200, 1234);
    expect(a).toHaveLength(200);
    expect(a).toEqual(b);
  });

  it('resolves UniversePos for every catalog category and returns null for unknown ids', () => {
    expect(resolveObjectUniversePos('sol', 0)?.sectorLy).toEqual({ x: 0, y: 0, z: 0 });
    expect(resolveObjectUniversePos('earth', 0)).not.toBeNull();
    expect(resolveObjectUniversePos('moon', 0)).not.toBeNull();
    expect(resolveObjectUniversePos('phobos', 0)).not.toBeNull();
    expect(resolveObjectUniversePos('deimos', 0)).not.toBeNull();
    expect(resolveObjectUniversePos('io', 0)).not.toBeNull();
    expect(resolveObjectUniversePos('ganymede', 0)).not.toBeNull();
    expect(resolveObjectUniversePos('callisto', 0)).not.toBeNull();
    expect(resolveObjectUniversePos('enceladus', 0)).not.toBeNull();
    expect(resolveObjectUniversePos('mimas', 0)).not.toBeNull();
    expect(resolveObjectUniversePos('tethys', 0)).not.toBeNull();
    expect(resolveObjectUniversePos('dione', 0)).not.toBeNull();
    expect(resolveObjectUniversePos('rhea', 0)).not.toBeNull();
    expect(resolveObjectUniversePos('titan', 0)).not.toBeNull();
    expect(resolveObjectUniversePos('iapetus', 0)).not.toBeNull();
    expect(resolveObjectUniversePos('miranda', 0)).not.toBeNull();
    expect(resolveObjectUniversePos('titania', 0)).not.toBeNull();
    expect(resolveObjectUniversePos('oberon', 0)).not.toBeNull();
    expect(resolveObjectUniversePos('triton', 0)).not.toBeNull();
    expect(resolveObjectUniversePos('ceres', 0)).not.toBeNull();
    expect(resolveObjectUniversePos('pluto', 0)).not.toBeNull();
    expect(resolveObjectUniversePos('charon', 0)).not.toBeNull();
    expect(resolveObjectUniversePos('eris', 0)).not.toBeNull();
    expect(resolveObjectUniversePos('makemake', 0)).not.toBeNull();
    expect(resolveObjectUniversePos('haumea', 0)).not.toBeNull();
    expect(resolveObjectUniversePos('europa', 0)).not.toBeNull();
    expect(resolveObjectUniversePos('iss', 0)).not.toBeNull();
    expect(resolveObjectUniversePos('hubble', 0)).not.toBeNull();
    expect(resolveObjectUniversePos('parker-solar-probe', 0)).not.toBeNull();
    expect(resolveObjectUniversePos('trappist-1e', 0)).not.toBeNull();
    expect(resolveObjectUniversePos('kepler-186f', 0)).not.toBeNull();
    expect(resolveObjectUniversePos('55-cancri-e', 0)).not.toBeNull();
    expect(resolveObjectUniversePos('hd-189733b', 0)).not.toBeNull();
    expect(resolveObjectUniversePos('k2-18b', 0)).not.toBeNull();
    expect(resolveObjectUniversePos('wasp-12b', 0)).not.toBeNull();
    expect(resolveObjectUniversePos('sagittarius-a-star', 0)).not.toBeNull();
    expect(resolveObjectUniversePos('ton-618', 0)).not.toBeNull();
    expect(resolveObjectUniversePos('phoenix-a', 0)).not.toBeNull();
    expect(resolveObjectUniversePos('wormhole-galactic-core', 0)).not.toBeNull();
    expect(resolveObjectUniversePos('crab-pulsar', 0)).not.toBeNull();
    expect(resolveObjectUniversePos('psr-j1748-2446ad', 0)).not.toBeNull();
    expect(resolveObjectUniversePos('pleiades-m45', 0)).not.toBeNull();
    expect(resolveObjectUniversePos('omega-centauri', 0)).not.toBeNull();
    expect(resolveObjectUniversePos('ring-nebula-m57', 0)).not.toBeNull();
    expect(resolveObjectUniversePos('carina-nebula', 0)).not.toBeNull();
    expect(resolveObjectUniversePos('vesta', 0)).not.toBeNull();
    expect(resolveObjectUniversePos('psyche', 0)).not.toBeNull();
    expect(resolveObjectUniversePos('arrokoth', 0)).not.toBeNull();
    expect(resolveObjectUniversePos('comet-halley', 0)).not.toBeNull();
    expect(resolveObjectUniversePos('2i-borisov', 0)).not.toBeNull();
    expect(resolveObjectUniversePos('1i-oumuamua', 0)).not.toBeNull();
    expect(resolveObjectUniversePos('whirlpool-m51', 0)).not.toBeNull();
    expect(resolveObjectUniversePos('hoags-object', 0)).not.toBeNull();
    expect(resolveObjectUniversePos('jades-gs-z14-0', 0)).not.toBeNull();
    expect(resolveObjectUniversePos('milky-way-galaxy', 0)).not.toBeNull();
    expect(resolveObjectUniversePos('bodes-m81', 0)).not.toBeNull();
    expect(resolveObjectUniversePos('antennae-galaxies', 0)).not.toBeNull();
    expect(resolveObjectUniversePos('cartwheel-galaxy', 0)).not.toBeNull();
    expect(resolveObjectUniversePos('tadpole-galaxy', 0)).not.toBeNull();
    expect(resolveObjectUniversePos('southern-pinwheel-m83', 0)).not.toBeNull();
    expect(resolveObjectUniversePos('black-eye-m64', 0)).not.toBeNull();
    expect(resolveObjectUniversePos('sunflower-m63', 0)).not.toBeNull();
    expect(resolveObjectUniversePos('m106-ngc4258', 0)).not.toBeNull();
    expect(resolveObjectUniversePos('sculptor-ngc253', 0)).not.toBeNull();
    expect(resolveObjectUniversePos('ngc-1300', 0)).not.toBeNull();
    expect(resolveObjectUniversePos('m32-ngc221', 0)).not.toBeNull();
    expect(resolveObjectUniversePos('m110-ngc205', 0)).not.toBeNull();
    expect(resolveObjectUniversePos('barnards-ngc6822', 0)).not.toBeNull();
    expect(resolveObjectUniversePos('m87-virgo-a', 0)).not.toBeNull();
    expect(resolveObjectUniversePos('stephans-quintet', 0)).not.toBeNull();
    expect(resolveObjectUniversePos('mayalls-object', 0)).not.toBeNull();
    expect(resolveObjectUniversePos('ic-1101', 0)).not.toBeNull();
    expect(resolveObjectUniversePos('gn-z11', 0)).not.toBeNull();
    expect(resolveObjectUniversePos('sgr-1806-20', 0)).not.toBeNull();
    expect(resolveObjectUniversePos('quasar-3c-273', 0)).not.toBeNull();
    expect(resolveObjectUniversePos('comet-67p', 0)).not.toBeNull();
    expect(resolveObjectUniversePos('cosmic-web-laniakea', 0)).not.toBeNull();
    expect(resolveObjectUniversePos('cmb-planck', 0)).not.toBeNull();
    expect(resolveObjectUniversePos('sirius-a', 0)).not.toBeNull();
    expect(resolveObjectUniversePos('non-existent-id', 0)).toBeNull();
  });

  it('finds records across all catalog types and builds cosmic web & destination directory', () => {
    expect(findCatalogRecordById('mars')?.kind).toBe('planet');
    expect(findCatalogRecordById('titan')?.kind).toBe('planet');
    expect(findCatalogRecordById('m87-star')?.kind).toBe('blackhole');
    expect(findCatalogRecordById('wormhole-andromeda')?.kind).toBe('wormhole');
    expect(findCatalogRecordById('jwst')?.kind).toBe('spaceobject');
    expect(findCatalogRecordById('cmb-planck')?.kind).toBe('spaceobject');
    expect(findCatalogRecordById('vega')?.kind).toBe('star');
    expect(findCatalogRecordById('unknown')).toBeNull();

    expect(SUPERCLUSTER_NODES.length).toBeGreaterThanOrEqual(5);
    expect(generateCosmicWebGalaxies(400)).toHaveLength(400);

    const directory = buildDestinationDirectory();
    expect(directory.length).toBeGreaterThanOrEqual(
      ALL_PLANETS.length +
        BLACK_HOLE_CATALOG.length +
        WORMHOLE_CATALOG.length +
        ALL_SPACE_OBJECTS.length +
        REAL_STAR_CATALOG.length,
    );
    expect(directory.some((d) => d.id === 'polaris')).toBe(true);
    expect(findCatalogRecordById('deimos')?.kind).toBe('planet');
    expect(findCatalogRecordById('oberon')?.kind).toBe('planet');
    expect(findCatalogRecordById('antennae-galaxies')?.kind).toBe('spaceobject');
    expect(findCatalogRecordById('ic-1101')?.kind).toBe('spaceobject');
    expect(findCatalogRecordById('gn-z11')?.kind).toBe('spaceobject');
    expect(REAL_STAR_CATALOG.length).toBeGreaterThan(20);

    // Dynamic streamed catalog registration
    const exo = mapExoplanetRowToRecord({
      pl_name: 'WASP-96 b',
      hostname: 'WASP-96',
      ra: 1.9,
      dec: -47.3,
      sy_dist: 344,
      pl_rade: 13.4,
      pl_bmasse: 152,
      pl_orbper: 3.42,
      pl_eqt: 1285,
    });
    const gaiaStar = mapGaiaRowToStarRecord({
      source_id: '9876543210',
      ra: 25,
      dec: -30,
      parallax: 42,
      phot_g_mean_mag: 3.2,
      teff_gspphot: 6100,
    });
    if (exo && gaiaStar) {
      registerStreamedCatalogs([exo], [gaiaStar]);
      expect(findCatalogRecordById(exo.id)?.kind).toBe('planet');
      expect(findCatalogRecordById(gaiaStar.id)?.kind).toBe('star');
      expect(resolveObjectUniversePos(exo.id, 0)).not.toBeNull();
      expect(resolveObjectUniversePos(gaiaStar.id, 0)).not.toBeNull();
      clearStreamedCatalogs();
      expect(findCatalogRecordById(exo.id)).toBeNull();
    }
  });
});
