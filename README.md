# Cosmos Voyager

An interactive, browser-based 3D relativistic space simulator built **100% in strict TypeScript** and grounded in real astronomical catalogs, NASA JPL orbital mechanics, and General Relativity shaders.

Pilot the exploration vessel **USSV Horizon** from planetary surfaces out to nearby star systems, dive into and around **Sagittarius A\*** or **M87\***, traverse theoretical **Morris–Thorne wormholes**, inspect spinning **ATNF pulsars**, fly through **Hubble/JWST nebulae**, and visit **Andromeda (M31)**—all with real-time scientific telemetry citing every dataset.

---

## Core Features

1. **Travelling Through Space (`core/math64.ts`, `core/flight.ts`, `core/starCatalogPipeline.ts`)**
   - **64-Bit Dual-Scale Floating Origin (`UniversePos`):** Separates light-year sectors (`sectorLy`) from meter offsets (`offsetM`) so camera-relative rendering preserves sub-millimeter precision anywhere in the observable universe.
   - **50,000-Star Gaia/Hipparcos Pipeline + Proper Motion:** Named catalog stars with ICRS J2000 proper motions (`propagateStarEquatorial`) plus a 50,000-star Milky Way disk/bulge field packed off-thread via Web Workers (`Float32Array` chunks) with optional **relativistic aberration & Doppler shift** at near-light / warp speeds.
   - **6-DOF Spacecraft + Smart Speed Scaling + Autopilot Warp + Guided Tours + Target Lock:** Automatically scales maximum velocity near planetary surfaces (`m/s`), unlocks superluminal warp in deep space, projects an in-world Target Lock reticle, and includes curated multi-stop **Guided Tours**.

2. **Going On Different Planets (`core/orbits.ts`, `core/terrain.ts`, `core/quadtreeTerrain.ts`, `core/catalog/solarSystem.ts`, `core/liveCatalogs.ts`)**
   - **Real NASA JPL J2000 Keplerian Orbits:** Solves Kepler's equation ($M = E - e \sin E$) to $10^{-12}$ rad precision for all 8 planets, 5 dwarf planets (`Ceres`, `Pluto`, `Eris`, `Makemake`, `Haumea`), and 19 major moons (`Moon`, `Phobos`, `Deimos`, `Io`, `Europa`, `Ganymede`, `Callisto`, `Enceladus`, `Mimas`, `Tethys`, `Dione`, `Rhea`, `Titan`, `Iapetus`, `Miranda`, `Titania`, `Oberon`, `Triton`, `Charon`), plus confirmed exoplanets (`TRAPPIST-1e`, `Proxima Centauri b`, `Kepler-186f`, `55 Cancri e`, `HD 189733 b`, `K2-18 b`, `WASP-12 b`).
   - **Live Bulk Catalog Streaming (`core/liveCatalogs.ts`):** Runtime TAP/ADQL client querying NASA Exoplanet Archive (`pscomppars`) and ESA Gaia DR3 (`gaiadr3.gaia_source`) with graceful offline fallback, dynamically mounting streamed worlds and stars into the 3D scene and Astrogation drawer.
   - **Cube-Sphere Quadtree LOD, Landings & Rover Mode:** Off-thread Web Worker quadtree patches stream higher-detail terrain as you descend toward real-elevation landmarks (Olympus Mons, Valles Marineris, Jezero Crater, Kraken Mare, Conamara Chaos), with soft-landing contact and tangent-plane **Rover Mode (`G`)**.

3. **Going Around and Into Black Holes (`core/relativity.ts`, `engine/shaders/blackHoleShader.ts`)**
   - **Observed Parameters:** **Sagittarius A\*** ($4.297 \times 10^6\ M_\odot$, EHT/VLTI), **M87\*** ($6.5 \times 10^9\ M_\odot$ with relativistic jet), and **Cygnus X-1** ($21.2\ M_\odot$ X-ray binary with Roche-lobe plasma stream from `HDE 226868`).
   - **Relativistic GLSL Geodesic Raymarcher + Gaia Cubemap Lensing:** Bends the baked Gaia starfield cubemap around the photon sphere, renders a Doppler-beamed Keplerian accretion disk with optional **UnrealBloomPass** glow, displays live proper time & tidal $g$-force, and transitions into theoretical interior infall mode.

4. **Going Through a Wormhole (`engine/shaders/wormholeShader.ts`, `core/flight.ts`)**
   - **Morris–Thorne Traversable Bridges:** Explicitly labeled `theoretical`, refracting the distant destination starfield cubemap across a spherical throat ($r(l) = \sqrt{b_0^2 + l^2}$) and transporting the spacecraft across 26,673 ly to Sagittarius A* or 2.54 Mly to Andromeda M31.

5. **Other Space Things & Cosmic Scale (`core/catalog/spaceObjects.ts`, `core/catalog/cosmicWeb.ts`)**
   - **Pulsars, Magnetars & Quasars:** Crab Pulsar (`PSR B0531+21`), Vela Pulsar (`PSR B0833-45`), Magnetar `SGR 1806−20`, and Quasar `3C 273`.
   - **Nebulae, Galaxies & Cosmic Horizon:** Orion (`M42`), Crab (`M1`), Eagle (`M16`), Carina, Ring (`M57`), Helix, Horsehead, Veil, Tarantula, Cat's Eye, and Lagoon nebulae; **30 galaxies** spanning **Milky Way (Exterior)**, **Andromeda (`M31`/`M32`/`M110`)**, **Triangulum (`M33`)**, **LMC/SMC**, **Barnard's (`NGC 6822`)**, **M51**, **M63**, **M64**, **M81**, **M82**, **M83**, **M87**, **M101**, **M104**, **M106**, **NGC 253**, **NGC 1300**, **Centaurus A**, **Antennae**, **Stephan's Quintet**, **Mayall's Object**, **Cartwheel**, **Tadpole**, **Hoag's Object**, **IC 1101**, **GN-z11**, and **JADES-GS-z14-0**, plus **Laniakea / SDSS Cosmic Web** filaments and the **Planck 2018 Cosmic Microwave Background** sphere (`2.7255 K`).
   - **Asteroids, Comets & Live Telemetry:** `101955 Bennu`, `162173 Ryugu`, bilobed Comet `67P/Churyumov–Gerasimenko`, `JWST` at Sun–Earth L₂, `Voyager 1` at ~166 AU, orbiting **3D ISS** + live `wheretheiss.at` tracking, and **NOAA SWPC** live solar wind / Kp space weather (`core/liveTelemetry.ts`).

---

## Quick Start

```bash
npm install
npm run dev
```

Open the local Vite URL printed in your terminal (usually `http://localhost:5173`).

---

## Available Scripts

| Command                    | Description                                                    |
| :------------------------- | :------------------------------------------------------------- |
| `npm run dev`              | Start Vite development server                                  |
| `npm run build`            | Run TypeScript check (`tsc --noEmit`) + production Vite bundle |
| `npm run preview`          | Preview production bundle locally                              |
| `npm run typecheck`        | Strict TypeScript check across `src`, `scripts`, and `tests`   |
| `npm run lint`             | Run ESLint (`strictTypeChecked`)                               |
| `npm run format:check`     | Verify Prettier formatting                                     |
| `npm test`                 | Run Vitest unit & component tests                              |
| `npm run test:coverage`    | Run tests with V8 code coverage report                         |
| `npm run validate:catalog` | Verify astronomical bounds, units, and citations via `tsx`     |
| `npm run build:stars`      | Pack and verify 60,000-star `Float32Array` Gaia chunks         |

---

## Documentation Index

- [Architecture Guide](docs/ARCHITECTURE.md) — Layer separation, 64-bit floating origin, render projection, and state flow
- [Physics & Real Data Reference](docs/PHYSICS_AND_DATA.md) — Equations, epistemic boundaries (`observed` / `simulated` / `theoretical`), and dataset citations
- [Flight Controls & UX Guide](docs/CONTROLS_AND_UX.md) — Keyboard/mouse controls, camera modes, black hole & wormhole traversal
- [Contributing Guide](CONTRIBUTING.md) — Husky hooks, CI checks, and how to extend the catalogs
