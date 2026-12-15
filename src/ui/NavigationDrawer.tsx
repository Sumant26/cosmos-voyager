import { useMemo, useState } from 'react';
import { Award, CloudDownload, Compass, Home, Navigation, Play, X } from 'lucide-react';
import type { DestinationCategory } from '../core/catalog/types';
import { GUIDED_TOURS } from '../core/tours';
import { useVoyagerStore } from '../state/useVoyagerStore';

type FilterGroup = 'all' | 'planets' | 'relativity' | 'deep_space' | 'tours' | 'log';

const FILTER_GROUPS: { readonly id: FilterGroup; readonly label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'planets', label: 'Worlds' },
  { id: 'relativity', label: 'Black Holes & Wormholes' },
  { id: 'deep_space', label: 'Space & Galaxies' },
  { id: 'tours', label: 'Guided Tours' },
  { id: 'log', label: 'Field Log' },
];

function matchesGroup(category: DestinationCategory, group: FilterGroup): boolean {
  if (group === 'all') return true;
  if (group === 'tours' || group === 'log') return false;
  if (group === 'planets') {
    return (
      category === 'planet' ||
      category === 'dwarf_planet' ||
      category === 'moon' ||
      category === 'exoplanet' ||
      category === 'star'
    );
  }
  if (group === 'relativity') {
    return category === 'blackhole' || category === 'wormhole';
  }
  return (
    category === 'pulsar' ||
    category === 'magnetar' ||
    category === 'quasar' ||
    category === 'nebula' ||
    category === 'cluster' ||
    category === 'asteroid' ||
    category === 'comet' ||
    category === 'spacecraft' ||
    category === 'galaxy' ||
    category === 'cosmic_web' ||
    category === 'cmb'
  );
}

export function NavigationDrawer() {
  const destinations = useVoyagerStore((s) => s.destinations);
  const selectedTargetId = useVoyagerStore((s) => s.selectedTargetId);
  const engageAutopilotTo = useVoyagerStore((s) => s.engageAutopilotTo);
  const triggerResetToEarth = useVoyagerStore((s) => s.triggerResetToEarth);
  const toggleNavDrawer = useVoyagerStore((s) => s.toggleNavDrawer);
  const activeTourId = useVoyagerStore((s) => s.activeTourId);
  const startTour = useVoyagerStore((s) => s.startTour);
  const discoveries = useVoyagerStore((s) => s.discoveries);
  const streamingCatalogs = useVoyagerStore((s) => s.streamingCatalogs);
  const catalogStreamStatus = useVoyagerStore((s) => s.catalogStreamStatus);
  const streamLiveCatalogs = useVoyagerStore((s) => s.streamLiveCatalogs);

  const [query, setQuery] = useState('');
  const [group, setGroup] = useState<FilterGroup>('all');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return destinations.filter((d) => {
      if (!matchesGroup(d.category, group)) return false;
      if (!q) return true;
      return d.name.toLowerCase().includes(q) || d.subtitle.toLowerCase().includes(q);
    });
  }, [destinations, group, query]);

  return (
    <aside className="hud-panel hud-drawer" aria-label="Astrogation Computer">
      <div className="hud-drawer-header">
        <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <Compass size={14} /> Astrogation
        </span>
        <div style={{ display: 'flex', gap: 4 }}>
          <button
            type="button"
            className="hud-btn"
            onClick={triggerResetToEarth}
            title="Return to Earth Orbit"
          >
            <Home size={12} /> Earth
          </button>
          <button
            type="button"
            className="hud-btn"
            onClick={toggleNavDrawer}
            aria-label="Close navigation"
          >
            <X size={12} />
          </button>
        </div>
      </div>

      <input
        type="text"
        className="hud-input"
        placeholder="Search Mars, Sgr A*, Wormhole, JWST..."
        value={query}
        onChange={(e) => {
          setQuery(e.target.value);
        }}
        aria-label="Search destinations"
      />

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
        {FILTER_GROUPS.map((fg) => (
          <button
            key={fg.id}
            type="button"
            className={`hud-btn ${group === fg.id ? 'hud-btn-active' : ''}`}
            onClick={() => {
              setGroup(fg.id);
            }}
          >
            {fg.label}
          </button>
        ))}
      </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
        <button
          type="button"
          className="hud-btn"
          disabled={streamingCatalogs}
          onClick={() => {
            void streamLiveCatalogs();
          }}
        >
          <CloudDownload size={12} />{' '}
          {streamingCatalogs ? 'Streaming Catalogs...' : 'Stream NASA / Gaia'}
        </button>
        {catalogStreamStatus && (
          <span
            className="hud-sub"
            style={{ fontSize: 11, color: '#f3d58d' }}
            data-testid="catalog-stream-status"
          >
            {catalogStreamStatus}
          </span>
        )}
      </div>

      <div className="hud-scroll">
        {group === 'log' ? (
          discoveries.length === 0 ? (
            <div style={{ fontSize: 12, color: '#94a3b8', padding: 8 }}>
              No discoveries logged yet. Fly close to worlds, landmarks, pulsars, or black holes!
            </div>
          ) : (
            discoveries.map((entry) => (
              <div key={entry.id} className="dest-card" style={{ cursor: 'default' }}>
                <div
                  style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}
                >
                  <span style={{ fontWeight: 600, fontSize: 12, display: 'flex', gap: 5 }}>
                    <Award size={13} color="#f3d58d" /> {entry.label}
                  </span>
                  <span className="badge badge-observed">{entry.kind}</span>
                </div>
                <span style={{ fontSize: 10, color: '#94a3b8' }}>{entry.discoveredAtIso}</span>
              </div>
            ))
          )
        ) : group === 'tours' ? (
          GUIDED_TOURS.map((tour) => (
            <button
              key={tour.id}
              type="button"
              className={`dest-card ${activeTourId === tour.id ? 'dest-card-selected' : ''}`}
              onClick={() => {
                startTour(tour.id);
              }}
            >
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 6,
                }}
              >
                <span style={{ fontWeight: 600, fontSize: 12 }}>{tour.name}</span>
                <span className="badge badge-observed">{tour.stops.length} stops</span>
              </div>
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  fontSize: 11,
                  color: '#94a3b8',
                }}
              >
                <span>{tour.subtitle}</span>
                <Play size={11} color="#f3d58d" />
              </div>
            </button>
          ))
        ) : (
          <>
            {filtered.map((dest) => {
              const isSelected = dest.id === selectedTargetId;
              return (
                <button
                  key={dest.id}
                  type="button"
                  className={`dest-card ${isSelected ? 'dest-card-selected' : ''}`}
                  onClick={() => {
                    engageAutopilotTo(dest.id);
                  }}
                >
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: 6,
                    }}
                  >
                    <span style={{ fontWeight: 600, fontSize: 12 }}>{dest.name}</span>
                    <span className={`badge badge-${dest.epistemicStatus}`}>
                      {dest.epistemicStatus}
                    </span>
                  </div>
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      fontSize: 11,
                      color: '#94a3b8',
                    }}
                  >
                    <span>{dest.subtitle}</span>
                    <Navigation size={11} color="#38bdf8" />
                  </div>
                </button>
              );
            })}
            {filtered.length === 0 && (
              <div style={{ fontSize: 12, color: '#94a3b8', padding: 8 }}>
                No matching celestial targets.
              </div>
            )}
          </>
        )}
      </div>
    </aside>
  );
}
