import { create } from 'zustand';
import { buildDestinationDirectory, registerStreamedCatalogs } from '../core/catalog';
import type { DestinationEntry, PlanetRecord, StarRecord } from '../core/catalog/types';
import type { DiscoveryEntry } from '../core/discoveryLog';
import type { BlackHolePhase, SurfaceMode } from '../core/flight';
import { streamLiveAstronomicalCatalogs } from '../core/liveCatalogs';
import type { LiveCatalogStreamResult } from '../core/liveCatalogs';
import type { LiveIssPosition, SpaceWeatherTelemetry } from '../core/liveTelemetry';
import type { Vec3 } from '../core/math64';
import { getGuidedTourById } from '../core/tours';
import type { VoyagerUrlParams } from '../core/urlState';
import type { ScreenProjection } from '../engine/projection';

export type CameraMode = 'cockpit' | 'chase' | 'cinema';
export type ShaderQuality = 'low' | 'medium' | 'high';
export type WarpExploreMode = 'orbit' | 'interior' | 'surface';

export interface TelemetrySnapshot {
  readonly speedMs: number;
  readonly throttleExponent: number;
  readonly sectorLy: Vec3;
  readonly offsetM: Vec3;
  readonly nearestObjectId: string | null;
  readonly nearestObjectName: string;
  readonly nearestDistanceM: number;
  readonly selectedDistanceM: number | null;
  readonly surfaceAltitudeM: number | null;
  readonly planetLatDeg: number | null;
  readonly planetLonDeg: number | null;
  readonly nearestLandmarkName: string | null;
  readonly timeDilationFactor: number;
  readonly lorentzGamma: number;
  readonly tidalForceG: number;
  readonly blackHolePhase: BlackHolePhase;
  readonly activeWormholeId: string | null;
  readonly wormholeProgress: number;
  readonly autopilotActive: boolean;
  readonly autopilotTargetId: string | null;
  readonly surfaceMode: SurfaceMode;
  readonly landedBodyId: string | null;
  readonly targetScreenPos: ScreenProjection;
  readonly hullTempK: number;
  readonly radiationMsvHr: number;
  readonly deltaVRemainingMs: number;
  readonly fps: number;
  readonly simulationDateIso: string;
}

export interface VirtualFlightInput {
  readonly forward: number;
  readonly yaw: number;
  readonly pitch: number;
  readonly boost: boolean;
}

export interface VoyagerStoreState {
  readonly destinations: readonly DestinationEntry[];
  readonly selectedTargetId: string;
  readonly cameraMode: CameraMode;
  readonly hudVisible: boolean;
  readonly scienceDrawerOpen: boolean;
  readonly navDrawerOpen: boolean;
  readonly shaderQuality: ShaderQuality;
  readonly relativisticViewEnabled: boolean;
  readonly bloomEnabled: boolean;
  readonly cruiseControl: boolean;
  readonly easyFlightAssist: boolean;
  readonly showOrbitTrails: boolean;
  readonly showOrreryMap: boolean;
  readonly orbitLockActive: boolean;
  readonly realismMode: boolean;
  readonly photoModeOpen: boolean;
  readonly photoExposure: number;
  readonly photoBloomStrength: number;
  readonly photoFov: number;
  readonly touchControlsVisible: boolean;
  readonly virtualInput: VirtualFlightInput;
  readonly audioMuted: boolean;
  readonly timeScaleDaysPerSec: number;
  readonly telemetry: TelemetrySnapshot;
  readonly liveIss: LiveIssPosition | null;
  readonly spaceWeather: SpaceWeatherTelemetry | null;
  readonly discoveries: readonly DiscoveryEntry[];
  readonly streamedPlanets: readonly PlanetRecord[];
  readonly streamedStars: readonly StarRecord[];
  readonly streamingCatalogs: boolean;
  readonly catalogStreamStatus: string | null;
  readonly activeTourId: string | null;
  readonly tourStopIndex: number;

  // Command queue consumed by SpaceEngine on next animation tick
  readonly pendingWarpTargetId: string | null;
  readonly pendingWarpMode: WarpExploreMode;
  readonly pendingEmergencyExtract: boolean;
  readonly pendingResetToEarth: boolean;
  readonly pendingToggleRover: boolean;
  readonly pendingLiftoff: boolean;
  readonly pendingCapturePhoto: boolean;
  readonly latestPhotoDataUrl: string | null;

  setSelectedTargetId: (id: string) => void;
  engageAutopilotTo: (id: string, mode?: WarpExploreMode) => void;
  clearPendingWarp: () => void;
  triggerEmergencyExtract: () => void;
  clearEmergencyExtract: () => void;
  triggerResetToEarth: () => void;
  clearResetToEarth: () => void;
  toggleRoverMode: () => void;
  clearToggleRover: () => void;
  triggerLiftoff: () => void;
  clearLiftoff: () => void;
  setCameraMode: (mode: CameraMode) => void;
  toggleHud: () => void;
  toggleScienceDrawer: () => void;
  toggleNavDrawer: () => void;
  setShaderQuality: (quality: ShaderQuality) => void;
  toggleRelativisticView: () => void;
  toggleBloom: () => void;
  toggleCruiseControl: () => void;
  toggleEasyFlightAssist: () => void;
  toggleOrbitTrails: () => void;
  toggleOrreryMap: () => void;
  toggleOrbitLock: () => void;
  toggleRealismMode: () => void;
  togglePhotoMode: () => void;
  setPhotoSettings: (settings: {
    readonly exposure?: number;
    readonly bloomStrength?: number;
    readonly fov?: number;
  }) => void;
  triggerCapturePhoto: () => void;
  setLatestPhotoDataUrl: (url: string | null) => void;
  toggleTouchControls: () => void;
  setVirtualInput: (patch: Partial<VirtualFlightInput>) => void;
  toggleAudioMuted: () => void;
  setTimeScaleDaysPerSec: (daysPerSec: number) => void;
  updateTelemetry: (snapshot: TelemetrySnapshot) => void;
  setLiveIss: (iss: LiveIssPosition) => void;
  setSpaceWeather: (weather: SpaceWeatherTelemetry) => void;
  addDiscoveries: (entries: readonly DiscoveryEntry[]) => void;
  applyStreamedCatalogs: (result: LiveCatalogStreamResult) => void;
  streamLiveCatalogs: () => Promise<void>;
  applyUrlParams: (params: VoyagerUrlParams) => void;
  startTour: (tourId: string) => void;
  nextTourStop: () => void;
  prevTourStop: () => void;
  stopTour: () => void;
}

export const INITIAL_TELEMETRY: TelemetrySnapshot = {
  speedMs: 0,
  throttleExponent: 3,
  sectorLy: { x: 0, y: 0, z: 0 },
  offsetM: { x: 0, y: 0, z: 0 },
  nearestObjectId: 'earth',
  nearestObjectName: 'Earth',
  nearestDistanceM: 18_000_000,
  selectedDistanceM: 18_000_000,
  surfaceAltitudeM: 11_629_000,
  planetLatDeg: 0,
  planetLonDeg: 0,
  nearestLandmarkName: null,
  timeDilationFactor: 1,
  lorentzGamma: 1,
  tidalForceG: 0,
  blackHolePhase: 'outside',
  activeWormholeId: null,
  wormholeProgress: 0,
  autopilotActive: false,
  autopilotTargetId: null,
  surfaceMode: 'flight',
  landedBodyId: null,
  targetScreenPos: { xPct: 50, yPct: 50, visible: false },
  hullTempK: 278,
  radiationMsvHr: 0.05,
  deltaVRemainingMs: 120_000,
  fps: 60,
  simulationDateIso: new Date().toISOString().slice(0, 19) + 'Z',
};

export const useVoyagerStore = create<VoyagerStoreState>((set) => ({
  destinations: buildDestinationDirectory(),
  selectedTargetId: 'earth',
  cameraMode: 'chase',
  hudVisible: true,
  scienceDrawerOpen: true,
  navDrawerOpen: false,
  shaderQuality: 'medium',
  relativisticViewEnabled: true,
  bloomEnabled: true,
  cruiseControl: false,
  easyFlightAssist: true,
  showOrbitTrails: true,
  showOrreryMap: false,
  orbitLockActive: false,
  realismMode: false,
  photoModeOpen: false,
  photoExposure: 1.05,
  photoBloomStrength: 0.36,
  photoFov: 60,
  touchControlsVisible: false,
  virtualInput: { forward: 0, yaw: 0, pitch: 0, boost: false },
  audioMuted: false,
  timeScaleDaysPerSec: 0,
  telemetry: INITIAL_TELEMETRY,
  liveIss: null,
  spaceWeather: null,
  discoveries: [],
  streamedPlanets: [],
  streamedStars: [],
  streamingCatalogs: false,
  catalogStreamStatus: null,
  activeTourId: null,
  tourStopIndex: 0,

  pendingWarpTargetId: null,
  pendingWarpMode: 'orbit',
  pendingEmergencyExtract: false,
  pendingResetToEarth: false,
  pendingToggleRover: false,
  pendingLiftoff: false,
  pendingCapturePhoto: false,
  latestPhotoDataUrl: null,

  setSelectedTargetId: (id) => {
    set({ selectedTargetId: id });
  },
  engageAutopilotTo: (id, mode = 'orbit') => {
    set({ selectedTargetId: id, pendingWarpTargetId: id, pendingWarpMode: mode });
  },
  clearPendingWarp: () => {
    set({ pendingWarpTargetId: null, pendingWarpMode: 'orbit' });
  },
  triggerEmergencyExtract: () => {
    set({ pendingEmergencyExtract: true });
  },
  clearEmergencyExtract: () => {
    set({ pendingEmergencyExtract: false });
  },
  triggerResetToEarth: () => {
    set({ pendingResetToEarth: true, selectedTargetId: 'earth' });
  },
  clearResetToEarth: () => {
    set({ pendingResetToEarth: false });
  },
  toggleRoverMode: () => {
    set({ pendingToggleRover: true });
  },
  clearToggleRover: () => {
    set({ pendingToggleRover: false });
  },
  triggerLiftoff: () => {
    set({ pendingLiftoff: true });
  },
  clearLiftoff: () => {
    set({ pendingLiftoff: false });
  },
  setCameraMode: (cameraMode) => {
    set({
      cameraMode,
      hudVisible: cameraMode !== 'cinema',
    });
  },
  toggleHud: () => {
    set((s) => ({ hudVisible: !s.hudVisible }));
  },
  toggleScienceDrawer: () => {
    set((s) => ({ scienceDrawerOpen: !s.scienceDrawerOpen }));
  },
  toggleNavDrawer: () => {
    set((s) => ({ navDrawerOpen: !s.navDrawerOpen }));
  },
  setShaderQuality: (shaderQuality) => {
    set({ shaderQuality });
  },
  toggleRelativisticView: () => {
    set((s) => ({ relativisticViewEnabled: !s.relativisticViewEnabled }));
  },
  toggleBloom: () => {
    set((s) => ({ bloomEnabled: !s.bloomEnabled }));
  },
  toggleCruiseControl: () => {
    set((s) => ({ cruiseControl: !s.cruiseControl }));
  },
  toggleEasyFlightAssist: () => {
    set((s) => ({ easyFlightAssist: !s.easyFlightAssist }));
  },
  toggleOrbitTrails: () => {
    set((s) => ({ showOrbitTrails: !s.showOrbitTrails }));
  },
  toggleOrreryMap: () => {
    set((s) => ({ showOrreryMap: !s.showOrreryMap }));
  },
  toggleOrbitLock: () => {
    set((s) => ({ orbitLockActive: !s.orbitLockActive }));
  },
  toggleRealismMode: () => {
    set((s) => ({ realismMode: !s.realismMode }));
  },
  togglePhotoMode: () => {
    set((s) => ({ photoModeOpen: !s.photoModeOpen }));
  },
  setPhotoSettings: (settings) => {
    set((s) => ({
      photoExposure: settings.exposure ?? s.photoExposure,
      photoBloomStrength: settings.bloomStrength ?? s.photoBloomStrength,
      photoFov: settings.fov ?? s.photoFov,
    }));
  },
  triggerCapturePhoto: () => {
    set({ pendingCapturePhoto: true });
  },
  setLatestPhotoDataUrl: (latestPhotoDataUrl) => {
    set({ latestPhotoDataUrl, pendingCapturePhoto: false });
  },
  toggleTouchControls: () => {
    set((s) => ({ touchControlsVisible: !s.touchControlsVisible }));
  },
  setVirtualInput: (patch) => {
    set((s) => ({
      virtualInput: { ...s.virtualInput, ...patch },
    }));
  },
  toggleAudioMuted: () => {
    set((s) => ({ audioMuted: !s.audioMuted }));
  },
  setTimeScaleDaysPerSec: (timeScaleDaysPerSec) => {
    set({ timeScaleDaysPerSec });
  },
  updateTelemetry: (telemetry) => {
    set({ telemetry });
  },
  setLiveIss: (liveIss) => {
    set({ liveIss });
  },
  setSpaceWeather: (spaceWeather) => {
    set({ spaceWeather });
  },
  addDiscoveries: (entries) => {
    if (entries.length === 0) return;
    set((s) => ({
      discoveries: [...s.discoveries, ...entries],
    }));
  },
  applyStreamedCatalogs: (result) => {
    registerStreamedCatalogs(result.planets, result.stars);
    const modeLabel =
      result.exoplanetSource === 'live' || result.gaiaSource === 'live'
        ? 'Live TAP'
        : 'Offline Cache';
    set({
      streamedPlanets: result.planets,
      streamedStars: result.stars,
      destinations: buildDestinationDirectory(),
      streamingCatalogs: false,
      catalogStreamStatus: `${modeLabel}: +${result.planets.length} exoplanets, +${result.stars.length} Gaia stars`,
    });
  },
  streamLiveCatalogs: async () => {
    set({ streamingCatalogs: true });
    const res = await streamLiveAstronomicalCatalogs();
    useVoyagerStore.getState().applyStreamedCatalogs(res);
  },
  applyUrlParams: (params) => {
    set((s) => ({
      ...(params.cameraMode
        ? { cameraMode: params.cameraMode, hudVisible: params.cameraMode !== 'cinema' }
        : {}),
      ...(params.targetId
        ? { selectedTargetId: params.targetId, pendingWarpTargetId: params.targetId }
        : {}),
      ...(params.tourId && getGuidedTourById(params.tourId)
        ? { activeTourId: params.tourId, tourStopIndex: 0 }
        : {}),
      ...(params.targetId || params.cameraMode || params.tourId ? {} : { ...s }),
    }));
  },
  startTour: (tourId) => {
    const tour = getGuidedTourById(tourId);
    const firstStop = tour?.stops[0];
    if (!tour || !firstStop) return;
    set({
      activeTourId: tourId,
      tourStopIndex: 0,
      selectedTargetId: firstStop.targetId,
      pendingWarpTargetId: firstStop.targetId,
    });
  },
  nextTourStop: () => {
    set((s) => {
      if (!s.activeTourId) return s;
      const tour = getGuidedTourById(s.activeTourId);
      if (!tour || tour.stops.length === 0) return s;
      const nextIdx = (s.tourStopIndex + 1) % tour.stops.length;
      const stop = tour.stops[nextIdx];
      if (!stop) return s;
      return {
        tourStopIndex: nextIdx,
        selectedTargetId: stop.targetId,
        pendingWarpTargetId: stop.targetId,
      };
    });
  },
  prevTourStop: () => {
    set((s) => {
      if (!s.activeTourId) return s;
      const tour = getGuidedTourById(s.activeTourId);
      if (!tour || tour.stops.length === 0) return s;
      const prevIdx = (s.tourStopIndex - 1 + tour.stops.length) % tour.stops.length;
      const stop = tour.stops[prevIdx];
      if (!stop) return s;
      return {
        tourStopIndex: prevIdx,
        selectedTargetId: stop.targetId,
        pendingWarpTargetId: stop.targetId,
      };
    });
  },
  stopTour: () => {
    set({ activeTourId: null, tourStopIndex: 0 });
  },
}));
