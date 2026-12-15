# Architecture Guide

Cosmos Voyager is structured as four strictly decoupled TypeScript layers so physics, catalogs, GPU rendering, and UI can be tested independently and maintained cleanly.

## Directory Layout

```text
src/
├── core/                  # Pure TypeScript physics, math, catalogs (0 DOM / Three.js imports)
│   ├── constants.ts       # SI/IAU physical constants, formatting, Planckian RGB
│   ├── math64.ts          # 64-bit Vec3 & dual-scale UniversePos (sectorLy + offsetM)
│   ├── coordinates.ts     # ICRS/J2000 <-> Cartesian, Gaia parallax, Galactic <-> Equatorial
│   ├── orbits.ts          # Newton-Raphson Keplerian orbital propagator
│   ├── relativity.ts      # Schwarzschild/Kerr radii, ISCO, time dilation, Doppler, Morris–Thorne
│   ├── terrain.ts         # Deterministic 3D spherical fBm + real landmark topography
│   ├── quadtreeTerrain.ts # Cube-Sphere Quadtree LOD node selection & patch mesh generator
│   ├── starCatalogPipeline.ts # Pure TS Float32Array binary star packer & proper motion
│   ├── tours.ts           # Curated multi-stop Guided Tours with narration
│   ├── flight.ts          # 6-DOF quaternion flight, autopilot, surface rover, black hole & wormhole states
│   ├── liveTelemetry.ts   # Optional ISS & NOAA SWPC space weather clients with fallback
│   └── catalog/           # Typed real-data catalogs (stars, planets/moons, black holes, cosmic web/CMB)
├── engine/                # Three.js WebGL2 renderer, Web Worker & procedural Web Audio
│   ├── projection.ts      # Parallax-preserving render-space shell compression + NDC reticle projection
│   ├── planetBuilder.ts   # Displaced icosphere terrain + Quadtree patches + atmosphere + rings
│   ├── spaceObjectsBuilder.ts # 50k starfield, 3D cockpit, pulsars, magnetars, quasars, comets, cosmic web, CMB
│   ├── workerClient.ts    # Off-thread Web Worker client with synchronous test fallback
│   ├── workers/           # Module Web Worker (cosmosWorker.ts) for terrain & star chunks
│   ├── audio.ts           # Procedural Web Audio API synthesizer
│   ├── SpaceEngine.ts     # Main 60 FPS floating-origin scene orchestrator + UnrealBloomPass + CubeCamera
│   └── shaders/           # Typed GLSL shader modules (black hole, wormhole, planets)
├── state/
│   └── useVoyagerStore.ts # Zustand bridge (throttled telemetry & UI commands)
└── ui/                    # React glass-cockpit HUD components
    ├── SpaceCanvas.tsx
    ├── NavigationDrawer.tsx
    ├── ScienceInspector.tsx
    └── FlightHud.tsx
```

## Key Engineering Decisions

### 1. Eliminating Space Jitter (`UniversePos` + Floating Origin)

Standard 32-bit GPU floats lose meter-level precision beyond ~$10^4\text{ m}$. Even 64-bit floats lose millimeter precision at $10^{23}\text{ m}$.

- Every object and the player's ship stores a `UniversePos = { sectorLy: Vec3, offsetM: Vec3 }`.
- `normalizeUniversePos` folds any `|offsetM| >= 0.01 ly` into `sectorLy`.
- `relativeMeters(target, shipPos)` subtracts `sectorLy` _before_ multiplying by `LIGHT_YEAR_METERS`, keeping local differences exact to sub-millimeters even 100,000 light-years from Sol.
- `SpaceEngine` keeps the camera near `(0, 0, 0)` and shifts all objects around the ship each frame using pre-allocated scratch vectors (`zero per-frame GC`).

### 2. Render-Space Shell Compression (`projection.ts`)

`logarithmicDepthBuffer: true` handles huge depth ratios, while `projectRelativeToRenderSpace` smoothly compresses distances beyond $10^{11}\text{ m}$ into `[1e11, 5e11)` m and scales each object's visual radius by `compressedDist / realDistanceM`. This preserves exact 3D direction, exact angular diameter, and smooth approach transitions from 53.5 Mly down to 10 meters.

### 3. Decoupled 60 FPS Render Loop vs. React HUD

`SpaceEngine` runs inside `requestAnimationFrame` and pushes a `TelemetrySnapshot` to `useVoyagerStore` at ~12 Hz (`0.08 s` interval), preventing React DOM reconciliations from stuttering 3D flight.
