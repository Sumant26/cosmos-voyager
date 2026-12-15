import { AU_METERS, SOLAR_MASS_KG } from '../constants';
import { equatorialToCartesian } from '../coordinates';
import { universePosFromLy, universePosFromMeters } from '../math64';
import type { BlackHoleRecord, WormholeRecord } from './types';

/**
 * Real observed black holes (EHT / VLTI GRAVITY / Chandra) placed at their true
 * ICRS J2000 coordinates and distances.
 */
export const BLACK_HOLE_CATALOG: readonly BlackHoleRecord[] = [
  {
    id: 'sagittarius-a-star',
    name: 'Sagittarius A* (Sgr A*)',
    // ICRS: RA 17h 45m 40.04s (266.4168 deg), Dec -29d 00m 28.1s (-29.0078 deg), 8.178 kpc (~26,673 ly)
    universePos: universePosFromLy(equatorialToCartesian(266.4168, -29.0078, 26_673)),
    massKg: 4.297e6 * SOLAR_MASS_KG,
    spinDimensionless: 0.9,
    distanceFromEarthLy: 26_673,
    inclinationDeg: 22,
    accretionDiskInnerRg: 3.0,
    accretionDiskOuterRg: 18.0,
    accretionTempK: 9_500,
    hasRelativisticJet: false,
    reference: {
      dataset: 'Event Horizon Telescope (2022) & VLTI GRAVITY Collaboration',
      sourceUrl: 'https://eventhorizontelescope.org/sagittarius-a-star',
      epistemicStatus: 'observed',
      notes:
        'Mass (4.297M solar masses) & distance (26.67 kly) observed; interior event-horizon physics is theoretical General Relativity.',
    },
    summary:
      'Supermassive black hole at the Milky Way galactic center. Surrounded by magnetically arrested hot plasma and S-star orbits.',
  },
  {
    id: 'm87-star',
    name: 'M87* (Powehi)',
    // ICRS: RA 12h 30m 49.42s (187.7059 deg), Dec +12d 23m 28.0s (+12.3911 deg), 53.5 Mly
    universePos: universePosFromLy(equatorialToCartesian(187.7059, 12.3911, 53_500_000)),
    massKg: 6.5e9 * SOLAR_MASS_KG,
    spinDimensionless: 0.92,
    distanceFromEarthLy: 53_500_000,
    inclinationDeg: 17,
    accretionDiskInnerRg: 2.6,
    accretionDiskOuterRg: 16.0,
    accretionTempK: 7_200,
    hasRelativisticJet: true,
    reference: {
      dataset: 'Event Horizon Telescope Collaboration (M87* 2019/2023)',
      sourceUrl: 'https://eventhorizontelescope.org/M87',
      epistemicStatus: 'observed',
      notes:
        'First black hole ever directly imaged. Features a 5,000-light-year relativistic plasma jet.',
    },
    summary:
      'Gargantuan 6.5-billion-solar-mass black hole at the core of elliptical galaxy Messier 87, launching a relativistic jet.',
  },
  {
    id: 'cygnus-x1',
    name: 'Cygnus X-1',
    // ICRS: RA 19h 58m 21.68s (299.5903 deg), Dec +35d 12m 05.8s (+35.2016 deg), 7,200 ly
    universePos: universePosFromLy(equatorialToCartesian(299.5903, 35.2016, 7_200)),
    massKg: 21.2 * SOLAR_MASS_KG,
    spinDimensionless: 0.99,
    distanceFromEarthLy: 7_200,
    inclinationDeg: 27.5,
    accretionDiskInnerRg: 1.5,
    accretionDiskOuterRg: 24.0,
    accretionTempK: 28_000,
    hasRelativisticJet: true,
    companionStar: 'HDE 226868 (O9.7Iab Blue Supergiant)',
    reference: {
      dataset: 'VLBA Parallax & Miller-Jones et al. (Science 2021)',
      sourceUrl: 'https://www.science.org/doi/10.1126/science.abb3363',
      epistemicStatus: 'observed',
      notes:
        'Rapidly spinning stellar-mass black hole accreting solar wind from blue supergiant HDE 226868.',
    },
    summary:
      'Nearest well-confirmed stellar-mass X-ray binary black hole (21.2 M☉), feeding off a massive blue supergiant.',
  },
  {
    id: 'ton-618',
    name: 'TON 618 (Ultramassive Black Hole)',
    universePos: universePosFromLy(equatorialToCartesian(187.1054, 31.3858, 18_200_000_000)),
    massKg: 4.07e10 * SOLAR_MASS_KG,
    spinDimensionless: 0.94,
    distanceFromEarthLy: 18_200_000_000,
    inclinationDeg: 35,
    accretionDiskInnerRg: 2.2,
    accretionDiskOuterRg: 14.0,
    accretionTempK: 14_000,
    hasRelativisticJet: true,
    reference: {
      dataset: 'SDSS / Shemmer et al. / Ge et al. (2019) Hyperluminous Quasar',
      sourceUrl: 'https://ned.ipac.caltech.edu/',
      epistemicStatus: 'observed',
      notes:
        'Comoving distance ~18.2 Gly (z = 2.219); Schwarzschild diameter spans ~40 Solar Systems.',
    },
    summary:
      'One of the most massive black holes ever discovered (~40.7 billion M☉), powering a blinding quasar.',
  },
  {
    id: 'phoenix-a',
    name: 'Phoenix A* (Phoenix Cluster Core)',
    universePos: universePosFromLy(equatorialToCartesian(356.183, -42.7202, 8_500_000_000)),
    massKg: 1.0e11 * SOLAR_MASS_KG,
    spinDimensionless: 0.9,
    distanceFromEarthLy: 8_500_000_000,
    inclinationDeg: 28,
    accretionDiskInnerRg: 2.4,
    accretionDiskOuterRg: 15.0,
    accretionTempK: 11_000,
    hasRelativisticJet: true,
    reference: {
      dataset: 'Chandra / Hubble / SPT-CL J2344−4243 BCG Study',
      sourceUrl: 'https://chandra.harvard.edu/',
      epistemicStatus: 'observed',
      notes:
        'Estimated ~100 billion M☉ central black hole inside the starbursting Phoenix Cluster BCG.',
    },
    summary:
      'Gargantuan ~100 billion solar-mass central black hole at the heart of the Phoenix Galaxy Cluster.',
  },
];

/**
 * Traversable Morris–Thorne Wormholes.
 * Explicitly labeled theoretical: general relativity solutions connecting two real observed regions.
 */
export const WORMHOLE_CATALOG: readonly WormholeRecord[] = [
  {
    id: 'wormhole-galactic-core',
    name: 'Einstein–Rosen / Morris–Thorne Bridge Alpha',
    // Anchored at 14 AU out in the outer Solar System for quick manual/autopilot transit
    entrancePos: universePosFromMeters({
      x: 14 * AU_METERS,
      y: 0.8 * AU_METERS,
      z: -4 * AU_METERS,
    }),
    // Exits 0.008 ly outside Sagittarius A*
    exitPos: universePosFromLy(equatorialToCartesian(266.4168, -29.0078, 26_672.985)),
    throatRadiusM: 45_000_000,
    entranceLabel: 'Outer Solar System (14.6 AU)',
    destinationLabel: 'Sagittarius A* Perimeter (26,673 ly)',
    reference: {
      dataset: 'Morris–Thorne Traversable Wormhole Metric (1988) + Gaia/EHT Endpoints',
      epistemicStatus: 'theoretical',
      notes:
        'Wormholes have not been observed; throat geometry follows r(l) = sqrt(b₀² + l²) connecting two real catalog coordinates.',
    },
    summary:
      'Theoretical traversable spacetime throat bending light from the Galactic Center right into the outer Solar System.',
  },
  {
    id: 'wormhole-andromeda',
    name: 'Morris–Thorne Bridge Beta (Extragalactic)',
    entrancePos: universePosFromMeters({
      x: -22 * AU_METERS,
      y: -1.5 * AU_METERS,
      z: 10 * AU_METERS,
    }),
    exitPos: universePosFromLy(equatorialToCartesian(10.6847, 41.2687, 2_536_950)),
    throatRadiusM: 60_000_000,
    entranceLabel: 'Kuiper Corridor (24.2 AU)',
    destinationLabel: 'Andromeda Galaxy M31 Approach (2.54 Mly)',
    reference: {
      dataset: 'Morris–Thorne Metric + IPAC Extragalactic M31 Coordinates',
      epistemicStatus: 'theoretical',
      notes:
        'Theoretical shortcut portal linking the Kuiper Belt directly to the outer disk of Andromeda (M31).',
    },
    summary:
      'Extragalactic traversable wormhole aperture refracting the spiral disk of M31 2.54 million light-years away.',
  },
];
