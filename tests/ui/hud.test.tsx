import { act, fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { clearStreamedCatalogs } from '../../src/core/catalog';
import { INITIAL_TELEMETRY, useVoyagerStore } from '../../src/state/useVoyagerStore';
import { FlightHud } from '../../src/ui/FlightHud';
import { NavigationDrawer } from '../../src/ui/NavigationDrawer';
import { ScienceInspector } from '../../src/ui/ScienceInspector';

// Mock SpaceEngine so App integration tests run cleanly in headless jsdom without WebGL2 GPU
vi.mock('../../src/engine/SpaceEngine', () => ({
  SpaceEngine: vi.fn().mockImplementation(() => ({
    start: vi.fn(),
    dispose: vi.fn(),
  })),
}));

import { App } from '../../src/App';

describe('Spacecraft HUD & UI components', () => {
  beforeEach(() => {
    clearStreamedCatalogs();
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
      liveIss: {
        latitudeDeg: 10.2,
        longitudeDeg: 45.6,
        altitudeKm: 419,
        velocityKmH: 27600,
        timestampUnix: 1700000000,
        source: 'live',
      },
      spaceWeather: {
        solarWindSpeedKmS: 440,
        protonDensityCm3: 5.5,
        kpIndex: 2.1,
        geomagneticStatus: 'Quiet',
        timestampUtc: '2026-12-07T14:00:00Z',
        source: 'live',
      },
      activeTourId: null,
      tourStopIndex: 0,
      relativisticViewEnabled: true,
      bloomEnabled: true,
      cruiseControl: false,
      easyFlightAssist: true,
      showOrbitTrails: true,
      showOrreryMap: false,
      orbitLockActive: false,
      realismMode: false,
      photoModeOpen: false,
      touchControlsVisible: false,
      streamedPlanets: [],
      streamedStars: [],
      streamingCatalogs: false,
      catalogStreamStatus: null,
      discoveries: [
        {
          id: 'earth',
          label: 'Visited Earth',
          kind: 'destination',
          discoveredAtIso: '2026-12-07T14:00:00Z',
        },
      ],
      pendingWarpTargetId: null,
      pendingEmergencyExtract: false,
      pendingResetToEarth: false,
      pendingToggleRover: false,
      pendingLiftoff: false,
    });
  });

  it('filters destinations, starts guided tours, and engages autopilot warp in NavigationDrawer', () => {
    render(<NavigationDrawer />);

    const search = screen.getByLabelText('Search destinations');
    fireEvent.change(search, { target: { value: 'Sagittarius' } });

    const sgrBtn = screen.getByText('Sagittarius A* (Sgr A*)');
    fireEvent.click(sgrBtn);

    expect(useVoyagerStore.getState().pendingWarpTargetId).toBe('sagittarius-a-star');

    fireEvent.change(search, { target: { value: 'zzzzz' } });
    expect(screen.getByText('No matching celestial targets.')).toBeInTheDocument();

    fireEvent.click(screen.getByText('Guided Tours'));
    fireEvent.click(screen.getByText('Relativity & Wormhole Transit'));
    expect(useVoyagerStore.getState().activeTourId).toBe('tour-relativity');

    fireEvent.click(screen.getByText('Field Log'));
    expect(screen.getByText('Visited Earth')).toBeInTheDocument();
  });

  it('streams live NASA/Gaia catalogs from NavigationDrawer button', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockRejectedValue(new Error('offline test'));
    render(<NavigationDrawer />);

    await act(async () => {
      fireEvent.click(screen.getByText('Stream NASA / Gaia'));
      await Promise.resolve();
    });

    fetchSpy.mockRestore();
    expect(screen.getByTestId('catalog-stream-status')).toHaveTextContent('+5 exoplanets');
  });

  it('renders observed, simulated, and theoretical science cards + Space Weather in ScienceInspector', () => {
    const { rerender } = render(<ScienceInspector />);
    expect(screen.getByText('Earth')).toBeInTheDocument();
    expect(screen.getByText('Semi-Major Axis')).toBeInTheDocument();
    expect(screen.getByText(/ISS Orbit \(Live Telemetry\)/i)).toBeInTheDocument();
    expect(screen.getByText(/Space Weather \(NOAA SWPC/i)).toBeInTheDocument();
    fireEvent.click(screen.getByText('Land & Explore'));
    expect(useVoyagerStore.getState().pendingWarpMode).toBe('surface');
    fireEvent.click(screen.getByLabelText('Share destination link'));
    expect(screen.getByText('Copied')).toBeInTheDocument();

    act(() => {
      useVoyagerStore.getState().setSelectedTargetId('andromeda-m31');
    });
    rerender(<ScienceInspector />);
    expect(screen.getByText('Andromeda Galaxy (M31)')).toBeInTheDocument();
    fireEvent.click(screen.getByText('Dive Inside'));
    expect(useVoyagerStore.getState().pendingWarpMode).toBe('interior');

    act(() => {
      useVoyagerStore.getState().setSelectedTargetId('sagittarius-a-star');
    });
    rerender(<ScienceInspector />);
    expect(screen.getByText('Sagittarius A* (Sgr A*)')).toBeInTheDocument();
    expect(screen.getByText('Schwarzschild r_s')).toBeInTheDocument();

    act(() => {
      useVoyagerStore.getState().setSelectedTargetId('wormhole-galactic-core');
    });
    rerender(<ScienceInspector />);
    expect(screen.getByText('theoretical')).toBeInTheDocument();
    expect(screen.getByText('Morris–Thorne')).toBeInTheDocument();

    act(() => {
      useVoyagerStore.getState().setSelectedTargetId('crab-pulsar');
    });
    rerender(<ScienceInspector />);
    expect(screen.getByText('Crab Pulsar (PSR B0531+21)')).toBeInTheDocument();
  });

  it('displays event horizon, wormhole, surface rover, target lock & tour banners in FlightHud', () => {
    useVoyagerStore.setState({
      activeTourId: 'tour-solar-worlds',
      tourStopIndex: 0,
      telemetry: {
        ...INITIAL_TELEMETRY,
        blackHolePhase: 'inside_horizon',
        activeWormholeId: 'wormhole-galactic-core',
        wormholeProgress: 0.45,
        surfaceMode: 'landed',
        landedBodyId: 'mars',
        targetScreenPos: { xPct: 48, yPct: 42, visible: true },
      },
    });

    render(<FlightHud />);
    expect(screen.getByRole('alert')).toHaveTextContent('INSIDE EVENT HORIZON');
    expect(screen.getByTestId('selected-target-hud')).toHaveTextContent('Earth');
    expect(screen.getByText(/TRAVERSING MORRIS–THORNE WORMHOLE THROAT/i)).toBeInTheDocument();
    expect(screen.getByTestId('target-lock-reticle')).toBeInTheDocument();
    expect(screen.getByText(/LANDED ON SURFACE/i)).toBeInTheDocument();
    expect(screen.getByLabelText('Guided Tour Narration')).toBeInTheDocument();

    fireEvent.click(screen.getByText('Rover Mode (G)'));
    expect(useVoyagerStore.getState().pendingToggleRover).toBe(true);

    fireEvent.click(screen.getByText('Lift Off (Space)'));
    expect(useVoyagerStore.getState().pendingLiftoff).toBe(true);

    fireEvent.click(screen.getByLabelText('Next tour stop'));
    expect(useVoyagerStore.getState().tourStopIndex).toBe(1);

    fireEvent.click(screen.getByText('Relativity FX'));
    expect(useVoyagerStore.getState().relativisticViewEnabled).toBe(false);

    fireEvent.click(screen.getByText('Cruise (X)'));
    expect(useVoyagerStore.getState().cruiseControl).toBe(true);

    fireEvent.click(screen.getByText('Easy Flight'));
    expect(useVoyagerStore.getState().easyFlightAssist).toBe(false);

    fireEvent.click(screen.getByText('Bloom'));
    expect(useVoyagerStore.getState().bloomEnabled).toBe(false);

    // Open Orrery Map, switch scope, and click Mars
    fireEvent.click(screen.getByText('Orrery'));
    expect(screen.getByRole('dialog', { name: 'Solar System Orrery Map' })).toBeInTheDocument();
    fireEvent.click(screen.getByText('Outer & Kuiper (0–72 AU)'));
    fireEvent.click(screen.getByText('Inner (0–5.6 AU)'));
    fireEvent.click(screen.getByLabelText('Close orrery map'));

    // Open Photo Mode, adjust sliders, and trigger capture
    fireEvent.click(screen.getByText('Photo'));
    expect(screen.getByLabelText('Photo Mode Controls')).toBeInTheDocument();
    fireEvent.click(screen.getByText('Capture Postcard'));
    expect(useVoyagerStore.getState().pendingCapturePhoto).toBe(true);

    // Toggle Realism pill & Touch Controls
    fireEvent.click(screen.getByText('Realism'));
    expect(screen.getByTestId('realism-pill')).toBeInTheDocument();

    fireEvent.click(screen.getByLabelText('Toggle touch controls'));
    const touchFwd = screen.getByLabelText('Touch Forward');
    fireEvent.pointerDown(touchFwd);
    expect(useVoyagerStore.getState().virtualInput.forward).toBe(1);
    fireEvent.pointerUp(touchFwd);
    expect(useVoyagerStore.getState().virtualInput.forward).toBe(0);

    fireEvent.click(screen.getByText('Orbit Lock (V)'));
    expect(useVoyagerStore.getState().orbitLockActive).toBe(true);

    fireEvent.click(screen.getByText('Orbits (O)'));
    expect(useVoyagerStore.getState().showOrbitTrails).toBe(false);

    fireEvent.click(screen.getByText('Emergency Extract'));
    expect(useVoyagerStore.getState().pendingEmergencyExtract).toBe(true);

    // Switch to Cinema Mode and restore HUD
    fireEvent.click(screen.getByText('3 · Cinema'));
    expect(useVoyagerStore.getState().hudVisible).toBe(false);

    const restoreBtn = screen.getByLabelText('Restore HUD');
    fireEvent.click(restoreBtn);
    expect(useVoyagerStore.getState().hudVisible).toBe(true);
  });

  it('mounts App with SpaceCanvas and FlightHud cleanly', () => {
    render(<App />);
    expect(screen.getByTestId('space-canvas')).toBeInTheDocument();
    expect(screen.getByText(/COSMOS VOYAGER/i)).toBeInTheDocument();
  });
});
