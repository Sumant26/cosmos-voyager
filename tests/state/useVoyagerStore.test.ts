import { beforeEach, describe, expect, it, vi } from 'vitest';
import { clearStreamedCatalogs, findCatalogRecordById } from '../../src/core/catalog';
import { INITIAL_TELEMETRY, useVoyagerStore } from '../../src/state/useVoyagerStore';

describe('useVoyagerStore state transitions', () => {
  beforeEach(() => {
    useVoyagerStore.setState({
      selectedTargetId: 'earth',
      cameraMode: 'chase',
      hudVisible: true,
      scienceDrawerOpen: true,
      navDrawerOpen: true,
      shaderQuality: 'medium',
      audioMuted: false,
      timeScaleDaysPerSec: 0,
      telemetry: INITIAL_TELEMETRY,
      liveIss: null,
      pendingWarpTargetId: null,
      pendingEmergencyExtract: false,
      pendingResetToEarth: false,
    });
  });

  it('queues autopilot warp, emergency extraction, and Earth reset commands', () => {
    const s = useVoyagerStore.getState();
    s.engageAutopilotTo('sagittarius-a-star');
    expect(useVoyagerStore.getState().selectedTargetId).toBe('sagittarius-a-star');
    expect(useVoyagerStore.getState().pendingWarpTargetId).toBe('sagittarius-a-star');

    s.clearPendingWarp();
    expect(useVoyagerStore.getState().pendingWarpTargetId).toBeNull();

    s.triggerEmergencyExtract();
    expect(useVoyagerStore.getState().pendingEmergencyExtract).toBe(true);
    s.clearEmergencyExtract();
    expect(useVoyagerStore.getState().pendingEmergencyExtract).toBe(false);

    s.triggerResetToEarth();
    expect(useVoyagerStore.getState().pendingResetToEarth).toBe(true);
    expect(useVoyagerStore.getState().selectedTargetId).toBe('earth');
    s.clearResetToEarth();
    expect(useVoyagerStore.getState().pendingResetToEarth).toBe(false);
  });

  it('toggles camera mode, Cinema HUD hiding, quality, audio mute, and telemetry', () => {
    const s = useVoyagerStore.getState();
    s.setCameraMode('cinema');
    expect(useVoyagerStore.getState().hudVisible).toBe(false);

    s.toggleHud();
    expect(useVoyagerStore.getState().hudVisible).toBe(true);

    s.setShaderQuality('high');
    expect(useVoyagerStore.getState().shaderQuality).toBe('high');

    s.toggleAudioMuted();
    expect(useVoyagerStore.getState().audioMuted).toBe(true);

    s.setTimeScaleDaysPerSec(30);
    expect(useVoyagerStore.getState().timeScaleDaysPerSec).toBe(30);

    s.updateTelemetry({ ...INITIAL_TELEMETRY, speedMs: 12_345, fps: 59 });
    expect(useVoyagerStore.getState().telemetry.speedMs).toBe(12_345);
    expect(useVoyagerStore.getState().telemetry.fps).toBe(59);
  });

  it('manages rover/liftoff commands, bloom/relativity toggles, space weather & guided tours', async () => {
    const s = useVoyagerStore.getState();

    s.toggleRoverMode();
    expect(useVoyagerStore.getState().pendingToggleRover).toBe(true);
    s.clearToggleRover();
    expect(useVoyagerStore.getState().pendingToggleRover).toBe(false);

    s.triggerLiftoff();
    expect(useVoyagerStore.getState().pendingLiftoff).toBe(true);
    s.clearLiftoff();
    expect(useVoyagerStore.getState().pendingLiftoff).toBe(false);

    s.toggleBloom();
    expect(useVoyagerStore.getState().bloomEnabled).toBe(false);
    s.toggleRelativisticView();
    expect(useVoyagerStore.getState().relativisticViewEnabled).toBe(false);
    s.toggleCruiseControl();
    expect(useVoyagerStore.getState().cruiseControl).toBe(true);
    s.toggleEasyFlightAssist();
    expect(useVoyagerStore.getState().easyFlightAssist).toBe(false);
    s.toggleOrbitTrails();
    expect(useVoyagerStore.getState().showOrbitTrails).toBe(false);
    s.toggleOrreryMap();
    expect(useVoyagerStore.getState().showOrreryMap).toBe(true);
    s.toggleOrbitLock();
    expect(useVoyagerStore.getState().orbitLockActive).toBe(true);
    s.toggleRealismMode();
    expect(useVoyagerStore.getState().realismMode).toBe(true);
    s.togglePhotoMode();
    expect(useVoyagerStore.getState().photoModeOpen).toBe(true);
    s.setPhotoSettings({ exposure: 1.5, bloomStrength: 0.8, fov: 72 });
    expect(useVoyagerStore.getState().photoFov).toBe(72);
    s.triggerCapturePhoto();
    expect(useVoyagerStore.getState().pendingCapturePhoto).toBe(true);
    s.setLatestPhotoDataUrl('data:image/png;base64,AAA');
    expect(useVoyagerStore.getState().latestPhotoDataUrl).toBe('data:image/png;base64,AAA');
    s.toggleTouchControls();
    expect(useVoyagerStore.getState().touchControlsVisible).toBe(true);
    s.setVirtualInput({ forward: 1, boost: true });
    expect(useVoyagerStore.getState().virtualInput.forward).toBe(1);
    s.addDiscoveries([
      {
        id: 'titan',
        label: 'Visited Titan',
        kind: 'destination',
        discoveredAtIso: '2026-12-07T14:00:00Z',
      },
    ]);
    expect(useVoyagerStore.getState().discoveries).toHaveLength(1);
    s.applyUrlParams({ targetId: 'pluto', cameraMode: 'cockpit' });
    expect(useVoyagerStore.getState().pendingWarpTargetId).toBe('pluto');
    expect(useVoyagerStore.getState().cameraMode).toBe('cockpit');

    s.setSpaceWeather({
      solarWindSpeedKmS: 480,
      protonDensityCm3: 6.1,
      kpIndex: 3.1,
      geomagneticStatus: 'Unsettled',
      timestampUtc: '2026-12-07T14:00:00Z',
      source: 'live',
    });
    expect(useVoyagerStore.getState().spaceWeather?.solarWindSpeedKmS).toBe(480);

    s.startTour('tour-relativity');
    expect(useVoyagerStore.getState().activeTourId).toBe('tour-relativity');
    expect(useVoyagerStore.getState().tourStopIndex).toBe(0);
    s.nextTourStop();
    expect(useVoyagerStore.getState().tourStopIndex).toBe(1);
    s.prevTourStop();
    expect(useVoyagerStore.getState().tourStopIndex).toBe(0);
    s.stopTour();
    expect(useVoyagerStore.getState().activeTourId).toBeNull();

    // Live catalog streaming (offline fallback in test sandbox)
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockRejectedValue(new Error('offline sandbox'));
    await s.streamLiveCatalogs();
    fetchSpy.mockRestore();
    const afterStream = useVoyagerStore.getState();
    expect(afterStream.streamingCatalogs).toBe(false);
    expect(afterStream.streamedPlanets.length).toBeGreaterThanOrEqual(5);
    expect(afterStream.streamedStars.length).toBeGreaterThanOrEqual(4);
    expect(afterStream.catalogStreamStatus).toContain('+5 exoplanets');
    expect(findCatalogRecordById(afterStream.streamedPlanets[0]?.id ?? '')).not.toBeNull();
    clearStreamedCatalogs();
  });
});
