import { AU_METERS, EARTH_MASS_KG, EARTH_RADIUS_M, SOLAR_MASS_KG } from '../constants';
import { equatorialToCartesian } from '../coordinates';
import { universePosFromLy, universePosFromMeters } from '../math64';
import type { PlanetRecord, SpaceObjectRecord } from './types';

/**
 * Confirmed Exoplanets from the NASA Exoplanet Archive.
 * Orbital/mass/radius values are observed; surface topography is physically simulated.
 */
export const EXOPLANET_CATALOG: readonly PlanetRecord[] = [
  {
    id: 'trappist-1e',
    name: 'TRAPPIST-1e',
    category: 'exoplanet',
    parentId: 'trappist-1-star',
    radiusM: 0.92 * EARTH_RADIUS_M,
    massKg: 0.692 * EARTH_MASS_KG,
    axialTiltDeg: 0.2,
    rotationPeriodHours: 146.4, // tidally locked 6.10 days
    surfaceGravityMs2: 8.01,
    meanTempK: 251,
    minElevationM: -6_500,
    maxElevationM: 7_200,
    seed: 910,
    isGasGiant: false,
    anchorUniversePos: universePosFromLy(equatorialToCartesian(346.6223, -5.0414, 40.66)),
    atmosphere: {
      present: true,
      surfacePressureAtm: 1.1,
      scaleHeightM: 9_200,
      scatterColor: [0.88, 0.42, 0.32],
      hazeColor: [0.95, 0.56, 0.42],
      composition: 'Simulated N₂ / CO₂ / H₂O vapor habitable-zone envelope',
    },
    palette: {
      lowColor: [0.22, 0.26, 0.22],
      midColor: [0.44, 0.36, 0.3],
      highColor: [0.68, 0.55, 0.48],
      polarColor: [0.9, 0.92, 0.95],
      oceanColor: [0.06, 0.16, 0.28],
      oceanLevelM: -500,
    },
    landmarks: [
      {
        name: 'Substellar Warm Sea',
        latDeg: 0,
        lonDeg: 0,
        elevationM: -3_500,
        radiusDeg: 32,
        kind: 'basin',
        description:
          'Simulated permanent day-side ocean basin facing ultra-cool dwarf star TRAPPIST-1.',
      },
    ],
    reference: {
      dataset: 'NASA Exoplanet Archive (Agol et al. 2021)',
      sourceUrl: 'https://exoplanetarchive.ipac.caltech.edu/',
      epistemicStatus: 'simulated',
      notes:
        'Mass (0.69 M⊕), radius (0.92 R⊕), 6.1d orbit & 40.66 ly position are observed; surface terrain/atmosphere are simulated.',
    },
    summary:
      'Earth-sized rocky exoplanet orbiting in the habitable zone of ultra-cool M8V red dwarf TRAPPIST-1.',
  },
  {
    id: 'proxima-b',
    name: 'Proxima Centauri b',
    category: 'exoplanet',
    parentId: 'proxima-centauri',
    radiusM: 1.07 * EARTH_RADIUS_M,
    massKg: 1.07 * EARTH_MASS_KG,
    axialTiltDeg: 1.5,
    rotationPeriodHours: 268.4, // 11.186 days tidally locked
    surfaceGravityMs2: 9.2,
    meanTempK: 234,
    minElevationM: -7_000,
    maxElevationM: 9_800,
    seed: 911,
    isGasGiant: false,
    anchorUniversePos: universePosFromLy(equatorialToCartesian(217.4289, -62.6795, 4.2465)),
    atmosphere: {
      present: true,
      surfacePressureAtm: 0.85,
      scaleHeightM: 8_800,
      scatterColor: [0.76, 0.36, 0.26],
      hazeColor: [0.9, 0.52, 0.38],
      composition: 'Hypothesized rocky exoplanet atmosphere under M-dwarf flare flux',
    },
    palette: {
      lowColor: [0.28, 0.2, 0.18],
      midColor: [0.5, 0.36, 0.3],
      highColor: [0.74, 0.62, 0.56],
      polarColor: [0.9, 0.9, 0.94],
      oceanColor: [0.09, 0.16, 0.24],
      oceanLevelM: -1_200,
    },
    landmarks: [
      {
        name: 'Terminator Twilight Ridge',
        latDeg: 4,
        lonDeg: 90,
        elevationM: 7_400,
        radiusDeg: 14,
        kind: 'mountain',
        description: 'Simulated mountain range along the permanent day/night twilight belt.',
      },
    ],
    reference: {
      dataset: 'NASA Exoplanet Archive / ESPRESSO (Suárez Mascareño et al. 2020)',
      sourceUrl: 'https://exoplanetarchive.ipac.caltech.edu/',
      epistemicStatus: 'simulated',
      notes:
        'Closest known exoplanet (4.25 ly). Mass/orbit observed via radial velocity; surface appearance is simulated.',
    },
    summary:
      'Nearest known exoplanet to Earth, orbiting Proxima Centauri every 11.2 days inside its temperate zone.',
  },
  {
    id: 'kepler-186f',
    name: 'Kepler-186f',
    category: 'exoplanet',
    parentId: 'kepler-186',
    radiusM: 1.17 * EARTH_RADIUS_M,
    massKg: 1.44 * EARTH_MASS_KG,
    axialTiltDeg: 2.0,
    rotationPeriodHours: 480,
    surfaceGravityMs2: 10.3,
    meanTempK: 188,
    minElevationM: -5_000,
    maxElevationM: 8_400,
    seed: 912,
    isGasGiant: false,
    anchorUniversePos: universePosFromLy(equatorialToCartesian(298.6527, 43.955, 579)),
    atmosphere: {
      present: true,
      surfacePressureAtm: 1.8,
      scaleHeightM: 9_000,
      scatterColor: [0.82, 0.48, 0.34],
      hazeColor: [0.92, 0.62, 0.44],
      composition: 'Simulated CO₂ / N₂ habitable-zone envelope around M1V dwarf',
    },
    palette: {
      lowColor: [0.36, 0.24, 0.2],
      midColor: [0.54, 0.36, 0.28],
      highColor: [0.78, 0.68, 0.64],
      polarColor: [0.92, 0.94, 0.98],
      oceanColor: [0.08, 0.18, 0.28],
      oceanLevelM: -700,
    },
    landmarks: [],
    reference: {
      dataset: 'NASA Exoplanet Archive (Quintana et al. 2014)',
      sourceUrl: 'https://exoplanetarchive.ipac.caltech.edu/',
      epistemicStatus: 'simulated',
      notes:
        'First validated Earth-sized planet in a star’s habitable zone (129.9-day orbit, 579 ly).',
    },
    summary:
      'First Earth-sized exoplanet discovered in the habitable zone of another star (579 ly).',
  },
  {
    id: '55-cancri-e',
    name: '55 Cancri e (Janssen)',
    category: 'exoplanet',
    parentId: '55-cancri',
    radiusM: 1.875 * EARTH_RADIUS_M,
    massKg: 7.99 * EARTH_MASS_KG,
    axialTiltDeg: 0.5,
    rotationPeriodHours: 17.67,
    surfaceGravityMs2: 22.3,
    meanTempK: 2_300,
    minElevationM: -4_000,
    maxElevationM: 4_500,
    seed: 913,
    isGasGiant: false,
    anchorUniversePos: universePosFromLy(equatorialToCartesian(133.1492, 28.3308, 41.06)),
    atmosphere: {
      present: true,
      surfacePressureAtm: 1.4,
      scaleHeightM: 6_500,
      scatterColor: [1.0, 0.42, 0.14],
      hazeColor: [1.0, 0.62, 0.24],
      composition: 'JWST-indicated CO₂/CO silicate vapor above global magma ocean',
    },
    palette: {
      lowColor: [0.98, 0.36, 0.08],
      midColor: [0.32, 0.12, 0.1],
      highColor: [0.2, 0.16, 0.18],
      polarColor: [0.42, 0.22, 0.16],
      oceanColor: [1.0, 0.44, 0.06],
      oceanLevelM: -400,
    },
    landmarks: [],
    reference: {
      dataset: 'NASA Exoplanet Archive / JWST NIRCam & MIRI (Hu et al. 2024)',
      sourceUrl: 'https://exoplanetarchive.ipac.caltech.edu/',
      epistemicStatus: 'simulated',
      notes: 'Ultra-short-period (17.7 hr) rocky super-Earth glowing with molten magma oceans.',
    },
    summary:
      'Scorching lava super-Earth orbiting its Sun-like star every 17.7 hours just 41 ly away.',
  },
  {
    id: 'hd-189733b',
    name: 'HD 189733 b (Cobalt Gas Giant)',
    category: 'exoplanet',
    parentId: 'sol',
    radiusM: 1.138 * 71_492_000,
    massKg: 1.162 * 1.898e27,
    axialTiltDeg: 0,
    rotationPeriodHours: 53.25,
    surfaceGravityMs2: 22.0,
    meanTempK: 1_200,
    minElevationM: 0,
    maxElevationM: 0,
    seed: 914,
    isGasGiant: true,
    anchorUniversePos: universePosFromLy(equatorialToCartesian(300.1821, 22.7109, 64.5)),
    atmosphere: {
      present: true,
      surfacePressureAtm: 1000,
      scaleHeightM: 180_000,
      scatterColor: [0.16, 0.45, 0.96],
      hazeColor: [0.32, 0.62, 1.0],
      composition: 'H₂/He with 8,700 km/h winds & condensing silicate glass clouds',
    },
    palette: {
      lowColor: [0.09, 0.24, 0.62],
      midColor: [0.16, 0.44, 0.9],
      highColor: [0.38, 0.66, 0.98],
      polarColor: [0.22, 0.5, 0.92],
      bandColors: [
        [0.14, 0.4, 0.88],
        [0.08, 0.26, 0.68],
        [0.3, 0.58, 0.98],
      ],
    },
    landmarks: [],
    reference: {
      dataset: 'NASA Exoplanet Archive / Hubble STIS & JWST (64.5 ly)',
      epistemicStatus: 'simulated',
      notes: 'Deep azure hot Jupiter measured by Hubble polarization & JWST H₂S detection.',
    },
    summary:
      'Cobalt-blue hot Jupiter swept by 8,700 km/h supersonic winds and sideways glass rain.',
  },
  {
    id: 'k2-18b',
    name: 'K2-18 b (Hycean Sub-Neptune)',
    category: 'exoplanet',
    parentId: 'sol',
    radiusM: 2.61 * EARTH_RADIUS_M,
    massKg: 8.63 * EARTH_MASS_KG,
    axialTiltDeg: 1.0,
    rotationPeriodHours: 790,
    surfaceGravityMs2: 12.4,
    meanTempK: 265,
    minElevationM: -8_000,
    maxElevationM: 1_500,
    seed: 915,
    isGasGiant: false,
    anchorUniversePos: universePosFromLy(equatorialToCartesian(172.5605, 7.5884, 124)),
    atmosphere: {
      present: true,
      surfacePressureAtm: 12,
      scaleHeightM: 28_000,
      scatterColor: [0.28, 0.68, 0.88],
      hazeColor: [0.46, 0.82, 0.96],
      composition: 'JWST-detected H₂-rich envelope with CH₄ and CO₂',
    },
    palette: {
      lowColor: [0.06, 0.24, 0.38],
      midColor: [0.16, 0.44, 0.58],
      highColor: [0.6, 0.78, 0.86],
      polarColor: [0.85, 0.94, 1.0],
      oceanColor: [0.04, 0.18, 0.34],
      oceanLevelM: -200,
      hasClouds: true,
    },
    landmarks: [],
    reference: {
      dataset: 'NASA Exoplanet Archive / JWST NIRISS & NIRSpec (Madhusudhan et al. 2023)',
      epistemicStatus: 'simulated',
      notes: 'Temperate sub-Neptune 124 ly away with methane and carbon dioxide in H₂ atmosphere.',
    },
    summary: 'Temperate Hycean sub-Neptune candidate 124 ly away studied by JWST for CH₄ and CO₂.',
  },
  {
    id: 'wasp-12b',
    name: 'WASP-12 b (Ultra-Hot Jupiter)',
    category: 'exoplanet',
    parentId: 'sol',
    radiusM: 1.9 * 71_492_000,
    massKg: 1.47 * 1.898e27,
    axialTiltDeg: 0,
    rotationPeriodHours: 26.19,
    surfaceGravityMs2: 10.1,
    meanTempK: 2_580,
    minElevationM: 0,
    maxElevationM: 0,
    seed: 916,
    isGasGiant: true,
    anchorUniversePos: universePosFromLy(equatorialToCartesian(97.6366, 29.6723, 1_410)),
    atmosphere: {
      present: true,
      surfacePressureAtm: 1000,
      scaleHeightM: 420_000,
      scatterColor: [0.76, 0.24, 0.18],
      hazeColor: [0.95, 0.42, 0.24],
      composition: 'Carbon-rich pitch-dark H₂ envelope spiralling into host star',
    },
    palette: {
      lowColor: [0.05, 0.04, 0.05],
      midColor: [0.22, 0.08, 0.06],
      highColor: [0.72, 0.26, 0.14],
      polarColor: [0.12, 0.06, 0.06],
      bandColors: [
        [0.06, 0.04, 0.05],
        [0.42, 0.14, 0.08],
        [0.12, 0.06, 0.06],
      ],
    },
    landmarks: [],
    reference: {
      dataset: 'NASA Exoplanet Archive / Hubble COS (1,410 ly)',
      epistemicStatus: 'simulated',
      notes:
        'Coal-black ultra-hot Jupiter absorbing 94% of starlight while decaying into its star.',
    },
    summary:
      'Pitch-dark ultra-hot Jupiter being tidally stripped by its star on a 1.09-day death-spiral orbit.',
  },
];

/**
 * Other Space Things: Pulsars, Nebulae, Asteroids, Spacecraft, and Extragalactic Structures.
 */
export const SPACE_OBJECT_CATALOG: readonly SpaceObjectRecord[] = [
  // --- PULSARS (ATNF Pulsar Catalogue) ---
  {
    id: 'crab-pulsar',
    name: 'Crab Pulsar (PSR B0531+21)',
    category: 'pulsar',
    universePos: universePosFromLy(equatorialToCartesian(83.6331, 22.0145, 6_500)),
    radiusM: 12_000, // ~10-12 km neutron star!
    massKg: 1.4 * SOLAR_MASS_KG,
    distanceFromEarthLy: 6_500,
    spinFrequencyHz: 30.2,
    magneticTiltDeg: 45,
    colors: [
      [0.55, 0.85, 1.0],
      [0.35, 0.45, 1.0],
    ],
    metrics: {
      'Spin Period': '33.08 ms (30.2 Hz)',
      Radius: '~10–12 km',
      'Surface B-Field': '3.8 × 10¹² Gauss',
      Age: 'Born 1054 CE (SN 1054)',
    },
    reference: {
      dataset: 'ATNF Pulsar Catalogue (Manchester et al.)',
      sourceUrl: 'https://www.atnf.csiro.au/research/pulsar/psrcat/',
      epistemicStatus: 'observed',
      notes:
        'Young magnetized neutron star spinning 30.2 times per second at the heart of the Crab Nebula.',
    },
    summary:
      'Supernova-remnant neutron star packing 1.4 Suns into a city-sized sphere, sweeping twin synchrotron beams.',
  },
  {
    id: 'vela-pulsar',
    name: 'Vela Pulsar (PSR B0833-45)',
    category: 'pulsar',
    universePos: universePosFromLy(equatorialToCartesian(128.8361, -45.1764, 936)),
    radiusM: 12_000,
    massKg: 1.4 * SOLAR_MASS_KG,
    distanceFromEarthLy: 936,
    spinFrequencyHz: 11.2,
    magneticTiltDeg: 52,
    colors: [
      [0.72, 0.9, 1.0],
      [0.45, 0.6, 1.0],
    ],
    metrics: {
      'Spin Period': '89.33 ms (11.2 Hz)',
      Distance: '936 ly (VLBI parallax)',
      'Gamma Luminosity': 'Brightest persistent GeV source',
    },
    reference: {
      dataset: 'ATNF Pulsar Catalogue / Chandra X-ray Observatory',
      sourceUrl: 'https://www.atnf.csiro.au/research/pulsar/psrcat/',
      epistemicStatus: 'observed',
      notes: 'Observed spin rate, distance, and bipolar X-ray pulsar wind nebula jet.',
    },
    summary:
      'Nearby rapidly spinning neutron star 936 light-years away with a prominent relativistic pulsar wind torus.',
  },
  {
    id: 'psr-j1748-2446ad',
    name: 'PSR J1748−2446ad (Fastest Pulsar)',
    category: 'pulsar',
    universePos: universePosFromLy(equatorialToCartesian(267.0208, -24.7782, 18_000)),
    radiusM: 15_000,
    massKg: 2.0 * SOLAR_MASS_KG,
    distanceFromEarthLy: 18_000,
    spinFrequencyHz: 716.36,
    magneticTiltDeg: 38,
    colors: [
      [0.82, 0.68, 1.0],
      [0.4, 0.88, 1.0],
    ],
    metrics: {
      'Spin Rate': '716.36 Hz (42,981 RPM)',
      'Equator Speed': '~24% speed of light',
      Location: 'Terzan 5 Globular Cluster',
      Period: '1.3959 milliseconds',
    },
    reference: {
      dataset: 'ATNF Pulsar Catalogue / Hessels et al. (Science 2006)',
      sourceUrl: 'https://www.atnf.csiro.au/research/pulsar/psrcat/',
      epistemicStatus: 'observed',
      notes: 'Fastest-spinning pulsar known, rotating 716 times every second.',
    },
    summary:
      'Fastest-spinning neutron star known, whirling 716 times per second at 24% light speed at its equator.',
  },
  {
    id: 'psr-j0737-3039',
    name: 'PSR J0737−3039 (Double Pulsar)',
    category: 'pulsar',
    universePos: universePosFromLy(equatorialToCartesian(114.4633, -30.6611, 2_400)),
    radiusM: 12_000,
    massKg: 2.587 * SOLAR_MASS_KG,
    distanceFromEarthLy: 2_400,
    spinFrequencyHz: 44.05,
    magneticTiltDeg: 58,
    colors: [
      [0.52, 0.92, 1.0],
      [0.72, 0.56, 1.0],
    ],
    metrics: {
      'Pulsar A / B': '44.05 Hz & 0.36 Hz',
      'Orbital Period': '2.45 hours (binary inspiral)',
      'GR Shrinkage': '7 mm/day via gravitational waves',
      Distance: '~2,400 ly (Puppis)',
    },
    reference: {
      dataset: 'ATNF / Kramer et al. (PRX 2021) General Relativity Test',
      epistemicStatus: 'observed',
      notes: 'Only known binary system where both orbiting neutron stars are detected as pulsars.',
    },
    summary:
      'Relativistic double-pulsar binary testing Einstein’s gravitational-wave predictions to 99.99%.',
  },

  // --- STAR CLUSTERS ---
  {
    id: 'pleiades-m45',
    name: 'Pleiades Star Cluster (M45)',
    category: 'cluster',
    universePos: universePosFromLy(equatorialToCartesian(56.85, 24.1167, 444)),
    radiusM: 17.5 * 9.4607e15,
    distanceFromEarthLy: 444,
    colors: [
      [0.64, 0.84, 1.0],
      [0.36, 0.6, 0.98],
    ],
    metrics: {
      Distance: '444 ly (Gaia DR3)',
      Age: '~115 million years',
      Members: '>1,000 hot B-type stars',
      Nebulosity: 'Merope reflection dust veil',
    },
    reference: {
      dataset: 'ESA Gaia DR3 Open Cluster Catalog',
      epistemicStatus: 'observed',
      notes:
        'Closest bright open star cluster visible to the naked eye, draped in blue reflection dust.',
    },
    summary:
      'Luminous open cluster of hot young B-type stars gliding through wisps of blue interstellar dust.',
  },
  {
    id: 'omega-centauri',
    name: 'Omega Centauri (NGC 5139)',
    category: 'cluster',
    universePos: universePosFromLy(equatorialToCartesian(201.697, -47.4795, 17_090)),
    radiusM: 86 * 9.4607e15,
    massKg: 4e6 * SOLAR_MASS_KG,
    distanceFromEarthLy: 17_090,
    colors: [
      [1.0, 0.9, 0.72],
      [0.65, 0.82, 1.0],
    ],
    metrics: {
      Stars: '~10 million stars',
      Diameter: '~150 light-years',
      Mass: '4 × 10⁶ M☉',
      Origin: 'Likely stripped dwarf galaxy core',
    },
    reference: {
      dataset: 'ESA Gaia DR3 / Hubble ACS Globular Cluster Survey',
      epistemicStatus: 'observed',
      notes: 'Largest and brightest globular cluster orbiting the Milky Way (~10 million stars).',
    },
    summary:
      'Colossal sphere of 10 million ancient stars—likely the stripped core of a dwarf galaxy.',
  },

  // --- NEBULAE (Messier / Hubble / JWST) ---
  {
    id: 'orion-nebula',
    name: 'Orion Nebula (M42)',
    category: 'nebula',
    universePos: universePosFromLy(equatorialToCartesian(83.8221, -5.3911, 1_344)),
    radiusM: 12 * 9.4607e15, // ~12 ly radius
    distanceFromEarthLy: 1_344,
    colors: [
      [0.92, 0.32, 0.52], // H-alpha magenta/pink
      [0.24, 0.72, 0.88], // O III teal
    ],
    metrics: {
      Diameter: '~24 light-years',
      Distance: '1,344 ± 20 ly',
      'Core Cluster': 'Trapezium OB stars',
      'Emission Lines': 'Hα (656 nm), [O III] (500.7 nm)',
    },
    reference: {
      dataset: 'ESA Gaia / HST & JWST NIRCam Orion Bar Observations',
      sourceUrl: 'https://science.nasa.gov/mission/webb/',
      epistemicStatus: 'simulated',
      notes:
        'Position, span, and Hα/[O III] emission spectrum are observed; 3D volumetric gas density is simulated.',
    },
    summary:
      'Closest massive star-forming H II region to Earth, sculpted by intense ultraviolet winds from the Trapezium cluster.',
  },
  {
    id: 'crab-nebula',
    name: 'Crab Nebula (M1)',
    category: 'nebula',
    universePos: universePosFromLy(equatorialToCartesian(83.6331, 22.0145, 6_500)),
    radiusM: 5.5 * 9.4607e15,
    distanceFromEarthLy: 6_500,
    colors: [
      [0.32, 0.65, 1.0],
      [0.95, 0.44, 0.25],
    ],
    metrics: {
      Diameter: '~11 light-years',
      'Expansion Speed': '~1,500 km/s',
      Origin: 'SN 1054 Supernova',
    },
    reference: {
      dataset: 'Hubble / Chandra / JWST Multi-wavelength Remnant',
      epistemicStatus: 'simulated',
      notes: 'Observed filamentary supernova remnant energized by the central Crab Pulsar.',
    },
    summary:
      'Expanding supernova remnant from the bright 1054 CE guest star, glowing with synchrotron radiation.',
  },
  {
    id: 'eagle-nebula',
    name: 'Pillars of Creation (Eagle Nebula M16)',
    category: 'nebula',
    universePos: universePosFromLy(equatorialToCartesian(274.7007, -13.8067, 5_700)),
    radiusM: 5 * 9.4607e15,
    distanceFromEarthLy: 5_700,
    colors: [
      [0.86, 0.56, 0.24],
      [0.2, 0.68, 0.85],
    ],
    metrics: {
      'Pillar Height': '~4–5 light-years',
      Distance: '~5,700 ly (Serpens)',
      Composition: 'Cool molecular H₂ & PAH dust',
      Observatory: 'HST / JWST NIRCam & MIRI',
    },
    reference: {
      dataset: 'ESA/NASA JWST & Hubble Eagle Nebula Observations',
      sourceUrl: 'https://science.nasa.gov/mission/webb/',
      epistemicStatus: 'simulated',
      notes:
        'Coordinates, ~5 ly pillar scale, and infrared/optical palette from JWST; 3D pillar geometry is simulated.',
    },
    summary:
      'Towering star-forming interstellar dust and molecular gas trunks sculpted by young OB stars in M16.',
  },
  {
    id: 'carina-nebula',
    name: 'Carina Nebula (NGC 3372)',
    category: 'nebula',
    visualStyle: 'diffuse_nebula',
    universePos: universePosFromLy(equatorialToCartesian(161.265, -59.8678, 8_500)),
    radiusM: 150 * 9.4607e15,
    distanceFromEarthLy: 8_500,
    colors: [
      [0.95, 0.52, 0.22],
      [0.22, 0.68, 0.95],
    ],
    metrics: {
      Span: '~300 light-years',
      Distance: '~8,500 ly (Carina Arm)',
      'Cosmic Cliffs': 'NGC 3324 ionized ridge',
      'Massive Stars': 'Eta Carinae & WR stars',
    },
    reference: {
      dataset: 'JWST NIRCam Cosmic Cliffs & Hubble Carina Mosaic',
      epistemicStatus: 'simulated',
      notes: 'Position and 300 ly scale observed; 3D volumetric gas clouds are simulated.',
    },
    summary:
      'Immense southern star-forming nebula housing Eta Carinae and the towering JWST Cosmic Cliffs.',
  },
  {
    id: 'ring-nebula-m57',
    name: 'Ring Nebula (M57)',
    category: 'nebula',
    visualStyle: 'planetary_nebula',
    universePos: universePosFromLy(equatorialToCartesian(283.3962, 33.0292, 2_567)),
    radiusM: 1.3 * 9.4607e15,
    distanceFromEarthLy: 2_567,
    colors: [
      [0.24, 0.88, 0.82],
      [0.95, 0.34, 0.38],
    ],
    metrics: {
      Distance: '2,567 ly (Gaia DR3)',
      Radius: '~1.3 light-years',
      'Central Star': '125,000 K White Dwarf',
      Expansion: '~20–30 km/s shell',
    },
    reference: {
      dataset: 'JWST NIRCam/MIRI & Gaia DR3 Planetary Nebula Catalog',
      epistemicStatus: 'simulated',
      notes: 'Glowing ionized gas torus shed by a dying Sun-like star around its white dwarf core.',
    },
    summary:
      'Luminous emerald-and-crimson planetary nebula ring expelled by a dying Sun-like star.',
  },
  {
    id: 'helix-nebula',
    name: 'Helix Nebula (NGC 7293)',
    category: 'nebula',
    visualStyle: 'planetary_nebula',
    universePos: universePosFromLy(equatorialToCartesian(337.4106, -20.8372, 655)),
    radiusM: 2.87 * 9.4607e15,
    distanceFromEarthLy: 655,
    colors: [
      [0.26, 0.8, 0.96],
      [0.96, 0.44, 0.24],
    ],
    metrics: {
      Distance: '655 ly (Aquarius)',
      Diameter: '~5.74 light-years',
      'Central Star': '120,000 K White Dwarf',
      Knots: '~40,000 cometary gas knots',
    },
    reference: {
      dataset: 'NASA/ESA Hubble & Spitzer Helix Survey',
      epistemicStatus: 'simulated',
      notes: 'One of the closest bright planetary nebulae to Earth, 655 light-years away.',
    },
    summary:
      'Closest bright planetary nebula to Earth, glowing in oxygen teal and nitrogen crimson.',
  },
  {
    id: 'horsehead-nebula',
    name: 'Horsehead Nebula (Barnard 33)',
    category: 'nebula',
    visualStyle: 'diffuse_nebula',
    universePos: universePosFromLy(equatorialToCartesian(85.2458, -2.4583, 1_375)),
    radiusM: 3.5 * 9.4607e15,
    distanceFromEarthLy: 1_375,
    colors: [
      [0.88, 0.22, 0.3],
      [0.16, 0.14, 0.22],
    ],
    metrics: {
      Distance: '~1,375 ly (Orion Molecular Cloud)',
      Height: '~3.5 light-years',
      Backdrop: 'IC 434 Hα emission curtain',
      Observatory: 'JWST NIRCam/MIRI & Euclid',
    },
    reference: {
      dataset: 'ESA Euclid / JWST Horsehead Nebula Observations',
      epistemicStatus: 'simulated',
      notes:
        'Dense dark molecular dust pillar silhouetted against glowing hydrogen curtain IC 434.',
    },
    summary:
      'Iconic dark dust pillar rising in front of the crimson hydrogen glow of Orion’s IC 434.',
  },
  {
    id: 'veil-nebula',
    name: 'Veil Nebula (NGC 6960 Supernova Remnant)',
    category: 'nebula',
    visualStyle: 'diffuse_nebula',
    universePos: universePosFromLy(equatorialToCartesian(311.425, 30.7167, 2_400)),
    radiusM: 65 * 9.4607e15,
    distanceFromEarthLy: 2_400,
    colors: [
      [0.24, 0.72, 1.0],
      [0.95, 0.32, 0.45],
    ],
    metrics: {
      Diameter: '~130 light-years',
      Distance: '~2,400 ly (Cygnus Loop)',
      Age: '~10,000–20,000 years post-SN',
      Shockwave: '[O III] & Hα filaments',
    },
    reference: {
      dataset: 'NASA/ESA Hubble Cygnus Loop Shockwave Survey',
      epistemicStatus: 'simulated',
      notes:
        'Delicate shockwave filaments from a star 20× solar mass that exploded ~15,000 years ago.',
    },
    summary: 'Lace-like supersonic shockwave filaments of the Cygnus Loop supernova remnant.',
  },
  {
    id: 'tarantula-nebula',
    name: 'Tarantula Nebula (NGC 2070)',
    category: 'nebula',
    visualStyle: 'diffuse_nebula',
    universePos: universePosFromLy(equatorialToCartesian(84.6767, -69.1008, 161_000)),
    radiusM: 450 * 9.4607e15,
    distanceFromEarthLy: 161_000,
    colors: [
      [0.96, 0.44, 0.24],
      [0.34, 0.78, 1.0],
    ],
    metrics: {
      Span: '~900–1,800 light-years',
      Host: 'Large Magellanic Cloud',
      Core: 'R136 (R136a1 >200 M☉ star)',
      Luminosity: 'Brightest starburst in Local Group',
    },
    reference: {
      dataset: 'JWST NIRCam Tarantula Mosaic / VLT FLAMES',
      epistemicStatus: 'simulated',
      notes: 'Most active starburst region in the Local Group, harboring massive star R136a1.',
    },
    summary:
      'Colossal 1,000-light-year starburst nursery in the LMC containing the most massive stars known.',
  },
  {
    id: 'cats-eye-nebula',
    name: "Cat's Eye Nebula (NGC 6543)",
    category: 'nebula',
    visualStyle: 'planetary_nebula',
    universePos: universePosFromLy(equatorialToCartesian(269.6392, 66.6332, 3_300)),
    radiusM: 0.4 * 9.4607e15,
    distanceFromEarthLy: 3_300,
    colors: [
      [0.32, 0.9, 0.78],
      [0.88, 0.42, 0.92],
    ],
    metrics: {
      Distance: '~3,300 ly (Draco)',
      Shells: '11 concentric dust rings',
      'Core Temp': '80,000 K Wolf-Rayet central star',
      Age: '~1,000 years (inner core)',
    },
    reference: {
      dataset: 'NASA/ESA Hubble & Chandra NGC 6543 Survey',
      epistemicStatus: 'simulated',
      notes: 'Intricate overlapping concentric gas shells sculpted by pulsed stellar outflows.',
    },
    summary:
      'Structurally intricate planetary nebula of 11 concentric shells around a hot central star.',
  },
  {
    id: 'lagoon-nebula',
    name: 'Lagoon Nebula (M8)',
    category: 'nebula',
    visualStyle: 'diffuse_nebula',
    universePos: universePosFromLy(equatorialToCartesian(270.9208, -24.38, 4_100)),
    radiusM: 55 * 9.4607e15,
    distanceFromEarthLy: 4_100,
    colors: [
      [0.95, 0.34, 0.56],
      [0.32, 0.72, 0.98],
    ],
    metrics: {
      Span: '~110 × 50 light-years',
      Distance: '~4,100 ly (Sagittarius)',
      Core: 'Herschel 36 O7V ionizing star',
      Cluster: 'NGC 6530 open cluster',
    },
    reference: {
      dataset: 'NASA/ESA Hubble 28th Anniversary M8 Survey',
      epistemicStatus: 'simulated',
      notes: 'Giant interstellar emission cloud illuminated by young star Herschel 36.',
    },
    summary:
      'Glowing Sagittarius emission nebula carved by intense radiation from star Herschel 36.',
  },

  // --- MAGNETARS & QUASARS ---
  {
    id: 'sgr-1806-20',
    name: 'Magnetar SGR 1806−20',
    category: 'magnetar',
    universePos: universePosFromLy(equatorialToCartesian(272.1638, -20.4111, 50_000)),
    radiusM: 12_000,
    massKg: 1.8 * SOLAR_MASS_KG,
    distanceFromEarthLy: 50_000,
    spinFrequencyHz: 0.132,
    magneticTiltDeg: 62,
    colors: [
      [0.75, 0.45, 1.0],
      [0.35, 0.85, 1.0],
    ],
    metrics: {
      'Magnetic Field': '~10¹⁵ Gauss (10¹¹ Tesla)',
      'Spin Period': '7.56 seconds (0.132 Hz)',
      '2004 Hyperflare': '10³⁹ W peak gamma burst',
      Distance: '~50,000 ly (Sagittarius)',
    },
    reference: {
      dataset: 'McGill Magnetar Catalog / ATNF / ESA INTEGRAL',
      sourceUrl: 'https://www.physics.mcgill.ca/~pulsar/magnetar/main.html',
      epistemicStatus: 'observed',
      notes:
        'One of the strongest magnetic fields in the known universe; magnetospheric field-line arcs are simulated.',
    },
    summary:
      'Ultra-magnetized neutron star whose crust starquakes unleash colossal gamma-ray flares.',
  },
  {
    id: 'quasar-3c-273',
    name: 'Quasar 3C 273',
    category: 'quasar',
    universePos: universePosFromLy(equatorialToCartesian(187.2779, 2.0524, 2_443_000_000)),
    radiusM: 2.6e12,
    massKg: 8.86e8 * SOLAR_MASS_KG,
    distanceFromEarthLy: 2_443_000_000,
    colors: [
      [0.95, 0.96, 1.0],
      [0.38, 0.68, 1.0],
    ],
    metrics: {
      Redshift: 'z = 0.1583 (2.44 Gly)',
      'SMBH Mass': '8.86 × 10⁸ M☉',
      Luminosity: '4 × 10¹² L☉',
      'Relativistic Jet': '~200,000 ly optical/X-ray jet',
    },
    reference: {
      dataset: 'NASA/IPAC NED / Gaia DR3 / HST 3C 273 Observations',
      sourceUrl: 'https://ned.ipac.caltech.edu/',
      epistemicStatus: 'observed',
      notes:
        'Optically brightest quasar in Earth’s sky, powered by a supermassive black hole active galactic nucleus.',
    },
    summary:
      'Luminous active galactic nucleus outshining its entire host galaxy by over 100× across 2.4 billion light-years.',
  },

  // --- ASTEROIDS & COMETS (NASA / ESA / JAXA Missions) ---
  {
    id: 'bennu',
    name: '101955 Bennu',
    category: 'asteroid',
    universePos: universePosFromMeters({
      x: 1.126 * AU_METERS,
      y: 0.08 * AU_METERS,
      z: -0.15 * AU_METERS,
    }),
    radiusM: 245, // 490m mean diameter
    massKg: 7.329e10,
    distanceFromEarthLy: 0.0000178,
    colors: [
      [0.24, 0.23, 0.22],
      [0.42, 0.4, 0.37],
    ],
    metrics: {
      'Mean Diameter': '490 meters',
      'Orbital Period': '436.65 days',
      Albedo: '0.044 (Carbonaceous B-type)',
      Mission: 'NASA OSIRIS-REx Sample Return',
    },
    reference: {
      dataset: 'NASA OSIRIS-REx Shape Model & JPL Small-Body Database',
      sourceUrl: 'https://ssd.jpl.nasa.gov/tools/sbdb_lookup.html#/?sstr=101955',
      epistemicStatus: 'observed',
      notes: 'Spinning-top rubble-pile near-Earth asteroid sampled by OSIRIS-REx.',
    },
    summary:
      'Carbon-rich rubble-pile asteroid with an equatorial ridge and ultra-low surface gravity (~0.00001 g).',
  },

  {
    id: 'ryugu',
    name: '162173 Ryugu',
    category: 'asteroid',
    universePos: universePosFromMeters({
      x: -0.96 * AU_METERS,
      y: 0.04 * AU_METERS,
      z: 0.62 * AU_METERS,
    }),
    radiusM: 448, // ~896m diameter
    massKg: 4.5e11,
    distanceFromEarthLy: 0.0000188,
    colors: [
      [0.19, 0.18, 0.17],
      [0.36, 0.34, 0.31],
    ],
    metrics: {
      'Mean Diameter': '896 meters',
      'Orbital Period': '473.89 days',
      Albedo: '0.045 (C-type diamond rubble pile)',
      Mission: 'JAXA Hayabusa2 Sample Return',
    },
    reference: {
      dataset: 'JAXA Hayabusa2 Shape Model & JPL Small-Body Database',
      sourceUrl: 'https://ssd.jpl.nasa.gov/tools/sbdb_lookup.html#/?sstr=162173',
      epistemicStatus: 'observed',
      notes: 'Diamond-shaped carbonaceous asteroid sampled by JAXA Hayabusa2.',
    },
    summary:
      'Spinning-top diamond rubble-pile near-Earth asteroid containing hydrated minerals and prebiotic organics.',
  },
  {
    id: 'comet-67p',
    name: '67P/Churyumov–Gerasimenko',
    category: 'comet',
    universePos: universePosFromMeters({
      x: 1.52 * AU_METERS,
      y: 0.18 * AU_METERS,
      z: 0.95 * AU_METERS,
    }),
    radiusM: 1_950,
    massKg: 9.982e12,
    distanceFromEarthLy: 0.0000284,
    colors: [
      [0.34, 0.36, 0.42],
      [0.45, 0.78, 1.0],
    ],
    metrics: {
      Dimensions: '4.3 × 4.1 km (bilobed)',
      'Orbital Period': '6.44 years',
      'Bulk Density': '533 kg/m³ (porous ice/dust)',
      Mission: 'ESA Rosetta & Philae Lander',
    },
    reference: {
      dataset: 'ESA Rosetta OSIRIS / NAVCAM Shape Model',
      sourceUrl: 'https://www.esa.int/Science_Exploration/Space_Science/Rosetta',
      epistemicStatus: 'observed',
      notes:
        'Contact-binary bilobed comet nucleus mapped by Rosetta; coma & ion tail particles are simulated.',
    },
    summary:
      'Contact-binary Jupiter-family comet venting water-vapor jets and glowing coma into solar wind.',
  },
  {
    id: 'vesta',
    name: '4 Vesta (Protoplanet)',
    category: 'asteroid',
    universePos: universePosFromMeters({
      x: 2.362 * AU_METERS,
      y: 0.12 * AU_METERS,
      z: 0.42 * AU_METERS,
    }),
    radiusM: 262_700,
    massKg: 2.5908e20,
    distanceFromEarthLy: 0.0000373,
    colors: [
      [0.52, 0.5, 0.48],
      [0.72, 0.7, 0.66],
    ],
    metrics: {
      Diameter: '525 km (differentiated body)',
      'Orbital Period': '3.63 years (2.36 AU)',
      'Rheasilvia Peak': '22 km central mountain',
      Mission: 'NASA Dawn Orbiter',
    },
    reference: {
      dataset: 'NASA Dawn Mission / JPL Small-Body Database',
      epistemicStatus: 'observed',
      notes: 'Second-most-massive Asteroid Belt body with an iron core and 22 km Rheasilvia peak.',
    },
    summary:
      'Differentiated rocky protoplanet in the Asteroid Belt bearing the colossal Rheasilvia basin.',
  },
  {
    id: 'pallas',
    name: '2 Pallas',
    category: 'asteroid',
    universePos: universePosFromMeters({
      x: -2.1 * AU_METERS,
      y: 1.35 * AU_METERS,
      z: -1.18 * AU_METERS,
    }),
    radiusM: 256_000,
    massKg: 2.04e20,
    distanceFromEarthLy: 0.0000438,
    colors: [
      [0.42, 0.43, 0.46],
      [0.62, 0.63, 0.66],
    ],
    metrics: {
      Diameter: '512 km (B-type silicate)',
      Inclination: '34.8° high orbital tilt',
      'Orbital Period': '4.62 years (2.77 AU)',
      Surface: 'Golf-ball cratered crust (VLT)',
    },
    reference: {
      dataset: 'ESO VLT SPHERE (Marsset et al. 2020) / JPL SBDB',
      epistemicStatus: 'observed',
      notes: 'Third-largest asteroid with an unusually steep 34.8° orbital inclination.',
    },
    summary: 'Heavily cratered 512 km asteroid orbiting the Sun at a steep 34.8° inclination.',
  },
  {
    id: 'psyche',
    name: '16 Psyche (Metallic Core World)',
    category: 'asteroid',
    visualStyle: 'metallic',
    universePos: universePosFromMeters({
      x: 2.92 * AU_METERS,
      y: -0.15 * AU_METERS,
      z: -0.82 * AU_METERS,
    }),
    radiusM: 111_000,
    massKg: 2.287e19,
    distanceFromEarthLy: 0.0000462,
    colors: [
      [0.68, 0.72, 0.78],
      [0.45, 0.48, 0.55],
    ],
    metrics: {
      Diameter: '~222 km (M-type iron-nickel)',
      Density: '3,990 kg/m³',
      'Orbital Period': '4.99 years (2.92 AU)',
      Mission: 'NASA Psyche Spacecraft (en route)',
    },
    reference: {
      dataset: 'NASA Psyche Mission & Arecibo Radar / JPL SBDB',
      epistemicStatus: 'observed',
      notes: 'Metal-rich asteroid thought to be the exposed iron-nickel core of a planetesimal.',
    },
    summary: 'Shiny iron-nickel metallic asteroid—destination of NASA’s Psyche mission.',
  },
  {
    id: 'eros',
    name: '433 Eros',
    category: 'asteroid',
    visualStyle: 'cigar',
    universePos: universePosFromMeters({
      x: -1.45 * AU_METERS,
      y: 0.24 * AU_METERS,
      z: 0.35 * AU_METERS,
    }),
    radiusM: 8_420,
    massKg: 6.687e15,
    distanceFromEarthLy: 0.000023,
    colors: [
      [0.54, 0.46, 0.38],
      [0.7, 0.62, 0.52],
    ],
    metrics: {
      Dimensions: '34.4 × 11.2 × 11.2 km',
      Type: 'S-type stony NEA',
      'Orbital Period': '643 days (1.46 AU)',
      Mission: 'NASA NEAR Shoemaker (2001 landing)',
    },
    reference: {
      dataset: 'NASA NEAR Shoemaker Shape Model / JPL SBDB',
      epistemicStatus: 'observed',
      notes: 'Peanut-shaped near-Earth asteroid orbited and landed on by NEAR Shoemaker.',
    },
    summary:
      'Elongated stony near-Earth asteroid—the first asteroid ever orbited and touched down on.',
  },
  {
    id: 'itokawa',
    name: '25143 Itokawa',
    category: 'asteroid',
    visualStyle: 'contact_binary',
    universePos: universePosFromMeters({
      x: 1.32 * AU_METERS,
      y: -0.05 * AU_METERS,
      z: 0.58 * AU_METERS,
    }),
    radiusM: 165,
    massKg: 3.51e10,
    distanceFromEarthLy: 0.0000209,
    colors: [
      [0.48, 0.43, 0.38],
      [0.64, 0.58, 0.5],
    ],
    metrics: {
      Dimensions: '535 × 294 × 209 meters',
      Structure: 'Loose rubble-pile contact binary',
      'Muses Sea': 'Smooth gravel plain',
      Mission: 'JAXA Hayabusa (2005 sample return)',
    },
    reference: {
      dataset: 'JAXA Hayabusa AMICA Shape Model / JPL SBDB',
      epistemicStatus: 'observed',
      notes: 'First asteroid from which surface grains were returned to Earth.',
    },
    summary: 'Sea-otter-shaped rubble-pile asteroid sampled by JAXA’s Hayabusa spacecraft.',
  },
  {
    id: 'arrokoth',
    name: '486958 Arrokoth (Kuiper Contact Binary)',
    category: 'asteroid',
    visualStyle: 'contact_binary',
    universePos: universePosFromMeters({
      x: 38.2 * AU_METERS,
      y: 1.4 * AU_METERS,
      z: -21.5 * AU_METERS,
    }),
    radiusM: 9_100,
    massKg: 7.485e14,
    distanceFromEarthLy: 0.000704,
    colors: [
      [0.62, 0.28, 0.2],
      [0.78, 0.4, 0.3],
    ],
    metrics: {
      Dimensions: '36 × 20 × 10 km (Ultima-Thule lobes)',
      Distance: '~44.5 AU (Cold Classical KBO)',
      'Orbital Period': '293 years',
      Mission: 'NASA New Horizons (2019 flyby)',
    },
    reference: {
      dataset: 'NASA New Horizons Arrokoth Flyby (Stern et al. 2019)',
      epistemicStatus: 'observed',
      notes: 'Farthest and most primitive Solar System object ever visited by a spacecraft.',
    },
    summary:
      'Primitive reddish snowman-shaped Kuiper Belt contact binary visited by New Horizons at 44 AU.',
  },
  {
    id: 'comet-halley',
    name: "1P/Halley (Halley's Comet)",
    category: 'comet',
    universePos: universePosFromMeters({
      x: -24.5 * AU_METERS,
      y: -6.2 * AU_METERS,
      z: 22.8 * AU_METERS,
    }),
    radiusM: 5_500,
    massKg: 2.2e14,
    distanceFromEarthLy: 0.00054,
    colors: [
      [0.24, 0.24, 0.28],
      [0.42, 0.84, 1.0],
    ],
    metrics: {
      Dimensions: '15 × 8 km (potato nucleus)',
      'Orbital Period': '75.3 years (next perihelion 2061)',
      Eccentricity: '0.967 (retrograde 162°)',
      Mission: 'ESA Giotto & Vega Probes (1986)',
    },
    reference: {
      dataset: 'ESA Giotto HMC & NASA JPL Small-Body Database',
      epistemicStatus: 'observed',
      notes: 'Famous short-period comet returning to the inner Solar System every ~76 years.',
    },
    summary:
      'Iconic periodic comet on a 75-year retrograde orbit, currently turning back toward the Sun for 2061.',
  },
  {
    id: 'comet-hale-bopp',
    name: 'C/1995 O1 (Hale–Bopp)',
    category: 'comet',
    universePos: universePosFromMeters({
      x: 18.4 * AU_METERS,
      y: -44.2 * AU_METERS,
      z: 14.0 * AU_METERS,
    }),
    radiusM: 30_000,
    massKg: 1.3e16,
    distanceFromEarthLy: 0.00079,
    colors: [
      [0.48, 0.52, 0.58],
      [0.64, 0.88, 1.0],
    ],
    metrics: {
      Nucleus: '~60 km diameter (giant comet)',
      'Orbital Period': '~2,533 years',
      '1997 Peak': 'Visible to naked eye for 18 months',
      'Ion & Dust Tails': 'Blue CO⁺ & golden dust plumes',
    },
    reference: {
      dataset: 'NASA JPL Small-Body Database / HST Hale–Bopp Observations',
      epistemicStatus: 'observed',
      notes: 'Great Comet of 1997 with an unusually massive ~60 km icy nucleus.',
    },
    summary:
      'Colossal 60 km Great Comet of 1997 retreating into the outer Solar System for 2,500 years.',
  },
  {
    id: 'comet-neowise',
    name: 'C/2020 F3 (NEOWISE)',
    category: 'comet',
    universePos: universePosFromMeters({
      x: 10.2 * AU_METERS,
      y: 11.8 * AU_METERS,
      z: -6.4 * AU_METERS,
    }),
    radiusM: 2_500,
    massKg: 5e13,
    distanceFromEarthLy: 0.00026,
    colors: [
      [0.36, 0.34, 0.38],
      [0.95, 0.78, 0.42],
    ],
    metrics: {
      Nucleus: '~5 km diameter',
      'Orbital Period': '~6,766 years',
      'Sodium Tail': 'Distinct golden sodium-atom stream',
      Discovery: 'NASA NEOWISE (2020)',
    },
    reference: {
      dataset: 'NASA NEOWISE / JPL Small-Body Database',
      epistemicStatus: 'observed',
      notes: 'Bright 2020 long-period comet sporting dual dust and ionized sodium tails.',
    },
    summary: 'Bright 2020 Great Comet known for its sweeping golden dust and sodium-ion tails.',
  },
  {
    id: '2i-borisov',
    name: '2I/Borisov (Interstellar Comet)',
    category: 'comet',
    universePos: universePosFromMeters({
      x: -14.0 * AU_METERS,
      y: -15.5 * AU_METERS,
      z: 9.2 * AU_METERS,
    }),
    radiusM: 500,
    massKg: 3e11,
    distanceFromEarthLy: 0.00036,
    colors: [
      [0.4, 0.45, 0.52],
      [0.48, 0.88, 0.96],
    ],
    metrics: {
      Eccentricity: '3.36 (unbound hyperbolic)',
      'Excess Speed': '32.2 km/s interstellar v∞',
      Composition: 'Unusually CO-rich interstellar ice',
      Discovery: 'Gennadiy Borisov / HST / ALMA (2019)',
    },
    reference: {
      dataset: 'NASA/ESA Hubble & ALMA 2I/Borisov Interstellar Observations',
      epistemicStatus: 'observed',
      notes:
        'First confirmed interstellar comet passing through the Solar System on a hyperbolic path.',
    },
    summary:
      'Hyperbolic rogue comet from another star system rich in pristine carbon-monoxide ice.',
  },
  {
    id: '1i-oumuamua',
    name: "1I/'Oumuamua (Interstellar Visitor)",
    category: 'asteroid',
    visualStyle: 'cigar',
    universePos: universePosFromMeters({
      x: 34.0 * AU_METERS,
      y: 19.0 * AU_METERS,
      z: 22.0 * AU_METERS,
    }),
    radiusM: 115,
    massKg: 1e9,
    distanceFromEarthLy: 0.00071,
    colors: [
      [0.64, 0.3, 0.24],
      [0.44, 0.24, 0.2],
    ],
    metrics: {
      Dimensions: '~400 × 40 m (10:1 tumbling cigar)',
      Eccentricity: '1.201 (hyperbolic escape)',
      'Excess Speed': '26.33 km/s outbound toward Pegasus',
      Discovery: 'Pan-STARRS1 (2017)',
    },
    reference: {
      dataset: 'NASA JPL Horizons / Meech et al. (Nature 2017)',
      epistemicStatus: 'observed',
      notes: 'First confirmed interstellar object detected passing through the Solar System.',
    },
    summary:
      'Tumbling reddish interstellar visitor streaking outward from the Solar System at 26 km/s.',
  },

  // --- SPACECRAFT (Real Missions) ---
  {
    id: 'iss',
    name: 'International Space Station (ISS)',
    category: 'spacecraft',
    parentId: 'earth',
    orbit: {
      semiMajorAxisAu: 6_793_000 / AU_METERS, // ~422 km orbital altitude
      eccentricity: 0.0005,
      inclinationDeg: 51.64,
      ascendingNodeDeg: 45,
      argPeriapsisDeg: 10,
      meanAnomalyJ2000Deg: 25,
      orbitalPeriodDays: 92.9 / 1440,
    },
    universePos: universePosFromMeters({
      x: AU_METERS + 6_793_000,
      y: 0,
      z: 0,
    }),
    radiusM: 54,
    massKg: 420_000,
    distanceFromEarthLy: 4.46e-11,
    colors: [
      [0.86, 0.88, 0.92],
      [0.72, 0.56, 0.24],
    ],
    metrics: {
      'Orbital Altitude': '~420 km LEO (51.6° incl.)',
      'Orbital Speed': '~7.66 km/s (~27,600 km/h)',
      Wingspan: '109 m × 73 m',
      Telemetry: 'Live wheretheiss.at feed',
    },
    reference: {
      dataset: 'NASA ISS Trajectory & wheretheiss.at API',
      sourceUrl: 'https://www.nasa.gov/international-space-station/',
      epistemicStatus: 'observed',
      notes:
        'Orbital altitude/inclination and live telemetry coordinates are observed; truss/solar-array mesh is simplified.',
    },
    summary: 'Crewed orbital laboratory circling Earth every 92.9 minutes at 27,600 km/h.',
  },
  {
    id: 'jwst',
    name: 'James Webb Space Telescope (JWST)',
    category: 'spacecraft',
    // Sun-Earth L2 (~1.5 million km beyond Earth along anti-Sun vector)
    universePos: universePosFromMeters({
      x: 1.01003 * AU_METERS,
      y: 0.001 * AU_METERS,
      z: 0,
    }),
    radiusM: 12,
    massKg: 6_161,
    distanceFromEarthLy: 1.58e-7,
    colors: [
      [0.95, 0.78, 0.28], // Gold-coated beryllium mirror
      [0.75, 0.78, 0.85], // Kapton sunshield
    ],
    metrics: {
      Station: 'Sun–Earth L₂ Halo Orbit (~1.5M km)',
      'Primary Mirror': '6.5 m (18 gold-Be segments)',
      Sunshield: '5-layer Kapton (~21m × 14m)',
      Operating: 'Infrared (0.6 – 28.5 µm)',
    },
    reference: {
      dataset: 'NASA / ESA / CSA JWST Mission Parameters',
      sourceUrl: 'https://webb.nasa.gov/',
      epistemicStatus: 'observed',
      notes: 'Positioned at Sun–Earth Lagrange Point L2; simplified 3D spacecraft geometry.',
    },
    summary:
      'Flagship infrared space observatory orbiting the Sun–Earth L2 point behind a tennis-court-sized sunshield.',
  },
  {
    id: 'voyager-1',
    name: 'Voyager 1 (Interstellar Probe)',
    category: 'spacecraft',
    // ~166 AU outward toward Ophiuchus (RA ~258 deg, Dec ~+12 deg)
    universePos: universePosFromMeters({
      x: -34 * AU_METERS,
      y: 34.5 * AU_METERS,
      z: 158.7 * AU_METERS,
    }),
    radiusM: 4,
    massKg: 721.9,
    distanceFromEarthLy: 0.00262,
    colors: [
      [0.9, 0.9, 0.92],
      [0.85, 0.68, 0.25],
    ],
    metrics: {
      Distance: '~166 AU (~24.8 billion km)',
      Speed: '~17.0 km/s heliocentric',
      'One-way Light Time': '~23 hours',
      Region: 'Interstellar Medium (beyond Heliopause)',
    },
    reference: {
      dataset: 'NASA JPL Voyager Interstellar Mission Telemetry',
      sourceUrl: 'https://voyager.jpl.nasa.gov/mission/status/',
      epistemicStatus: 'observed',
      notes: 'Farthest human-made object from Earth, sampling interstellar plasma since 2012.',
    },
    summary:
      'Humanity’s farthest spacecraft, cruising through the local interstellar medium carrying the Golden Record.',
  },
  {
    id: 'hubble',
    name: 'Hubble Space Telescope (HST)',
    category: 'spacecraft',
    parentId: 'earth',
    orbit: {
      semiMajorAxisAu: 6_918_000 / AU_METERS, // ~540 km LEO
      eccentricity: 0.0003,
      inclinationDeg: 28.47,
      ascendingNodeDeg: 185,
      argPeriapsisDeg: 40,
      meanAnomalyJ2000Deg: 140,
      orbitalPeriodDays: 95.4 / 1440,
    },
    universePos: universePosFromMeters({
      x: AU_METERS - 6_918_000,
      y: 0,
      z: 0,
    }),
    radiusM: 13.2,
    massKg: 11_110,
    distanceFromEarthLy: 4.5e-11,
    colors: [
      [0.86, 0.89, 0.94],
      [0.2, 0.44, 0.78],
    ],
    metrics: {
      Altitude: '~540 km LEO (28.5° incl.)',
      'Primary Mirror': '2.4 m Ritchey–Chrétien',
      'Service Life': 'Launched 1990 (>1.6M observations)',
      Spectrum: 'UV / Optical / Near-IR',
    },
    reference: {
      dataset: 'NASA/ESA Hubble Space Telescope Orbital Parameters',
      sourceUrl: 'https://science.nasa.gov/mission/hubble/',
      epistemicStatus: 'observed',
      notes: 'Orbiting Earth every 95 minutes since 1990; simplified spacecraft geometry.',
    },
    summary:
      'Iconic optical/UV space observatory orbiting 540 km above Earth for over three decades.',
  },
  {
    id: 'voyager-2',
    name: 'Voyager 2 (Interstellar Probe)',
    category: 'spacecraft',
    universePos: universePosFromMeters({
      x: 24.5 * AU_METERS,
      y: -102.0 * AU_METERS,
      z: 88.0 * AU_METERS,
    }),
    radiusM: 4,
    massKg: 721.9,
    distanceFromEarthLy: 0.00216,
    colors: [
      [0.9, 0.9, 0.92],
      [0.85, 0.68, 0.25],
    ],
    metrics: {
      Distance: '~137 AU (~20.5 billion km)',
      'Grand Tour': 'Jupiter, Saturn, Uranus & Neptune',
      Speed: '~15.3 km/s heliocentric',
      Region: 'Interstellar Medium (since 2018)',
    },
    reference: {
      dataset: 'NASA JPL Voyager Interstellar Mission Telemetry',
      sourceUrl: 'https://voyager.jpl.nasa.gov/mission/status/',
      epistemicStatus: 'observed',
      notes:
        'Only spacecraft to visit all four giant planets, now cruising through interstellar space.',
    },
    summary:
      'Only spacecraft in history to fly by Uranus and Neptune, now 137 AU out in interstellar space.',
  },
  {
    id: 'new-horizons',
    name: 'New Horizons (Kuiper Explorer)',
    category: 'spacecraft',
    universePos: universePosFromMeters({
      x: 41.0 * AU_METERS,
      y: 2.2 * AU_METERS,
      z: -43.5 * AU_METERS,
    }),
    radiusM: 2.7,
    massKg: 478,
    distanceFromEarthLy: 0.00095,
    colors: [
      [0.9, 0.72, 0.22],
      [0.85, 0.87, 0.9],
    ],
    metrics: {
      Distance: '~60 AU (Extended Kuiper Mission)',
      'Flyby Targets': 'Pluto–Charon (2015), Arrokoth (2019)',
      Speed: '~13.7 km/s heliocentric',
      Power: 'Pu-238 RTG',
    },
    reference: {
      dataset: 'NASA / JHUAPL New Horizons Mission Ephemeris',
      epistemicStatus: 'observed',
      notes: 'Fastest probe launched at the time, mapping Pluto, Charon, and Kuiper Belt objects.',
    },
    summary: 'High-speed Kuiper Belt probe that unveiled Pluto’s nitrogen glaciers and Arrokoth.',
  },
  {
    id: 'parker-solar-probe',
    name: 'Parker Solar Probe',
    category: 'spacecraft',
    parentId: 'sol',
    orbit: {
      semiMajorAxisAu: 0.388,
      eccentricity: 0.881,
      inclinationDeg: 3.39,
      ascendingNodeDeg: 0,
      argPeriapsisDeg: 0,
      meanAnomalyJ2000Deg: 45,
      orbitalPeriodDays: 88.0,
    },
    universePos: universePosFromMeters({
      x: 0.046 * AU_METERS,
      y: 0,
      z: 0,
    }),
    radiusM: 3,
    massKg: 685,
    distanceFromEarthLy: 0.000015,
    colors: [
      [0.24, 0.26, 0.32],
      [0.96, 0.72, 0.28],
    ],
    metrics: {
      Perihelion: '9.86 Solar Radii (~6.16M km)',
      'Peak Speed': '692,000 km/h (0.064% c)',
      'Heat Shield': '11.4 cm carbon-composite TPS',
      Mission: 'Touching the Sun’s Corona',
    },
    reference: {
      dataset: 'NASA / JHUAPL Parker Solar Probe Mission Telemetry',
      sourceUrl: 'https://science.nasa.gov/mission/parker-solar-probe/',
      epistemicStatus: 'observed',
      notes: 'Fastest human-made object in history, diving directly through the solar corona.',
    },
    summary:
      'Fastest spacecraft ever built, diving inside the Sun’s corona behind a carbon heat shield.',
  },

  // --- COSMIC SCALE / GALAXIES (IPAC / SDSS / Planck) ---
  {
    id: 'andromeda-m31',
    name: 'Andromeda Galaxy (M31)',
    category: 'galaxy',
    universePos: universePosFromLy(equatorialToCartesian(10.6847, 41.2687, 2_537_000)),
    radiusM: 76_000 * 9.4607e15,
    massKg: 1.5e12 * SOLAR_MASS_KG,
    distanceFromEarthLy: 2_537_000,
    colors: [
      [1.0, 0.88, 0.68],
      [0.48, 0.68, 1.0],
    ],
    metrics: {
      Distance: '2.537 million ly',
      Diameter: '~152,000 ly',
      Stars: '~1 trillion',
      'Radial Velocity': '-110 km/s (approaching Milky Way)',
    },
    reference: {
      dataset: 'NASA/IPAC Extragalactic Database (NED) & Gaia DR3',
      sourceUrl: 'https://ned.ipac.caltech.edu/',
      epistemicStatus: 'observed',
      notes: 'Nearest major spiral galaxy to the Milky Way.',
    },
    summary:
      'Grand-design spiral galaxy containing ~1 trillion stars, 2.54 million light-years from Earth.',
  },
];
