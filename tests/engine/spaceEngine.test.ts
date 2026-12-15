import { describe, expect, it, vi } from 'vitest';
import * as THREE from 'three';
import { clearStreamedCatalogs } from '../../src/core/catalog';
import { SOLAR_SYSTEM_PLANETS } from '../../src/core/catalog/solarSystem';
import { mapExoplanetRowToRecord, mapGaiaRowToStarRecord } from '../../src/core/liveCatalogs';
import { createPlanetMeshHandle } from '../../src/engine/planetBuilder';
import { useVoyagerStore } from '../../src/state/useVoyagerStore';

// Mock WebGLRenderer so SpaceEngine can run its full scene setup and tick loop in jsdom
vi.mock('three', async () => {
  const actual = await vi.importActual<typeof THREE>('three');
  const MockWebGLRenderer = vi.fn().mockImplementation(() => {
    const domElement = document.createElement('canvas');
    domElement.toDataURL = vi.fn().mockReturnValue('data:image/png;base64,MOCK');
    return {
      domElement,
      setPixelRatio: vi.fn(),
      setSize: vi.fn(),
      render: vi.fn(),
      dispose: vi.fn(),
      toneMapping: actual.ACESFilmicToneMapping,
      toneMappingExposure: 1,
    };
  });
  return {
    ...actual,
    WebGLRenderer: MockWebGLRenderer,
  };
});

import { SpaceEngine } from '../../src/engine/SpaceEngine';

describe('SpaceEngine & PlanetMeshHandle', () => {
  it('constructs a Three.js planet mesh handle with atmosphere and Saturn rings', () => {
    const saturn = SOLAR_SYSTEM_PLANETS.find((p) => p.id === 'saturn');
    expect(saturn).toBeDefined();
    if (!saturn) return;

    const handle = createPlanetMeshHandle(saturn);
    expect(handle.group.name).toBe('planet-saturn');
    expect(handle.atmosphereMaterial).not.toBeNull();
    // Surface mesh + atmosphere mesh + ring mesh
    expect(handle.group.children.length).toBe(3);
  });

  it('initializes, handles input/store commands, ticks, and disposes cleanly', () => {
    const container = document.createElement('div');
    Object.defineProperty(container, 'clientWidth', { value: 1280 });
    Object.defineProperty(container, 'clientHeight', { value: 720 });
    document.body.appendChild(container);

    const rafCallbacks: FrameRequestCallback[] = [];
    vi.spyOn(window, 'requestAnimationFrame').mockImplementation((cb) => {
      rafCallbacks.push(cb);
      return rafCallbacks.length;
    });
    vi.spyOn(window, 'cancelAnimationFrame').mockImplementation(() => {});

    const engine = new SpaceEngine(container);
    engine.start();
    expect(rafCallbacks.length).toBe(1);

    // Trigger warp command, keyboard input, wheel throttle, and resize
    useVoyagerStore.getState().engageAutopilotTo('sagittarius-a-star');
    window.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyW' }));
    window.dispatchEvent(new KeyboardEvent('keydown', { code: 'Equal' }));
    window.dispatchEvent(new KeyboardEvent('keydown', { code: 'Minus' }));
    window.dispatchEvent(new KeyboardEvent('keyup', { code: 'KeyW' }));
    window.dispatchEvent(new Event('resize'));

    // Execute two animation frames
    const firstCb = rafCallbacks[0];
    if (firstCb) firstCb(performance.now() + 16);
    const secondCb = rafCallbacks[1];
    if (secondCb) secondCb(performance.now() + 120);

    // Trigger emergency extract and reset to Earth
    useVoyagerStore.getState().triggerEmergencyExtract();
    const thirdCb = rafCallbacks[2];
    if (thirdCb) thirdCb(performance.now() + 160);

    useVoyagerStore.getState().triggerResetToEarth();
    const fourthCb = rafCallbacks[3];
    if (fourthCb) fourthCb(performance.now() + 200);

    // Toggle cockpit camera, Rover keybind, Cruise Control (KeyX), Easy/Pro mode, Relativity FX, and Bloom
    window.dispatchEvent(new KeyboardEvent('keydown', { code: 'Digit1' }));
    window.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyG' }));
    window.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyX' }));
    window.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyD' }));
    useVoyagerStore.getState().toggleBloom();
    useVoyagerStore.getState().toggleRelativisticView();
    useVoyagerStore.getState().triggerLiftoff();
    const fifthCb = rafCallbacks[4];
    if (fifthCb) fifthCb(performance.now() + 260);
    window.dispatchEvent(new KeyboardEvent('keyup', { code: 'KeyD' }));
    useVoyagerStore.getState().toggleEasyFlightAssist();

    // Test dynamic mounting of streamed catalogs in SpaceEngine
    const exo = mapExoplanetRowToRecord({
      pl_name: 'StreamTest-1 b',
      hostname: 'StreamTest-1',
      ra: 45,
      dec: 12,
      sy_dist: 12,
      pl_rade: 1.5,
      pl_bmasse: 3.1,
      pl_orbper: 14,
      pl_eqt: 290,
    });
    const gaia = mapGaiaRowToStarRecord({
      source_id: '5555555555',
      ra: 120,
      dec: -15,
      parallax: 50,
      phot_g_mean_mag: 3.1,
      teff_gspphot: 5800,
    });
    if (exo && gaia) {
      useVoyagerStore.getState().applyStreamedCatalogs({
        planets: [exo],
        stars: [gaia],
        exoplanetSource: 'fallback',
        gaiaSource: 'fallback',
      });
    }

    // Test Orbit Lock (KeyV), Orbit Trails (KeyO), Photo Mode (KeyP), CMB visibility, Explore Modes & Capture
    window.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyO' }));
    window.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyV' }));
    window.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyP' }));
    useVoyagerStore.getState().engageAutopilotTo('andromeda-m31', 'interior');
    const diveCb = rafCallbacks[5];
    if (diveCb) diveCb(performance.now() + 310);
    useVoyagerStore.getState().engageAutopilotTo('mars', 'surface');
    useVoyagerStore.getState().setSelectedTargetId('cmb-planck');
    useVoyagerStore.getState().toggleRealismMode();
    useVoyagerStore.getState().triggerCapturePhoto();
    const sixthCb = rafCallbacks[6] ?? rafCallbacks[5];
    if (sixthCb) sixthCb(performance.now() + 340);
    useVoyagerStore.getState().setSelectedTargetId('earth');
    expect(engine.captureScreenshotDataUrl()).toBeTypeOf('string');
    clearStreamedCatalogs();

    expect(engine.getShipPosition()).toBeDefined();
    expect(engine.scaleSpacecraftForTest(2)).toBe(2);
    expect(THREE.WebGLRenderer).toHaveBeenCalled();

    engine.dispose();
    container.remove();
    vi.restoreAllMocks();
  });
});
