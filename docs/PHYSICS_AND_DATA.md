# Physics & Real Data Reference

Cosmos Voyager enforces a strict epistemic boundary on every object and phenomenon:

- **`observed`**: Parameters directly measured by telescopes, spacecraft, or ephemerides.
- **`simulated`**: Physical simulations constrained by observed mass, radius, temperature, or composition.
- **`theoretical`**: General Relativity solutions where no direct observation exists (black hole interiors, traversable wormholes).

---

## Coordinate Systems & Units

- **Canonical Frame:** ICRS / J2000 Equatorial mapped to right-handed Y-up scene space (`equatorialToCartesian` in `src/core/coordinates.ts`).
- **Julian Epoch:** J2000.0 (`2000-01-01T12:00:00Z`, JD `2451545.0`).
- **Gaia Parallax:** $d_{\text{pc}} = 1000 / \varpi_{\text{mas}}$, converted via IAU 2015 parsec (`3.261563777 ly`).

---

## Keplerian Orbital Mechanics (`src/core/orbits.ts`)

Planet positions are propagated from NASA JPL J2000 elements $(a, e, i, \Omega, \omega, M_0, T)$ by solving Kepler's equation:

$$M = E - e \sin E$$

via Newton–Raphson iteration to $10^{-12}\text{ rad}$ tolerance, transforming perifocal position & velocity into 3D ecliptic-aligned coordinates.

---

## General & Special Relativity (`src/core/relativity.ts`)

| Quantity                    | Formula                                                 | Usage                                                    |
| :-------------------------- | :------------------------------------------------------ | :------------------------------------------------------- |
| Schwarzschild Radius        | $r_s = \frac{2GM}{c^2}$                                 | Event horizon scale for raymarching & phase detection    |
| Kerr Horizon                | $r_+ = \frac{GM}{c^2}\left(1 + \sqrt{1 - a_*^2}\right)$ | Spinning black hole horizon                              |
| Photon Sphere               | $r_{\text{ph}} = 1.5\,r_s$                              | Unstable circular photon orbit / Einstein ring           |
| Gravitational Time Dilation | $\frac{d\tau}{dt} = \sqrt{1 - \frac{r_s}{r}}$           | HUD proper-time readout                                  |
| Lorentz Factor              | $\gamma = \left(1 - \frac{v^2}{c^2}\right)^{-1/2}$      | Special relativistic kinematic dilation                  |
| Relativistic Doppler        | $D = \frac{1}{\gamma (1 - \beta \cos\theta)}$           | Accretion disk approaching/receding beaming              |
| Tidal Acceleration          | $\Delta g = \frac{2GML}{r^3}$                           | Spaghettification telemetry ($g$-gradient across 2 m)    |
| Morris–Thorne Wormhole      | $r(l) = \sqrt{b_0^2 + l^2}$                             | Traversable throat geometry connecting two real catalogs |

---

## Real Datasets Cited

1. **ESA Gaia DR3 & Hipparcos Catalog** — Star RA, Dec, distance, spectral type, effective temperature.
2. **NASA JPL Solar System Dynamics & Planetary Fact Sheet** — J2000 orbital elements, radii, masses, gravity, atmospheres for all 8 planets, 5 dwarf planets (`Ceres`, `Pluto`, `Eris`, `Makemake`, `Haumea`), and 19 major moons (`Moon`, `Phobos`, `Deimos`, `Io`, `Europa`, `Ganymede`, `Callisto`, `Enceladus`, `Mimas`, `Tethys`, `Dione`, `Rhea`, `Titan`, `Iapetus`, `Miranda`, `Titania`, `Oberon`, `Triton`, `Charon`).
3. **NASA MGS MOLA & LRO LOLA DEMs** — Mars (`-8.2 km` to `+21.2 km`) and Moon (`-9.1 km` to `+10.8 km`) elevation spans & real landmarks.
4. **Event Horizon Telescope (EHT) & VLTI GRAVITY** — Sagittarius A\* ($4.297 \times 10^6\ M_\odot$), M87\* ($6.5 \times 10^9\ M_\odot$).
5. **VLBA / Science (2021)** — Cygnus X-1 ($21.2\ M_\odot$, spin $0.99$, HDE 226868 binary).
6. **NASA Exoplanet Archive & ESA Gaia DR3 TAP (`core/liveCatalogs.ts`)** — `TRAPPIST-1e`, `Proxima Centauri b`, `Kepler-186f`, `55 Cancri e`, `HD 189733 b`, `K2-18 b`, `WASP-12 b`, plus runtime ADQL/TAP bulk streaming from `pscomppars` and `gaiadr3.gaia_source` with offline fallback.
7. **ATNF Pulsar Catalogue** — Crab Pulsar (`PSR B0531+21`, 30.2 Hz), Vela Pulsar (`PSR B0833-45`, 11.2 Hz), PSR J1748-2446ad (716 Hz).
8. **NASA / ESA / JAXA / IPAC NED** — Bennu, Ryugu, Vesta, Pallas, Psyche, Eros, Itokawa, Arrokoth, Comets 67P, 1P/Halley, Hale–Bopp, NEOWISE, 2I/Borisov, 1I/'Oumuamua, HST, JWST, Voyager 1 & 2, New Horizons, Parker Solar Probe; Orion M42, Crab M1, Eagle M16, Carina, Ring M57, Helix, Horsehead, Veil, Tarantula, Cat's Eye, Lagoon nebulae; Pleiades M45 & Omega Centauri; Milky Way (Exterior View), Andromeda M31, M32, M110, Triangulum M33, LMC/SMC, Barnard's Galaxy NGC 6822, Bode's Galaxy M81, Whirlpool M51, Sunflower M63, Black Eye M64, Southern Pinwheel M83, M87 Virgo A, Sombrero M104, Pinwheel M101, M106, Sculptor NGC 253, NGC 1300, Centaurus A, Cigar M82, Antennae Galaxies, Stephan's Quintet, Mayall's Object, Cartwheel Galaxy, Tadpole Galaxy, Hoag's Object, IC 1101, GN-z11, JADES-GS-z14-0, TON 618, Phoenix A\*.
9. **SDSS / 2MASS / Cosmicflows-3 / ESA Planck 2018** — Laniakea & Virgo/Coma/Shapley supercluster cosmic web filaments and the 2.7255 K CMB horizon sphere.
10. **wheretheiss.at & NOAA SWPC APIs (optional runtime)** — Live ISS orbit and live solar wind plasma / Kp geomagnetic index with offline fallback.
