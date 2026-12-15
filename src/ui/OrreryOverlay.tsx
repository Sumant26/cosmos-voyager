import { useState } from 'react';
import { Compass, Navigation, X } from 'lucide-react';
import { ALL_PLANETS, ALL_SPACE_OBJECTS } from '../core/catalog';
import { AU_METERS } from '../core/constants';
import { daysSinceJ2000 } from '../core/coordinates';
import { propagateKeplerOrbit } from '../core/orbits';
import { useVoyagerStore } from '../state/useVoyagerStore';

const INNER_SCALE_AU = 5.6;
const OUTER_SCALE_AU = 72;

export function OrreryOverlay() {
  const showOrreryMap = useVoyagerStore((s) => s.showOrreryMap);
  const selectedTargetId = useVoyagerStore((s) => s.selectedTargetId);
  const toggleOrreryMap = useVoyagerStore((s) => s.toggleOrreryMap);
  const engageAutopilotTo = useVoyagerStore((s) => s.engageAutopilotTo);

  const [scope, setScope] = useState<'inner' | 'outer'>('inner');

  if (!showOrreryMap) return null;

  const maxAu = scope === 'inner' ? INNER_SCALE_AU : OUTER_SCALE_AU;
  const days = daysSinceJ2000(Date.now());
  const center = 210;
  const radiusPx = 180;

  const solarBodies = ALL_PLANETS.filter(
    (p) => p.parentId === 'sol' && p.orbit && p.orbit.semiMajorAxisAu <= maxAu * 1.15,
  );
  const solarProbes = ALL_SPACE_OBJECTS.filter(
    (o) =>
      o.category === 'spacecraft' &&
      o.orbit &&
      o.parentId === 'sol' &&
      o.orbit.semiMajorAxisAu <= maxAu * 1.15,
  );

  return (
    <div
      className="hud-panel"
      style={{
        position: 'absolute',
        left: '50%',
        top: '50%',
        transform: 'translate(-50%, -50%)',
        width: 460,
        maxWidth: '94vw',
        padding: 16,
        zIndex: 30,
        display: 'flex',
        flexDirection: 'column',
        gap: 10,
      }}
      role="dialog"
      aria-label="Solar System Orrery Map"
    >
      <div className="hud-drawer-header">
        <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <Compass size={14} /> Solar System Orrery (J2000 Live)
        </span>
        <div style={{ display: 'flex', gap: 6 }}>
          <button
            type="button"
            className={`hud-btn ${scope === 'inner' ? 'hud-btn-active' : ''}`}
            onClick={() => {
              setScope('inner');
            }}
          >
            Inner (0–5.6 AU)
          </button>
          <button
            type="button"
            className={`hud-btn ${scope === 'outer' ? 'hud-btn-active' : ''}`}
            onClick={() => {
              setScope('outer');
            }}
          >
            Outer & Kuiper (0–72 AU)
          </button>
          <button
            type="button"
            className="hud-btn"
            onClick={toggleOrreryMap}
            aria-label="Close orrery map"
          >
            <X size={13} />
          </button>
        </div>
      </div>

      <svg
        viewBox="0 0 420 420"
        style={{
          width: '100%',
          height: 'auto',
          background: 'rgba(2, 6, 23, 0.72)',
          borderRadius: 12,
          border: '1px solid rgba(255,255,255,0.08)',
        }}
      >
        <circle cx={center} cy={center} r={5} fill="#fde68a" />
        <text x={center + 8} y={center + 3} fontSize={9} fill="#fde68a">
          Sol
        </text>

        {solarBodies.map((body) => {
          if (!body.orbit) return null;
          const orbR = (body.orbit.semiMajorAxisAu / maxAu) * radiusPx;
          const state = propagateKeplerOrbit(body.orbit, days);
          const bx = center + (state.positionM.x / AU_METERS / maxAu) * radiusPx;
          const bz = center + (state.positionM.z / AU_METERS / maxAu) * radiusPx;
          const isSelected = body.id === selectedTargetId;
          const color = body.category === 'dwarf_planet' ? '#c4b5fd' : '#7dd3fc';

          return (
            <g
              key={body.id}
              style={{ cursor: 'pointer' }}
              onClick={() => {
                engageAutopilotTo(body.id);
                toggleOrreryMap();
              }}
            >
              <circle
                cx={center}
                cy={center}
                r={Math.max(orbR, 4)}
                fill="none"
                stroke={isSelected ? '#38bdf8' : 'rgba(148,163,184,0.22)'}
                strokeWidth={isSelected ? 1.4 : 0.8}
              />
              <circle
                cx={bx}
                cy={bz}
                r={isSelected ? 5.5 : 3.8}
                fill={isSelected ? '#38bdf8' : color}
              />
              <text x={bx + 7} y={bz + 3} fontSize={9} fill="#e2e8f0">
                {body.name.replace(' (Dwarf Planet)', '')}
              </text>
            </g>
          );
        })}

        {solarProbes.map((probe) => {
          if (!probe.orbit) return null;
          const state = propagateKeplerOrbit(probe.orbit, days);
          const px = center + (state.positionM.x / AU_METERS / maxAu) * radiusPx;
          const pz = center + (state.positionM.z / AU_METERS / maxAu) * radiusPx;
          return (
            <g
              key={probe.id}
              style={{ cursor: 'pointer' }}
              onClick={() => {
                engageAutopilotTo(probe.id);
                toggleOrreryMap();
              }}
            >
              <rect x={px - 2.5} y={pz - 2.5} width={5} height={5} fill="#fbbf24" />
              <text x={px + 6} y={pz + 3} fontSize={8} fill="#fcd34d">
                {probe.name}
              </text>
            </g>
          );
        })}
      </svg>

      <div
        style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 11, color: '#94a3b8' }}
      >
        <Navigation size={12} color="#38bdf8" />
        <span>Click any planet, dwarf planet, or probe to engage Autopilot Warp.</span>
      </div>
    </div>
  );
}
