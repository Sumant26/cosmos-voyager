import {
  AlertTriangle,
  Camera,
  ChevronLeft,
  ChevronRight,
  Compass,
  Eye,
  EyeOff,
  Gamepad2,
  Info,
  Map,
  Orbit,
  Play,
  Rocket,
  Sparkles,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { formatDistance, formatSpeed } from '../core/constants';
import { getGuidedTourById } from '../core/tours';
import { useVoyagerStore } from '../state/useVoyagerStore';
import type { CameraMode, ShaderQuality } from '../state/useVoyagerStore';
import { NavigationDrawer } from './NavigationDrawer';
import { OrreryOverlay } from './OrreryOverlay';
import { ScienceInspector } from './ScienceInspector';
import { TouchControls } from './TouchControls';

const CAMERA_MODES: { readonly id: CameraMode; readonly label: string }[] = [
  { id: 'cockpit', label: '1 · Cockpit' },
  { id: 'chase', label: '2 · Chase' },
  { id: 'cinema', label: '3 · Cinema' },
];

const QUALITIES: ShaderQuality[] = ['low', 'medium', 'high'];

export function FlightHud() {
  const destinations = useVoyagerStore((s) => s.destinations);
  const selectedTargetId = useVoyagerStore((s) => s.selectedTargetId);
  const telemetry = useVoyagerStore((s) => s.telemetry);
  const hudVisible = useVoyagerStore((s) => s.hudVisible);
  const cameraMode = useVoyagerStore((s) => s.cameraMode);
  const navDrawerOpen = useVoyagerStore((s) => s.navDrawerOpen);
  const scienceDrawerOpen = useVoyagerStore((s) => s.scienceDrawerOpen);
  const shaderQuality = useVoyagerStore((s) => s.shaderQuality);
  const relativisticViewEnabled = useVoyagerStore((s) => s.relativisticViewEnabled);
  const bloomEnabled = useVoyagerStore((s) => s.bloomEnabled);
  const cruiseControl = useVoyagerStore((s) => s.cruiseControl);
  const easyFlightAssist = useVoyagerStore((s) => s.easyFlightAssist);
  const showOrbitTrails = useVoyagerStore((s) => s.showOrbitTrails);
  const showOrreryMap = useVoyagerStore((s) => s.showOrreryMap);
  const orbitLockActive = useVoyagerStore((s) => s.orbitLockActive);
  const realismMode = useVoyagerStore((s) => s.realismMode);
  const photoModeOpen = useVoyagerStore((s) => s.photoModeOpen);
  const photoExposure = useVoyagerStore((s) => s.photoExposure);
  const photoBloomStrength = useVoyagerStore((s) => s.photoBloomStrength);
  const photoFov = useVoyagerStore((s) => s.photoFov);
  const latestPhotoDataUrl = useVoyagerStore((s) => s.latestPhotoDataUrl);
  const touchControlsVisible = useVoyagerStore((s) => s.touchControlsVisible);
  const audioMuted = useVoyagerStore((s) => s.audioMuted);
  const timeScaleDaysPerSec = useVoyagerStore((s) => s.timeScaleDaysPerSec);
  const activeTourId = useVoyagerStore((s) => s.activeTourId);
  const tourStopIndex = useVoyagerStore((s) => s.tourStopIndex);

  const setCameraMode = useVoyagerStore((s) => s.setCameraMode);
  const toggleHud = useVoyagerStore((s) => s.toggleHud);
  const toggleNavDrawer = useVoyagerStore((s) => s.toggleNavDrawer);
  const toggleScienceDrawer = useVoyagerStore((s) => s.toggleScienceDrawer);
  const setShaderQuality = useVoyagerStore((s) => s.setShaderQuality);
  const toggleRelativisticView = useVoyagerStore((s) => s.toggleRelativisticView);
  const toggleBloom = useVoyagerStore((s) => s.toggleBloom);
  const toggleCruiseControl = useVoyagerStore((s) => s.toggleCruiseControl);
  const toggleEasyFlightAssist = useVoyagerStore((s) => s.toggleEasyFlightAssist);
  const toggleOrbitTrails = useVoyagerStore((s) => s.toggleOrbitTrails);
  const toggleOrreryMap = useVoyagerStore((s) => s.toggleOrreryMap);
  const toggleOrbitLock = useVoyagerStore((s) => s.toggleOrbitLock);
  const toggleRealismMode = useVoyagerStore((s) => s.toggleRealismMode);
  const togglePhotoMode = useVoyagerStore((s) => s.togglePhotoMode);
  const setPhotoSettings = useVoyagerStore((s) => s.setPhotoSettings);
  const triggerCapturePhoto = useVoyagerStore((s) => s.triggerCapturePhoto);
  const toggleTouchControls = useVoyagerStore((s) => s.toggleTouchControls);
  const toggleAudioMuted = useVoyagerStore((s) => s.toggleAudioMuted);
  const setTimeScaleDaysPerSec = useVoyagerStore((s) => s.setTimeScaleDaysPerSec);
  const triggerEmergencyExtract = useVoyagerStore((s) => s.triggerEmergencyExtract);
  const toggleRoverMode = useVoyagerStore((s) => s.toggleRoverMode);
  const triggerLiftoff = useVoyagerStore((s) => s.triggerLiftoff);
  const nextTourStop = useVoyagerStore((s) => s.nextTourStop);
  const prevTourStop = useVoyagerStore((s) => s.prevTourStop);
  const stopTour = useVoyagerStore((s) => s.stopTour);

  const activeTour = activeTourId ? getGuidedTourById(activeTourId) : undefined;
  const activeTourStop = activeTour?.stops[tourStopIndex];
  const selectedDest = destinations.find((d) => d.id === selectedTargetId);

  if (!hudVisible) {
    return (
      <button
        type="button"
        className="hud-btn cinema-restore"
        onClick={toggleHud}
        aria-label="Restore HUD"
      >
        <Eye size={13} /> Show HUD (H)
      </button>
    );
  }

  return (
    <div className="hud-overlay">
      {cameraMode === 'cockpit' && <div className="cockpit-reticle" />}

      {telemetry.targetScreenPos.visible && selectedDest && (
        <div
          className="target-lock-reticle"
          style={{
            left: `${telemetry.targetScreenPos.xPct.toFixed(2)}%`,
            top: `${telemetry.targetScreenPos.yPct.toFixed(2)}%`,
          }}
          data-testid="target-lock-reticle"
        >
          <span className="target-lock-label">{selectedDest.name}</span>
        </div>
      )}

      {/* Top Flight Telemetry Bar */}
      <header className="hud-panel hud-topbar">
        <div className="hud-brand">
          <Orbit size={16} />
          <span>COSMOS VOYAGER · USSV HORIZON</span>
        </div>

        <div className="hud-metrics-row">
          <div className="hud-stat">
            <span className="hud-stat-label">Velocity</span>
            <span className="hud-stat-value mono">{formatSpeed(telemetry.speedMs)}</span>
          </div>
          <div className="hud-stat">
            <span className="hud-stat-label">Selected Target</span>
            <span className="hud-stat-value" data-testid="selected-target-hud">
              {selectedDest?.name ?? telemetry.nearestObjectName}
              {telemetry.selectedDistanceM !== null
                ? ` (${formatDistance(telemetry.selectedDistanceM)})`
                : ''}
            </span>
          </div>
          <div className="hud-stat">
            <span className="hud-stat-label">Nearest Body</span>
            <span className="hud-stat-value">
              {telemetry.nearestObjectName} ({formatDistance(telemetry.nearestDistanceM)})
            </span>
          </div>
          {telemetry.surfaceAltitudeM !== null && telemetry.nearestDistanceM < 5e8 && (
            <div className="hud-stat">
              <span className="hud-stat-label">Altitude</span>
              <span className="hud-stat-value mono">
                {formatDistance(telemetry.surfaceAltitudeM)}
                {telemetry.nearestLandmarkName ? ` · ${telemetry.nearestLandmarkName}` : ''}
              </span>
            </div>
          )}
          <div className="hud-stat">
            <span className="hud-stat-label">Proper Time</span>
            <span className="hud-stat-value mono">
              {(telemetry.timeDilationFactor * 100).toFixed(2)}%
            </span>
          </div>
          <div className="hud-stat">
            <span className="hud-stat-label">Tidal Force</span>
            <span className="hud-stat-value mono">
              {telemetry.tidalForceG < 0.01 ? '<0.01 g' : `${telemetry.tidalForceG.toFixed(1)} g`}
            </span>
          </div>
          <div className="hud-stat">
            <span className="hud-stat-label">FPS</span>
            <span className="hud-stat-value mono">{telemetry.fps}</span>
          </div>
          {realismMode && (
            <div className="hud-stat" data-testid="realism-pill">
              <span className="hud-stat-label">Hull / Rad / Δv</span>
              <span className="hud-stat-value mono" style={{ fontSize: 11 }}>
                {telemetry.hullTempK.toFixed(0)} K · {telemetry.radiationMsvHr.toFixed(1)} mSv/h ·{' '}
                {(telemetry.deltaVRemainingMs / 1000).toFixed(1)} km/s
              </span>
            </div>
          )}
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <button
            type="button"
            className={`hud-btn ${showOrreryMap ? 'hud-btn-active' : ''}`}
            onClick={toggleOrreryMap}
          >
            <Map size={12} /> Orrery
          </button>
          <button
            type="button"
            className={`hud-btn ${photoModeOpen ? 'hud-btn-active' : ''}`}
            onClick={togglePhotoMode}
          >
            <Camera size={12} /> Photo
          </button>
          {!navDrawerOpen && (
            <button type="button" className="hud-btn" onClick={toggleNavDrawer}>
              <Compass size={12} /> Nav
            </button>
          )}
          {!scienceDrawerOpen && (
            <button type="button" className="hud-btn" onClick={toggleScienceDrawer}>
              <Info size={12} /> Science
            </button>
          )}
          <button
            type="button"
            className={`hud-btn ${touchControlsVisible ? 'hud-btn-active' : ''}`}
            onClick={toggleTouchControls}
            aria-label="Toggle touch controls"
          >
            <Gamepad2 size={13} />
          </button>
          <button
            type="button"
            className="hud-btn"
            onClick={toggleAudioMuted}
            aria-label={audioMuted ? 'Unmute audio' : 'Mute audio'}
          >
            {audioMuted ? <VolumeX size={13} /> : <Volume2 size={13} />}
          </button>
          <button type="button" className="hud-btn" onClick={toggleHud}>
            <EyeOff size={13} /> HUD (H)
          </button>
        </div>
      </header>

      {/* Contextual Alerts for Event Horizon & Wormhole Transit */}
      {telemetry.blackHolePhase !== 'outside' && (
        <div className="alert-banner" role="alert">
          <AlertTriangle size={16} color="#fda4af" />
          <span>
            {telemetry.blackHolePhase === 'inside_horizon'
              ? 'INSIDE EVENT HORIZON — Theoretical General Relativity Infall Mode'
              : telemetry.blackHolePhase === 'crossing_horizon'
                ? 'CROSSING EVENT HORIZON — Extreme Gravitational Time Dilation'
                : 'PHOTON SPHERE PROXIMITY — Geodesic Light Capture Zone'}
          </span>
          <button
            type="button"
            className="hud-btn hud-btn-danger"
            onClick={triggerEmergencyExtract}
          >
            Emergency Extract
          </button>
        </div>
      )}

      {telemetry.activeWormholeId && (
        <div className="wormhole-banner">
          <Sparkles size={16} color="#e9d5ff" />
          <span>
            TRAVERSING MORRIS–THORNE WORMHOLE THROAT ·{' '}
            {Math.round(telemetry.wormholeProgress * 100)}%
          </span>
        </div>
      )}

      {telemetry.surfaceMode !== 'flight' && (
        <div className="surface-banner" role="status">
          <Rocket size={15} color="#6ee7b7" />
          <span>
            {telemetry.surfaceMode === 'rover'
              ? 'SURFACE ROVER ACTIVE — WASD Drive Terrain · G Park'
              : 'LANDED ON SURFACE — Press G for Rover Mode'}
          </span>
          <button type="button" className="hud-btn" onClick={toggleRoverMode}>
            {telemetry.surfaceMode === 'rover' ? 'Park Lander (G)' : 'Rover Mode (G)'}
          </button>
          <button type="button" className="hud-btn hud-btn-active" onClick={triggerLiftoff}>
            Lift Off (Space)
          </button>
        </div>
      )}

      {activeTour && activeTourStop && (
        <div className="tour-banner" role="region" aria-label="Guided Tour Narration">
          <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
            <span style={{ fontSize: 10, color: '#f3d58d', fontWeight: 700 }}>
              <Play size={10} style={{ verticalAlign: 'middle', marginRight: 4 }} />
              {activeTour.name.toUpperCase()} · STOP {tourStopIndex + 1}/{activeTour.stops.length} —{' '}
              {activeTourStop.title}
            </span>
            <span style={{ color: '#e2e8f0', fontSize: 11 }}>{activeTourStop.narration}</span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 4, flexShrink: 0 }}>
            <button
              type="button"
              className="hud-btn"
              onClick={prevTourStop}
              aria-label="Previous tour stop"
            >
              <ChevronLeft size={13} />
            </button>
            <button
              type="button"
              className="hud-btn hud-btn-active"
              onClick={nextTourStop}
              aria-label="Next tour stop"
            >
              Next <ChevronRight size={13} />
            </button>
            <button type="button" className="hud-btn" onClick={stopTour}>
              Exit
            </button>
          </div>
        </div>
      )}

      {/* Main Middle Row: Astrogation & Science Inspector */}
      <div className="hud-main-row">
        <div>{navDrawerOpen && <NavigationDrawer />}</div>
        <div>{scienceDrawerOpen && <ScienceInspector />}</div>
      </div>

      <OrreryOverlay />
      <TouchControls />

      {photoModeOpen && (
        <div
          className="hud-panel"
          style={{
            alignSelf: 'center',
            padding: '8px 14px',
            display: 'flex',
            alignItems: 'center',
            gap: 12,
            flexWrap: 'wrap',
            fontSize: 11,
          }}
          role="region"
          aria-label="Photo Mode Controls"
        >
          <label style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <span>Exposure</span>
            <input
              type="range"
              min="0.5"
              max="2.2"
              step="0.05"
              value={photoExposure}
              onChange={(e) => {
                setPhotoSettings({ exposure: Number(e.target.value) });
              }}
            />
          </label>
          <label style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <span>Bloom</span>
            <input
              type="range"
              min="0"
              max="1.2"
              step="0.04"
              value={photoBloomStrength}
              onChange={(e) => {
                setPhotoSettings({ bloomStrength: Number(e.target.value) });
              }}
            />
          </label>
          <label style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <span>FOV</span>
            <input
              type="range"
              min="35"
              max="95"
              step="1"
              value={photoFov}
              onChange={(e) => {
                setPhotoSettings({ fov: Number(e.target.value) });
              }}
            />
          </label>
          <button type="button" className="hud-btn hud-btn-active" onClick={triggerCapturePhoto}>
            <Camera size={12} /> Capture Postcard
          </button>
          {latestPhotoDataUrl && (
            <a
              href={latestPhotoDataUrl}
              download="cosmos-voyager-postcard.png"
              className="hud-btn"
              style={{ textDecoration: 'none' }}
            >
              Download PNG
            </a>
          )}
        </div>
      )}

      {/* Bottom Flight Deck */}
      <footer className="hud-panel hud-bottombar">
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
          <span style={{ fontSize: 11, color: '#cbd5e1' }}>
            {easyFlightAssist
              ? 'W/S Glide · A/D or Drag Turn · X Cruise · Shift Boost'
              : 'WASD Thrust · R/F Vert · Q/E Roll · Drag Steer · Shift Boost'}
          </span>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
            <button
              type="button"
              className={`hud-btn ${cruiseControl ? 'hud-btn-active' : ''}`}
              onClick={toggleCruiseControl}
            >
              Cruise (X)
            </button>
            <button
              type="button"
              className={`hud-btn ${easyFlightAssist ? 'hud-btn-active' : ''}`}
              onClick={toggleEasyFlightAssist}
            >
              {easyFlightAssist ? 'Easy Flight' : '6-DOF Pro'}
            </button>
            <button
              type="button"
              className={`hud-btn ${orbitLockActive ? 'hud-btn-active' : ''}`}
              onClick={toggleOrbitLock}
            >
              Orbit Lock (V)
            </button>
            <button
              type="button"
              className={`hud-btn ${showOrbitTrails ? 'hud-btn-active' : ''}`}
              onClick={toggleOrbitTrails}
            >
              Orbits (O)
            </button>
            <button
              type="button"
              className={`hud-btn ${realismMode ? 'hud-btn-active' : ''}`}
              onClick={toggleRealismMode}
            >
              Realism
            </button>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
            <span className="hud-stat-label">Time:</span>
            {[0, 1, 30].map((rate) => (
              <button
                key={rate}
                type="button"
                className={`hud-btn ${timeScaleDaysPerSec === rate ? 'hud-btn-active' : ''}`}
                onClick={() => {
                  setTimeScaleDaysPerSec(rate);
                }}
              >
                {rate === 0 ? 'Real' : `${rate} d/s`}
              </button>
            ))}
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
            <span className="hud-stat-label">Shader:</span>
            {QUALITIES.map((q) => (
              <button
                key={q}
                type="button"
                className={`hud-btn ${shaderQuality === q ? 'hud-btn-active' : ''}`}
                onClick={() => {
                  setShaderQuality(q);
                }}
              >
                {q.toUpperCase()}
              </button>
            ))}
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
            <button
              type="button"
              className={`hud-btn ${relativisticViewEnabled ? 'hud-btn-active' : ''}`}
              onClick={toggleRelativisticView}
            >
              Relativity FX
            </button>
            <button
              type="button"
              className={`hud-btn ${bloomEnabled ? 'hud-btn-active' : ''}`}
              onClick={toggleBloom}
            >
              Bloom
            </button>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
            {CAMERA_MODES.map((m) => (
              <button
                key={m.id}
                type="button"
                className={`hud-btn ${cameraMode === m.id ? 'hud-btn-active' : ''}`}
                onClick={() => {
                  setCameraMode(m.id);
                }}
              >
                {m.label}
              </button>
            ))}
          </div>
        </div>
      </footer>
    </div>
  );
}
