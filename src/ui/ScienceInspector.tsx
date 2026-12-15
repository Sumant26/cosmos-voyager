import { useState } from 'react';
import { Check, Database, Info, Navigation, Share2, X } from 'lucide-react';
import { findCatalogRecordById } from '../core/catalog';
import { formatDistance, formatMass } from '../core/constants';
import { iscoRadius, photonSphereRadius, schwarzschildRadius } from '../core/relativity';
import { buildVoyagerShareUrl } from '../core/urlState';
import { useVoyagerStore } from '../state/useVoyagerStore';

export function ScienceInspector() {
  const selectedTargetId = useVoyagerStore((s) => s.selectedTargetId);
  const cameraMode = useVoyagerStore((s) => s.cameraMode);
  const activeTourId = useVoyagerStore((s) => s.activeTourId);
  const telemetry = useVoyagerStore((s) => s.telemetry);
  const liveIss = useVoyagerStore((s) => s.liveIss);
  const spaceWeather = useVoyagerStore((s) => s.spaceWeather);
  const engageAutopilotTo = useVoyagerStore((s) => s.engageAutopilotTo);
  const toggleScienceDrawer = useVoyagerStore((s) => s.toggleScienceDrawer);
  const [copiedShare, setCopiedShare] = useState(false);

  const entry = findCatalogRecordById(selectedTargetId);

  if (!entry) return null;

  const ref = entry.record.reference;

  return (
    <aside className="hud-panel hud-drawer" aria-label="Scientific Data Inspector">
      <div className="hud-drawer-header">
        <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <Info size={14} /> Scientific Telemetry
        </span>
        <button
          type="button"
          className="hud-btn"
          onClick={toggleScienceDrawer}
          aria-label="Close inspector"
        >
          <X size={12} />
        </button>
      </div>

      <div className="hud-scroll" style={{ gap: 10 }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 8,
            }}
          >
            <strong style={{ fontSize: 15, color: '#f8fafc' }}>{entry.record.name}</strong>
            <span className={`badge badge-${ref.epistemicStatus}`}>{ref.epistemicStatus}</span>
          </div>
          {'summary' in entry.record && (
            <p style={{ margin: 0, fontSize: 12, lineHeight: 1.45, color: '#cbd5e1' }}>
              {entry.record.summary}
            </p>
          )}
        </div>

        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
          <button
            type="button"
            className="hud-btn hud-btn-active"
            style={{ flex: 1 }}
            onClick={() => {
              engageAutopilotTo(selectedTargetId, 'orbit');
            }}
          >
            <Navigation size={12} /> Autopilot Orbit
          </button>
          {entry.kind === 'planet' && (
            <button
              type="button"
              className="hud-btn"
              onClick={() => {
                engageAutopilotTo(selectedTargetId, 'surface');
              }}
            >
              {entry.record.isGasGiant ? 'Cloud Skim' : 'Land & Explore'}
            </button>
          )}
          {entry.kind === 'spaceobject' &&
            (entry.record.category === 'galaxy' ||
              entry.record.category === 'nebula' ||
              entry.record.category === 'cluster') && (
              <button
                type="button"
                className="hud-btn"
                onClick={() => {
                  engageAutopilotTo(selectedTargetId, 'interior');
                }}
              >
                Dive Inside
              </button>
            )}
          <button
            type="button"
            className="hud-btn"
            aria-label="Share destination link"
            onClick={() => {
              const url = buildVoyagerShareUrl(
                typeof window !== 'undefined' ? window.location.href : 'https://cosmos-voyager.app',
                { targetId: selectedTargetId, cameraMode, tourId: activeTourId },
              );
              const clip =
                typeof navigator !== 'undefined'
                  ? (navigator.clipboard as Clipboard | undefined)
                  : undefined;
              if (clip) {
                void clip.writeText(url);
              }
              setCopiedShare(true);
              setTimeout(() => {
                setCopiedShare(false);
              }, 1600);
            }}
          >
            {copiedShare ? <Check size={12} /> : <Share2 size={12} />}
            {copiedShare ? 'Copied' : 'Share'}
          </button>
        </div>

        {telemetry.selectedDistanceM !== null && (
          <div
            style={{
              fontSize: 11,
              color: '#cbd5e1',
              display: 'flex',
              justifyContent: 'space-between',
            }}
          >
            <span className="hud-stat-label">Distance from Ship</span>
            <span className="mono" style={{ color: '#f3d58d', fontWeight: 600 }}>
              {formatDistance(telemetry.selectedDistanceM)}
            </span>
          </div>
        )}

        {entry.kind === 'planet' && (
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
            <MetricBox label="Radius" value={formatDistance(entry.record.radiusM)} />
            <MetricBox label="Mass" value={formatMass(entry.record.massKg)} />
            <MetricBox
              label="Gravity"
              value={`${entry.record.surfaceGravityMs2.toFixed(2)} m/s²`}
            />
            <MetricBox label="Mean Temp" value={`${entry.record.meanTempK} K`} />
            <MetricBox
              label="Elevation Span"
              value={`${(entry.record.minElevationM / 1000).toFixed(1)} to +${(entry.record.maxElevationM / 1000).toFixed(1)} km`}
            />
            <MetricBox
              label="Atmosphere"
              value={
                entry.record.atmosphere.present
                  ? `${entry.record.atmosphere.surfacePressureAtm} atm`
                  : 'Exosphere'
              }
            />
            <MetricBox label="Axial Tilt" value={`${entry.record.axialTiltDeg.toFixed(1)}°`} />
            <MetricBox
              label="Day / Rotation"
              value={`${Math.abs(entry.record.rotationPeriodHours).toFixed(1)} h`}
            />
            {entry.record.orbit && (
              <>
                <MetricBox
                  label="Semi-Major Axis"
                  value={
                    entry.record.orbit.semiMajorAxisAu >= 0.05
                      ? `${entry.record.orbit.semiMajorAxisAu.toFixed(3)} AU`
                      : `${Math.round(entry.record.orbit.semiMajorAxisAu * 149_597_870.7).toLocaleString()} km`
                  }
                />
                <MetricBox
                  label="Orbital Period"
                  value={`${entry.record.orbit.orbitalPeriodDays.toFixed(1)} d`}
                />
              </>
            )}
          </div>
        )}

        {entry.kind === 'planet' && (
          <div style={{ fontSize: 11, color: '#94a3b8' }}>
            <strong style={{ color: '#cbd5e1' }}>Composition:</strong>{' '}
            {entry.record.atmosphere.composition}
          </div>
        )}

        {entry.kind === 'planet' && entry.record.landmarks.length > 0 && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
            <span className="hud-stat-label">Real Surface Landmarks</span>
            {entry.record.landmarks.map((lm) => (
              <div
                key={lm.name}
                style={{
                  padding: '7px 9px',
                  borderRadius: 10,
                  background: 'rgba(24, 25, 34, 0.54)',
                  border: '1px solid rgba(243, 213, 141, 0.12)',
                  fontSize: 11,
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 600 }}>
                  <span>{lm.name}</span>
                  <span className="mono" style={{ color: '#f3d58d' }}>
                    {lm.elevationM >= 0
                      ? `+${(lm.elevationM / 1000).toFixed(1)}`
                      : (lm.elevationM / 1000).toFixed(1)}{' '}
                    km
                  </span>
                </div>
                <div style={{ color: '#94a3b8', fontSize: 10 }}>
                  {lm.latDeg.toFixed(1)}°, {lm.lonDeg.toFixed(1)}°E · {lm.description}
                </div>
              </div>
            ))}
          </div>
        )}

        {entry.kind === 'planet' && entry.record.id === 'earth' && liveIss && (
          <div
            style={{
              padding: 9,
              borderRadius: 10,
              background: 'rgba(30, 41, 59, 0.42)',
              border: '1px solid rgba(148, 184, 215, 0.3)',
              fontSize: 11,
            }}
          >
            <div style={{ fontWeight: 700, color: '#cbd5e1', marginBottom: 2 }}>
              ISS Orbit ({liveIss.source === 'live' ? 'Live Telemetry' : 'Offline Nominal'})
            </div>
            <div className="mono">
              {liveIss.latitudeDeg.toFixed(2)}°, {liveIss.longitudeDeg.toFixed(2)}° ·{' '}
              {liveIss.altitudeKm.toFixed(1)} km ·{' '}
              {Math.round(liveIss.velocityKmH).toLocaleString()} km/h
            </div>
          </div>
        )}

        {entry.kind === 'blackhole' && (
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
            <MetricBox label="Mass" value={formatMass(entry.record.massKg)} />
            <MetricBox
              label="Schwarzschild r_s"
              value={formatDistance(schwarzschildRadius(entry.record.massKg))}
            />
            <MetricBox
              label="Photon Sphere"
              value={formatDistance(photonSphereRadius(entry.record.massKg))}
            />
            <MetricBox
              label="ISCO"
              value={formatDistance(
                iscoRadius(entry.record.massKg, entry.record.spinDimensionless),
              )}
            />
            <MetricBox label="Kerr Spin a*" value={entry.record.spinDimensionless.toFixed(2)} />
            <MetricBox
              label="Proper Time Rate"
              value={`${(telemetry.timeDilationFactor * 100).toFixed(2)}%`}
            />
          </div>
        )}

        {entry.kind === 'wormhole' && (
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
            <MetricBox label="Entrance" value={entry.record.entranceLabel} />
            <MetricBox label="Exit" value={entry.record.destinationLabel} />
            <MetricBox label="Throat b₀" value={formatDistance(entry.record.throatRadiusM)} />
            <MetricBox label="Metric" value="Morris–Thorne" />
          </div>
        )}

        {entry.kind === 'spaceobject' && (
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
            {Object.entries(entry.record.metrics).map(([k, v]) => (
              <MetricBox key={k} label={k} value={v} />
            ))}
          </div>
        )}

        {entry.kind === 'star' && (
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
            <MetricBox label="Spectral Type" value={entry.record.spectralType} />
            <MetricBox label="Effective Temp" value={`${entry.record.temperatureK} K`} />
            <MetricBox label="Distance" value={`${entry.record.distanceLy.toFixed(2)} ly`} />
            <MetricBox label="Luminosity Mass" value={`${entry.record.massSolar} M☉`} />
            <MetricBox label="Radius" value={`${entry.record.radiusSolar} R☉`} />
            <MetricBox label="Apparent Mag" value={entry.record.apparentMag.toFixed(2)} />
          </div>
        )}

        {(entry.record.id === 'earth' || entry.record.id === 'sol') && spaceWeather && (
          <div
            style={{
              padding: 8,
              borderRadius: 6,
              background: 'rgba(180, 83, 9, 0.18)',
              border: '1px solid rgba(251, 191, 36, 0.35)',
              fontSize: 11,
            }}
          >
            <div style={{ fontWeight: 700, color: '#fcd34d', marginBottom: 2 }}>
              Space Weather (NOAA SWPC · {spaceWeather.source === 'live' ? 'Live' : 'Baseline'})
            </div>
            <div className="mono">
              Solar Wind {spaceWeather.solarWindSpeedKmS.toFixed(0)} km/s ·{' '}
              {spaceWeather.protonDensityCm3.toFixed(1)} p/cm³ · Kp{' '}
              {spaceWeather.kpIndex.toFixed(1)} ({spaceWeather.geomagneticStatus})
            </div>
          </div>
        )}

        <div
          style={{
            marginTop: 4,
            padding: 9,
            borderRadius: 10,
            background: 'rgba(15, 16, 24, 0.6)',
            border: '1px solid rgba(243, 213, 141, 0.14)',
            fontSize: 11,
            display: 'flex',
            flexDirection: 'column',
            gap: 3,
          }}
        >
          <span
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 5,
              color: '#f3d58d',
              fontWeight: 600,
            }}
          >
            <Database size={11} /> {ref.dataset}
          </span>
          <span style={{ color: '#94a3b8' }}>{ref.notes}</span>
        </div>
      </div>
    </aside>
  );
}

function MetricBox({ label, value }: { readonly label: string; readonly value: string }) {
  return (
    <div
      style={{
        padding: '7px 9px',
        borderRadius: 10,
        background: 'rgba(24, 25, 34, 0.54)',
        border: '1px solid rgba(243, 213, 141, 0.12)',
      }}
    >
      <div className="hud-stat-label">{label}</div>
      <div className="hud-stat-value mono" style={{ fontSize: 12 }}>
        {value}
      </div>
    </div>
  );
}
