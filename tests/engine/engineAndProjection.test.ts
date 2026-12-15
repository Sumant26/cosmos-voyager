import * as THREE from 'three';
import { describe, expect, it, vi } from 'vitest';
import { ALL_SPACE_OBJECTS } from '../../src/core/catalog';
import { SOLAR_SYSTEM_PLANETS } from '../../src/core/catalog/solarSystem';
import { buildTerrainPatchGeometryData, selectQuadtreeNodes } from '../../src/core/quadtreeTerrain';
import { SpaceAudioSynthesizer } from '../../src/engine/audio';
import {
  buildPlanetGeometryData,
  computePlanetVertexColor,
  createTerrainPatchMesh,
} from '../../src/engine/planetBuilder';
import {
  RENDER_SHELL_CEILING_M,
  RENDER_SHELL_THRESHOLD_M,
  ndcToScreenPct,
  projectRelativeToRenderSpace,
} from '../../src/engine/projection';
import {
  BLACK_HOLE_FRAGMENT_SHADER,
  BLACK_HOLE_VERTEX_SHADER,
} from '../../src/engine/shaders/blackHoleShader';
import {
  ATMOSPHERE_FRAGMENT_SHADER,
  PLANET_SURFACE_FRAGMENT_SHADER,
} from '../../src/engine/shaders/planetShaders';
import {
  WORMHOLE_FRAGMENT_SHADER,
  WORMHOLE_VERTEX_SHADER,
} from '../../src/engine/shaders/wormholeShader';
import {
  applyWorkerStarBuffersToPoints,
  createAsteroidGroup,
  createClusterGroup,
  createCmbSphereGroup,
  createCockpitInteriorGroup,
  createCometGroup,
  createCosmicWebGroup,
  createCygnusMassTransferGroup,
  createGalaxyGroup,
  createMagnetarQuasarGroup,
  createNebulaGroup,
  createOrbitLine,
  createPlayerShipGroup,
  createPulsarGroup,
  createRealStarfieldPoints,
  createSolarCoronaGroup,
  createSpacecraftTargetGroup,
} from '../../src/engine/spaceObjectsBuilder';

describe('engine projection, builders, shaders & procedural audio', () => {
  it('passes nearby coordinates through verbatim and compresses distant objects safely', () => {
    const near = projectRelativeToRenderSpace({ x: 1e7, y: -2e6, z: 5e5 });
    expect(near.scaleFactor).toBe(1);
    expect(near.position).toEqual({ x: 1e7, y: -2e6, z: 5e5 });

    const far = projectRelativeToRenderSpace({ x: 1e18, y: 0, z: 0 });
    expect(far.position.x).toBeGreaterThan(RENDER_SHELL_THRESHOLD_M);
    expect(far.position.x).toBeLessThan(RENDER_SHELL_CEILING_M);
    expect(far.scaleFactor).toBeLessThan(1e-6);

    const zero = projectRelativeToRenderSpace({ x: 0, y: 0, z: 0 });
    expect(zero.realDistanceM).toBe(0);

    expect(ndcToScreenPct(0, 0, 0.5)).toEqual({ xPct: 50, yPct: 50, visible: true });
    expect(ndcToScreenPct(1.5, 0, 0.5).visible).toBe(false);
    expect(ndcToScreenPct(0, 0, 1.2).visible).toBe(false);
  });

  it('builds displaced planet vertex buffers and biome colors', () => {
    const earth = SOLAR_SYSTEM_PLANETS.find((p) => p.id === 'earth');
    expect(earth).toBeDefined();
    if (!earth) return;

    const oceanCol = computePlanetVertexColor(earth, -500, 0.1);
    expect(oceanCol[2]).toBeGreaterThan(oceanCol[0]);

    const polarCol = computePlanetVertexColor(earth, 100, 0.95);
    expect(polarCol[0]).toBeGreaterThan(0.8);

    const unitSphere = new Float32Array([1, 0, 0, 0, 1, 0, 0, 0, 1]);
    const geomData = buildPlanetGeometryData(earth, unitSphere, 2.0);
    expect(geomData.vertexCount).toBe(3);
    expect(geomData.positions.length).toBe(9);
    expect(geomData.colors.length).toBe(9);
  });

  it('constructs starfield, pulsars, nebulae, galaxies, asteroids, and spacecraft meshes', () => {
    const stars = createRealStarfieldPoints(4e11, 150);
    expect(stars.geometry.getAttribute('position').count).toBeGreaterThan(150);

    applyWorkerStarBuffersToPoints(stars, {
      positions: new Float32Array([1, 2, 3, 4, 5, 6]),
      colors: new Float32Array([1, 1, 1, 0.5, 0.8, 1]),
      sizes: new Float32Array([2, 3]),
    });
    expect(stars.geometry.getAttribute('position').count).toBe(2);

    const pulsarRec = ALL_SPACE_OBJECTS.find((o) => o.id === 'crab-pulsar');
    const magnetarRec = ALL_SPACE_OBJECTS.find((o) => o.id === 'sgr-1806-20');
    const quasarRec = ALL_SPACE_OBJECTS.find((o) => o.id === 'quasar-3c-273');
    const nebulaRec = ALL_SPACE_OBJECTS.find((o) => o.id === 'eagle-nebula');
    const planetaryNebRec = ALL_SPACE_OBJECTS.find((o) => o.id === 'ring-nebula-m57');
    const clusterRec = ALL_SPACE_OBJECTS.find((o) => o.id === 'pleiades-m45');
    const galaxyRec = ALL_SPACE_OBJECTS.find((o) => o.id === 'andromeda-m31');
    const ringGalRec = ALL_SPACE_OBJECTS.find((o) => o.id === 'hoags-object');
    const ellipGalRec = ALL_SPACE_OBJECTS.find((o) => o.id === 'centaurus-a');
    const irregGalRec = ALL_SPACE_OBJECTS.find((o) => o.id === 'lmc');
    const barredGalRec = ALL_SPACE_OBJECTS.find((o) => o.id === 'milky-way-galaxy');
    const collidingGalRec = ALL_SPACE_OBJECTS.find((o) => o.id === 'antennae-galaxies');
    const tadpoleGalRec = ALL_SPACE_OBJECTS.find((o) => o.id === 'tadpole-galaxy');
    const asteroidRec = ALL_SPACE_OBJECTS.find((o) => o.id === 'ryugu');
    const contactAstRec = ALL_SPACE_OBJECTS.find((o) => o.id === 'arrokoth');
    const cigarAstRec = ALL_SPACE_OBJECTS.find((o) => o.id === '1i-oumuamua');
    const cometRec = ALL_SPACE_OBJECTS.find((o) => o.id === 'comet-67p');
    const jwstRec = ALL_SPACE_OBJECTS.find((o) => o.id === 'jwst');
    const issRec = ALL_SPACE_OBJECTS.find((o) => o.id === 'iss');
    const hubbleRec = ALL_SPACE_OBJECTS.find((o) => o.id === 'hubble');
    const parkerRec = ALL_SPACE_OBJECTS.find((o) => o.id === 'parker-solar-probe');
    const nhRec = ALL_SPACE_OBJECTS.find((o) => o.id === 'new-horizons');
    const voyagerRec = ALL_SPACE_OBJECTS.find((o) => o.id === 'voyager-1');
    const webRec = ALL_SPACE_OBJECTS.find((o) => o.id === 'cosmic-web-laniakea');
    const cmbRec = ALL_SPACE_OBJECTS.find((o) => o.id === 'cmb-planck');

    if (pulsarRec) expect(createPulsarGroup(pulsarRec).group.children.length).toBeGreaterThan(1);
    if (magnetarRec)
      expect(createMagnetarQuasarGroup(magnetarRec).group.children.length).toBeGreaterThan(1);
    if (quasarRec)
      expect(createMagnetarQuasarGroup(quasarRec).group.children.length).toBeGreaterThan(1);
    if (nebulaRec) expect(createNebulaGroup(nebulaRec, 100).children.length).toBe(1);
    if (planetaryNebRec) expect(createNebulaGroup(planetaryNebRec, 100).children.length).toBe(1);
    if (clusterRec) expect(createClusterGroup(clusterRec, 100).children.length).toBe(1);
    if (galaxyRec) expect(createGalaxyGroup(galaxyRec, 100).children.length).toBe(1);
    if (ringGalRec) expect(createGalaxyGroup(ringGalRec, 100).children.length).toBe(1);
    if (ellipGalRec) expect(createGalaxyGroup(ellipGalRec, 100).children.length).toBe(1);
    if (irregGalRec) expect(createGalaxyGroup(irregGalRec, 100).children.length).toBe(1);
    if (barredGalRec) expect(createGalaxyGroup(barredGalRec, 100).children.length).toBe(1);
    if (collidingGalRec) expect(createGalaxyGroup(collidingGalRec, 100).children.length).toBe(1);
    if (tadpoleGalRec) expect(createGalaxyGroup(tadpoleGalRec, 100).children.length).toBe(1);
    if (asteroidRec) expect(createAsteroidGroup(asteroidRec).children.length).toBe(1);
    if (contactAstRec) expect(createAsteroidGroup(contactAstRec).children.length).toBe(2);
    if (cigarAstRec) expect(createAsteroidGroup(cigarAstRec).children.length).toBe(1);
    if (cometRec) expect(createCometGroup(cometRec).children.length).toBeGreaterThan(2);
    if (jwstRec) expect(createSpacecraftTargetGroup(jwstRec).children.length).toBeGreaterThan(10);
    if (issRec) expect(createSpacecraftTargetGroup(issRec).children.length).toBeGreaterThan(8);
    if (hubbleRec)
      expect(createSpacecraftTargetGroup(hubbleRec).children.length).toBeGreaterThan(5);
    if (parkerRec)
      expect(createSpacecraftTargetGroup(parkerRec).children.length).toBeGreaterThan(4);
    if (nhRec) expect(createSpacecraftTargetGroup(nhRec).children.length).toBeGreaterThan(2);
    if (voyagerRec)
      expect(createSpacecraftTargetGroup(voyagerRec).children.length).toBeGreaterThan(2);
    if (webRec) expect(createCosmicWebGroup(webRec).children.length).toBe(1);
    if (cmbRec) expect(createCmbSphereGroup(cmbRec).children.length).toBe(1);

    const corona = createSolarCoronaGroup();
    expect(corona.group.children.length).toBe(2);
    const mars = SOLAR_SYSTEM_PLANETS.find((p) => p.id === 'mars');
    if (mars?.orbit) {
      const orbitLine = createOrbitLine(mars.orbit);
      expect(orbitLine.geometry.getAttribute('position').count).toBeGreaterThan(50);
    }

    expect(createCygnusMassTransferGroup().children.length).toBe(2);
    expect(createCockpitInteriorGroup().children.length).toBeGreaterThanOrEqual(16);

    const node = selectQuadtreeNodes({ x: 1, y: 0, z: 0 }, 0.1, 2)[0];
    if (mars && node) {
      const patch = buildTerrainPatchGeometryData(mars, node, 6);
      const patchMesh = createTerrainPatchMesh(patch, new THREE.ShaderMaterial());
      expect(patchMesh.name).toContain('terrain-patch-');
    }

    const playerShip = createPlayerShipGroup();
    expect(playerShip.group.children.length).toBeGreaterThanOrEqual(45);
    expect(playerShip.thrusterGlow.visible).toBe(false);
    expect(playerShip.thrusterGlow.children.length).toBeGreaterThanOrEqual(3);
  });

  it('exposes valid GLSL shader sources with required relativistic & cubemap uniforms', () => {
    expect(BLACK_HOLE_VERTEX_SHADER).toContain('vWorldPos');
    expect(BLACK_HOLE_FRAGMENT_SHADER).toContain('uSchwarzschildR');
    expect(BLACK_HOLE_FRAGMENT_SHADER).toContain('uInsideHorizon');
    expect(BLACK_HOLE_FRAGMENT_SHADER).toContain('uStarCubeMap');
    expect(WORMHOLE_VERTEX_SHADER).toContain('vWorldPos');
    expect(WORMHOLE_FRAGMENT_SHADER).toContain('uThroatRadius');
    expect(WORMHOLE_FRAGMENT_SHADER).toContain('uTransitProgress');
    expect(WORMHOLE_FRAGMENT_SHADER).toContain('uStarCubeMap');
    expect(PLANET_SURFACE_FRAGMENT_SHADER).toContain('uIsGasGiant');
    expect(PLANET_SURFACE_FRAGMENT_SHADER).toContain('uHasCityLights');
    expect(PLANET_SURFACE_FRAGMENT_SHADER).toContain('uHasClouds');
    expect(PLANET_SURFACE_FRAGMENT_SHADER).toContain('uHasRings');
    expect(ATMOSPHERE_FRAGMENT_SHADER).toContain('uScatterColor');
  });

  it('controls procedural Web Audio synthesizer lifecycle and mute state', () => {
    const fakeParam = { value: 0, setTargetAtTime: vi.fn() };
    const fakeGain = { gain: fakeParam, connect: vi.fn() };
    const fakeOsc = { type: 'sine', frequency: fakeParam, connect: vi.fn(), start: vi.fn() };
    const closeSpy = vi.fn().mockResolvedValue(undefined);

    vi.stubGlobal(
      'AudioContext',
      vi.fn().mockImplementation(() => ({
        currentTime: 0,
        state: 'running',
        destination: {},
        resume: vi.fn().mockResolvedValue(undefined),
        close: closeSpy,
        createGain: () => ({ ...fakeGain, gain: { ...fakeParam } }),
        createOscillator: () => ({ ...fakeOsc, frequency: { ...fakeParam } }),
      })),
    );

    const audio = new SpaceAudioSynthesizer();
    audio.init();
    audio.setMuted(true);
    expect(audio.isMuted()).toBe(true);
    audio.update({
      speedMs: 50000,
      boost: true,
      timeDilationFactor: 0.4,
      wormholeProgress: 0.5,
      biome: 'atmosphere',
    });
    audio.update({
      speedMs: 500,
      boost: false,
      timeDilationFactor: 1,
      wormholeProgress: 0,
      biome: 'pulsar',
      pulsarHz: 30.2,
    });
    audio.update({
      speedMs: 500,
      boost: false,
      timeDilationFactor: 0.7,
      wormholeProgress: 0,
      biome: 'black_hole',
    });
    audio.dispose();
    expect(closeSpy).toHaveBeenCalledTimes(1);

    vi.unstubAllGlobals();
  });
});
