import { LIGHT_YEAR_METERS } from '../constants';
import { equatorialToCartesian } from '../coordinates';
import { universePosFromLy } from '../math64';
import type { UniversePos, Vec3 } from '../math64';
import type { SpaceObjectRecord } from './types';

export interface SuperclusterNode {
  readonly id: string;
  readonly name: string;
  readonly raDeg: number;
  readonly decDeg: number;
  readonly distanceLy: number;
  readonly position: UniversePos;
}

/**
 * Real nearby galaxies, galaxy clusters, and supercluster attractors from
 * 2MASS Redshift Survey (2MRS) / SDSS / Cosmicflows-3 (Tully et al. 2014).
 */
export const SUPERCLUSTER_NODES: readonly SuperclusterNode[] = [
  {
    id: 'virgo-cluster',
    name: 'Virgo Cluster (M87 Core)',
    raDeg: 187.7059,
    decDeg: 12.3911,
    distanceLy: 53_500_000,
    position: universePosFromLy(equatorialToCartesian(187.7059, 12.3911, 53_500_000)),
  },
  {
    id: 'great-attractor',
    name: 'Great Attractor (Norma Cluster)',
    raDeg: 243.9,
    decDeg: -60.9,
    distanceLy: 220_000_000,
    position: universePosFromLy(equatorialToCartesian(243.9, -60.9, 220_000_000)),
  },
  {
    id: 'coma-cluster',
    name: 'Coma Supercluster (Abell 1656)',
    raDeg: 194.953,
    decDeg: 27.9806,
    distanceLy: 320_000_000,
    position: universePosFromLy(equatorialToCartesian(194.953, 27.9806, 320_000_000)),
  },
  {
    id: 'perseus-pisces',
    name: 'Perseus–Pisces Supercluster',
    raDeg: 49.95,
    decDeg: 41.51,
    distanceLy: 240_000_000,
    position: universePosFromLy(equatorialToCartesian(49.95, 41.51, 240_000_000)),
  },
  {
    id: 'shapley-supercluster',
    name: 'Shapley Supercluster',
    raDeg: 201.97,
    decDeg: -31.49,
    distanceLy: 650_000_000,
    position: universePosFromLy(equatorialToCartesian(201.97, -31.49, 650_000_000)),
  },
];

function seededRng(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (Math.imul(1664525, s) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

export interface CosmicWebGalaxySample {
  /** Offset in light-years relative to Laniakea/cosmic web origin (Virgo/Great Attractor). */
  readonly offsetLy: Vec3;
  readonly colorRgb: readonly [number, number, number];
}

/**
 * Generate a 3D filamentary SDSS/2MASS cosmic web around the real supercluster nodes.
 */
export function generateCosmicWebGalaxies(count = 2800): readonly CosmicWebGalaxySample[] {
  const rng = seededRng(20140904);
  const samples: CosmicWebGalaxySample[] = [];
  const anchors = SUPERCLUSTER_NODES.map((n) =>
    equatorialToCartesian(n.raDeg, n.decDeg, n.distanceLy),
  );
  const origin = anchors[1] ?? { x: 0, y: 0, z: 0 }; // centered near Great Attractor

  const edges: readonly (readonly [number, number])[] = [
    [0, 1],
    [0, 2],
    [1, 4],
    [0, 3],
    [2, 4],
    [1, 3],
  ];

  for (let i = 0; i < count; i++) {
    const edge = edges[i % edges.length] ?? [0, 1];
    const a = anchors[edge[0]] ?? origin;
    const b = anchors[edge[1]] ?? origin;
    const t = rng();
    // Cylindrical/Gaussian radial scatter around filaments instead of cubical boxes
    const scatterRadius = (12_000_000 + Math.sin(t * Math.PI) * 26_000_000) * Math.pow(rng(), 0.75);
    const phi = rng() * Math.PI * 2;
    const cosTheta = 2 * rng() - 1;
    const sinTheta = Math.sqrt(Math.max(0, 1 - cosTheta * cosTheta));
    const dx = scatterRadius * sinTheta * Math.cos(phi);
    const dy = scatterRadius * cosTheta * 0.78;
    const dz = scatterRadius * sinTheta * Math.sin(phi);

    const gx = a.x + (b.x - a.x) * t + dx - origin.x;
    const gy = a.y + (b.y - a.y) * t + dy - origin.y;
    const gz = a.z + (b.z - a.z) * t + dz - origin.z;

    const isNode = t < 0.14 || t > 0.86;
    samples.push({
      offsetLy: { x: gx, y: gy, z: gz },
      colorRgb: isNode ? [1.0, 0.84, 0.58] : [0.56, 0.74, 1.0],
    });
  }

  return samples;
}

export const COSMIC_SCALE_CATALOG: readonly SpaceObjectRecord[] = [
  {
    id: 'cosmic-web-laniakea',
    name: 'Laniakea Supercluster & SDSS Cosmic Web',
    category: 'cosmic_web',
    universePos: universePosFromLy(equatorialToCartesian(243.9, -60.9, 220_000_000)),
    radiusM: 260_000_000 * LIGHT_YEAR_METERS,
    distanceFromEarthLy: 220_000_000,
    colors: [
      [1.0, 0.82, 0.55],
      [0.52, 0.72, 1.0],
    ],
    metrics: {
      Diameter: '~520 million ly',
      'Mass Scale': '~10¹⁷ M☉ (~100,000 galaxies)',
      Attractors: 'Virgo, Great Attractor, Coma, Shapley',
      Survey: 'SDSS / 2MASS / Cosmicflows-3',
    },
    reference: {
      dataset: 'Cosmicflows-3 / 2MASS Redshift Survey / SDSS',
      sourceUrl: 'https://www.sdss.org/',
      epistemicStatus: 'simulated',
      notes:
        'Real supercluster coordinates (Virgo, Norma/Great Attractor, Coma, Perseus-Pisces, Shapley) linked by simulated filamentary galaxy distribution.',
    },
    summary:
      'Our home supercluster basin spanning 520 million light-years of gravitational galaxy filaments.',
  },
  {
    id: 'cmb-planck',
    name: 'Cosmic Microwave Background (Planck Horizon)',
    category: 'cmb',
    universePos: universePosFromLy(equatorialToCartesian(160, 0, 46_500_000_000)),
    radiusM: 46_500_000_000 * LIGHT_YEAR_METERS,
    distanceFromEarthLy: 46_500_000_000,
    colors: [
      [0.95, 0.42, 0.18],
      [0.18, 0.52, 0.96],
    ],
    metrics: {
      Temperature: '2.72548 ± 0.00057 K',
      'Anisotropy ΔT': '±200 µK (amplified contrast)',
      Redshift: 'z ≈ 1089 (~380,000 yr after Big Bang)',
      'Comoving Radius': '~46.5 billion ly',
    },
    reference: {
      dataset: 'ESA Planck 2018 Legacy Release (PR3)',
      sourceUrl: 'https://www.cosmos.esa.int/web/planck',
      epistemicStatus: 'observed',
      notes:
        'Comoving radius (46.5 Gly) and 2.7255 K blackbody spectrum are observed; false-color ΔT fluctuations amplified for visibility.',
    },
    summary:
      'Oldest electromagnetic light in the universe—the thermal echo of recombination enclosing the observable cosmos.',
  },
  // --- ICONIC GALAXIES (NASA/IPAC NED, Hubble, JWST) ---
  {
    id: 'triangulum-m33',
    name: 'Triangulum Galaxy (M33)',
    category: 'galaxy',
    visualStyle: 'spiral',
    universePos: universePosFromLy(equatorialToCartesian(23.4621, 30.6599, 2_730_000)),
    radiusM: 30_500 * LIGHT_YEAR_METERS,
    massKg: 5e10 * 1.98847e30,
    distanceFromEarthLy: 2_730_000,
    colors: [
      [1.0, 0.9, 0.72],
      [0.44, 0.72, 1.0],
    ],
    metrics: {
      Distance: '2.73 million ly',
      Diameter: '~61,000 ly',
      Stars: '~40 billion',
      Group: 'Local Group (3rd largest)',
    },
    reference: {
      dataset: 'NASA/IPAC NED & Gaia DR3 Local Group Astrometry',
      sourceUrl: 'https://ned.ipac.caltech.edu/',
      epistemicStatus: 'observed',
      notes: 'Third-largest member of the Local Group with vigorous H II star formation.',
    },
    summary: 'Face-on spiral galaxy in the Local Group rich in bright ionized hydrogen nebulae.',
  },
  {
    id: 'lmc',
    name: 'Large Magellanic Cloud (LMC)',
    category: 'galaxy',
    visualStyle: 'irregular',
    universePos: universePosFromLy(equatorialToCartesian(80.8942, -69.7561, 163_000)),
    radiusM: 16_000 * LIGHT_YEAR_METERS,
    massKg: 1.38e11 * 1.98847e30,
    distanceFromEarthLy: 163_000,
    colors: [
      [0.92, 0.88, 0.78],
      [0.94, 0.38, 0.58],
    ],
    metrics: {
      Distance: '163,000 ly',
      Diameter: '~32,200 ly',
      Type: 'SB(s)m Barred Dwarf Spiral',
      Host: 'Milky Way Satellite',
    },
    reference: {
      dataset: 'ESA Gaia DR3 / Hubble LMC Proper Motion Catalog',
      epistemicStatus: 'observed',
      notes: 'Largest satellite galaxy of the Milky Way and home to the Tarantula Nebula.',
    },
    summary: 'Luminous Milky Way satellite galaxy brimming with star-forming supergiant clouds.',
  },
  {
    id: 'smc',
    name: 'Small Magellanic Cloud (SMC)',
    category: 'galaxy',
    visualStyle: 'irregular',
    universePos: universePosFromLy(equatorialToCartesian(13.1583, -72.8003, 203_700)),
    radiusM: 9_500 * LIGHT_YEAR_METERS,
    massKg: 6.5e9 * 1.98847e30,
    distanceFromEarthLy: 203_700,
    colors: [
      [0.88, 0.86, 0.78],
      [0.48, 0.74, 1.0],
    ],
    metrics: {
      Distance: '203,700 ly',
      Diameter: '~18,900 ly',
      Stars: '~3 billion',
      Type: 'Dwarf Irregular',
    },
    reference: {
      dataset: 'ESA Gaia DR3 / OGLE Cepheid Distance Scale',
      epistemicStatus: 'observed',
      notes: 'Dwarf irregular companion linked to the LMC by the Magellanic Stream.',
    },
    summary: 'Metal-poor dwarf irregular galaxy orbiting the Milky Way alongside the LMC.',
  },
  {
    id: 'whirlpool-m51',
    name: 'Whirlpool Galaxy (M51)',
    category: 'galaxy',
    visualStyle: 'spiral',
    universePos: universePosFromLy(equatorialToCartesian(202.4696, 47.1953, 23_000_000)),
    radiusM: 38_000 * LIGHT_YEAR_METERS,
    massKg: 1.6e11 * 1.98847e30,
    distanceFromEarthLy: 23_000_000,
    colors: [
      [1.0, 0.86, 0.65],
      [0.42, 0.7, 1.0],
    ],
    metrics: {
      Distance: '~23 million ly (Canes Venatici)',
      Diameter: '~76,900 ly',
      Companion: 'NGC 5195 tidal bridge',
      Type: 'SA(s)bc Grand-Design Spiral',
    },
    reference: {
      dataset: 'NASA/ESA Hubble & JWST M51 Heritage Survey',
      epistemicStatus: 'observed',
      notes: 'Classic grand-design two-armed spiral galaxy interacting with NGC 5195.',
    },
    summary: 'Textbook grand-design spiral galaxy sculpted by tidal interaction with NGC 5195.',
  },
  {
    id: 'sombrero-m104',
    name: 'Sombrero Galaxy (M104)',
    category: 'galaxy',
    visualStyle: 'spiral',
    universePos: universePosFromLy(equatorialToCartesian(189.9976, -11.6231, 29_350_000)),
    radiusM: 25_000 * LIGHT_YEAR_METERS,
    massKg: 8e11 * 1.98847e30,
    distanceFromEarthLy: 29_350_000,
    colors: [
      [1.0, 0.88, 0.66],
      [0.86, 0.62, 0.38],
    ],
    metrics: {
      Distance: '29.35 million ly (Virgo)',
      Diameter: '~50,000 ly',
      'Globular Clusters': '~2,000',
      Core: '10⁹ M☉ SMBH',
    },
    reference: {
      dataset: 'NASA/ESA Hubble & Spitzer M104 Mosaic',
      epistemicStatus: 'observed',
      notes: 'Edge-on unbarred spiral with massive luminous bulge and symmetrical dust lane.',
    },
    summary:
      'Edge-on spiral galaxy crowned by a huge golden stellar bulge and crisp outer dust ring.',
  },
  {
    id: 'pinwheel-m101',
    name: 'Pinwheel Galaxy (M101)',
    category: 'galaxy',
    visualStyle: 'spiral',
    universePos: universePosFromLy(equatorialToCartesian(210.8023, 54.3489, 20_900_000)),
    radiusM: 85_000 * LIGHT_YEAR_METERS,
    massKg: 1.0e12 * 1.98847e30,
    distanceFromEarthLy: 20_900_000,
    colors: [
      [1.0, 0.88, 0.7],
      [0.45, 0.76, 1.0],
    ],
    metrics: {
      Distance: '20.9 million ly (Ursa Major)',
      Diameter: '~170,000 ly',
      Stars: '~1 trillion',
      'H II Regions': '>3,000',
    },
    reference: {
      dataset: 'NASA/ESA Hubble M101 Giant Mosaic',
      epistemicStatus: 'observed',
      notes: 'Face-on giant spiral almost twice the diameter of the Milky Way.',
    },
    summary:
      'Vast face-on spiral galaxy spanning 170,000 light-years with thousands of star nurseries.',
  },
  {
    id: 'centaurus-a',
    name: 'Centaurus A (NGC 5128)',
    category: 'galaxy',
    visualStyle: 'elliptical',
    universePos: universePosFromLy(equatorialToCartesian(201.3651, -43.0191, 12_000_000)),
    radiusM: 30_000 * LIGHT_YEAR_METERS,
    massKg: 1.0e12 * 1.98847e30,
    distanceFromEarthLy: 12_000_000,
    colors: [
      [1.0, 0.84, 0.6],
      [0.52, 0.76, 1.0],
    ],
    metrics: {
      Distance: '~12 million ly (Centaurus)',
      'Central SMBH': '5.5 × 10⁷ M☉ (EHT imaged)',
      Morphology: 'Elliptical + Warped Dust Lane',
      'Radio Lobes': '>1 million ly span',
    },
    reference: {
      dataset: 'Event Horizon Telescope (2021) / Chandra / ESO VLT',
      epistemicStatus: 'observed',
      notes: 'Nearest active radio galaxy to Earth, product of a spiral–elliptical merger.',
    },
    summary:
      'Active starburst elliptical galaxy bisected by a dark dust lane and giant radio jets.',
  },
  {
    id: 'cigar-m82',
    name: 'Cigar Galaxy (M82 Starburst)',
    category: 'galaxy',
    visualStyle: 'irregular',
    universePos: universePosFromLy(equatorialToCartesian(148.9685, 69.6797, 11_700_000)),
    radiusM: 18_500 * LIGHT_YEAR_METERS,
    massKg: 5e10 * 1.98847e30,
    distanceFromEarthLy: 11_700_000,
    colors: [
      [1.0, 0.82, 0.64],
      [0.95, 0.32, 0.36],
    ],
    metrics: {
      Distance: '11.7 million ly (Ursa Major)',
      'Starburst Rate': '10× Milky Way',
      'Hα Superwind': '20,000 ly crimson plumes',
      Partner: 'M81 tidal encounter',
    },
    reference: {
      dataset: 'NASA/ESA Hubble & JWST NIRCam M82 Starburst Survey',
      epistemicStatus: 'observed',
      notes: 'Prototypical edge-on starburst galaxy ejecting glowing Hα gas filaments.',
    },
    summary:
      'Frenzied edge-on starburst galaxy blasting crimson hydrogen superwinds from its core.',
  },
  {
    id: 'hoags-object',
    name: "Hoag's Object (Ring Galaxy)",
    category: 'galaxy',
    visualStyle: 'ring',
    universePos: universePosFromLy(equatorialToCartesian(229.3055, 21.5855, 612_800_000)),
    radiusM: 60_500 * LIGHT_YEAR_METERS,
    massKg: 7e11 * 1.98847e30,
    distanceFromEarthLy: 612_800_000,
    colors: [
      [1.0, 0.85, 0.56],
      [0.42, 0.72, 1.0],
    ],
    metrics: {
      Distance: '612.8 million ly (Serpens)',
      Diameter: '~121,000 ly',
      Core: 'Yellow spheroid (10 Gyr old)',
      Ring: 'Hot blue O/B star ring',
    },
    reference: {
      dataset: 'NASA/ESA Hubble Heritage Ring Galaxy Survey',
      epistemicStatus: 'observed',
      notes: 'Nearly perfect detached ring of hot blue stars circling an ancient yellow core.',
    },
    summary: 'Rare detached ring galaxy of young blue stars encircling an isolated golden core.',
  },
  {
    id: 'jades-gs-z14-0',
    name: 'JADES-GS-z14-0 (Earliest Galaxy)',
    category: 'galaxy',
    visualStyle: 'irregular',
    universePos: universePosFromLy(equatorialToCartesian(53.0829, -27.8556, 33_800_000_000)),
    radiusM: 850 * LIGHT_YEAR_METERS,
    massKg: 5e8 * 1.98847e30,
    distanceFromEarthLy: 33_800_000_000,
    colors: [
      [1.0, 0.45, 0.25],
      [0.95, 0.65, 0.32],
    ],
    metrics: {
      Redshift: 'z = 14.32 (290 Myr post-Big Bang)',
      'Proper Distance': '~33.8 billion ly',
      Diameter: '~1,700 ly',
      Discovery: 'JWST NIRSpec / JADES (2024)',
    },
    reference: {
      dataset: 'JWST Advanced Deep Extragalactic Survey (Carniani et al. 2024)',
      sourceUrl: 'https://science.nasa.gov/mission/webb/',
      epistemicStatus: 'observed',
      notes:
        'Farthest spectroscopically confirmed galaxy observed, seen just 290 Myr after Big Bang.',
    },
    summary:
      'Primordial luminous galaxy observed by JWST as it existed 290 million years after the Big Bang.',
  },
  {
    id: 'milky-way-galaxy',
    name: 'Milky Way Galaxy (Exterior View)',
    category: 'galaxy',
    visualStyle: 'barred_spiral',
    universePos: universePosFromLy(equatorialToCartesian(266.4168, -29.0078, 26_673)),
    radiusM: 52_850 * LIGHT_YEAR_METERS,
    massKg: 1.15e12 * 1.98847e30,
    distanceFromEarthLy: 26_673,
    colors: [
      [1.0, 0.88, 0.62],
      [0.48, 0.74, 1.0],
    ],
    metrics: {
      Type: 'SBbc Barred Spiral Galaxy',
      Diameter: '~105,700 ly',
      Stars: '100–400 billion',
      'Solar Offset': '26,673 ly from Sgr A* core',
    },
    reference: {
      dataset: 'ESA Gaia DR3 & VLBI Galactic Structure Survey',
      sourceUrl: 'https://gea.esac.esa.int/archive/',
      epistemicStatus: 'observed',
      notes:
        'Centered on Sagittarius A* (26,673 ly) so zooming out to intergalactic space reveals our home galaxy.',
    },
    summary: 'Our home barred spiral galaxy of 200+ billion stars centered on Sagittarius A*.',
  },
  {
    id: 'bodes-m81',
    name: "Bode's Galaxy (M81)",
    category: 'galaxy',
    visualStyle: 'spiral',
    universePos: universePosFromLy(equatorialToCartesian(148.8882, 69.0653, 11_740_000)),
    radiusM: 48_000 * LIGHT_YEAR_METERS,
    massKg: 2.5e11 * 1.98847e30,
    distanceFromEarthLy: 11_740_000,
    colors: [
      [1.0, 0.87, 0.66],
      [0.48, 0.72, 1.0],
    ],
    metrics: {
      Distance: '11.74 million ly (Ursa Major)',
      Diameter: '~96,000 ly',
      Stars: '~250 billion',
      Companion: 'Gravitational partner to M82',
    },
    reference: {
      dataset: 'NASA/ESA Hubble & Spitzer M81 Grand-Design Survey',
      epistemicStatus: 'observed',
      notes: 'Grand-design spiral galaxy linked by tidal hydrogen bridges to M82.',
    },
    summary: 'Luminous grand-design spiral galaxy dominating the M81 Group in Ursa Major.',
  },
  {
    id: 'antennae-galaxies',
    name: 'Antennae Galaxies (NGC 4038/4039)',
    category: 'galaxy',
    visualStyle: 'colliding',
    universePos: universePosFromLy(equatorialToCartesian(180.4708, -18.8675, 45_000_000)),
    radiusM: 180_000 * LIGHT_YEAR_METERS,
    massKg: 3.0e11 * 1.98847e30,
    distanceFromEarthLy: 45_000_000,
    colors: [
      [1.0, 0.78, 0.56],
      [0.92, 0.42, 0.72],
    ],
    metrics: {
      Distance: '~45 million ly (Corvus)',
      Span: '~360,000 ly (twin tidal tails)',
      Status: 'Ongoing major galaxy merger',
      Clusters: 'Thousands of super star clusters',
    },
    reference: {
      dataset: 'NASA/ESA Hubble & ALMA Antennae Merger Survey',
      epistemicStatus: 'observed',
      notes: 'Colliding spiral pair throwing out sweeping 300,000 ly tidal antennae.',
    },
    summary:
      'Pair of colliding spiral galaxies igniting billions of new stars in twin tidal tails.',
  },
  {
    id: 'cartwheel-galaxy',
    name: 'Cartwheel Galaxy (ESO 350−40)',
    category: 'galaxy',
    visualStyle: 'ring',
    universePos: universePosFromLy(equatorialToCartesian(9.4204, -33.7131, 500_000_000)),
    radiusM: 72_000 * LIGHT_YEAR_METERS,
    massKg: 4e11 * 1.98847e30,
    distanceFromEarthLy: 500_000_000,
    colors: [
      [1.0, 0.84, 0.62],
      [0.46, 0.74, 1.0],
    ],
    metrics: {
      Distance: '~500 million ly (Sculptor)',
      Diameter: '~144,000 ly',
      Ring: 'Collisional starburst shockwave ring',
      Observatory: 'JWST NIRCam & MIRI',
    },
    reference: {
      dataset: 'JWST Cartwheel Galaxy Ring Survey (2022)',
      epistemicStatus: 'observed',
      notes: 'Bullseye collisional ring galaxy forged by a high-speed galactic plunge.',
    },
    summary: 'Spoked bullseye ring galaxy expanding outward from a cosmic head-on collision.',
  },
  {
    id: 'tadpole-galaxy',
    name: 'Tadpole Galaxy (UGC 10214)',
    category: 'galaxy',
    visualStyle: 'tadpole',
    universePos: universePosFromLy(equatorialToCartesian(241.5196, 55.4214, 420_000_000)),
    radiusM: 195_000 * LIGHT_YEAR_METERS,
    massKg: 2.5e11 * 1.98847e30,
    distanceFromEarthLy: 420_000_000,
    colors: [
      [1.0, 0.88, 0.7],
      [0.44, 0.74, 1.0],
    ],
    metrics: {
      Distance: '~420 million ly (Draco)',
      'Tidal Tail': '~280,000 ly blue star stream',
      Type: 'Disrupted Barred Spiral',
      Observatory: 'Hubble ACS First Light Image',
    },
    reference: {
      dataset: 'NASA/ESA Hubble ACS Tadpole Galaxy Survey',
      epistemicStatus: 'observed',
      notes: 'Spiral galaxy trailing a 280,000-light-year ribbon of blue star clusters.',
    },
    summary: 'Disrupted barred spiral trailing a 280,000-light-year stream of young blue stars.',
  },
  {
    id: 'southern-pinwheel-m83',
    name: 'Southern Pinwheel Galaxy (M83)',
    category: 'galaxy',
    visualStyle: 'barred_spiral',
    universePos: universePosFromLy(equatorialToCartesian(204.2538, -29.8658, 15_000_000)),
    radiusM: 27_750 * LIGHT_YEAR_METERS,
    massKg: 6.0e10 * 1.98847e30,
    distanceFromEarthLy: 15_000_000,
    colors: [
      [1.0, 0.88, 0.68],
      [0.92, 0.44, 0.64],
    ],
    metrics: {
      Distance: '~15 million ly (Hydra)',
      Diameter: '~55,500 ly',
      Type: 'SAB(s)c Barred Spiral',
      Supernovae: '6 observed in the past century',
    },
    reference: {
      dataset: 'NASA/ESA Hubble & ESO VLT M83 Mosaic',
      epistemicStatus: 'observed',
      notes: 'Nearby starburst barred spiral bright with crimson H II star-forming knots.',
    },
    summary: 'Vibrant barred spiral ablaze with ruby star-forming clouds and supernovae.',
  },
  {
    id: 'black-eye-m64',
    name: 'Black Eye Galaxy (M64)',
    category: 'galaxy',
    visualStyle: 'spiral',
    universePos: universePosFromLy(equatorialToCartesian(194.1821, 21.6828, 17_000_000)),
    radiusM: 26_500 * LIGHT_YEAR_METERS,
    massKg: 1.0e11 * 1.98847e30,
    distanceFromEarthLy: 17_000_000,
    colors: [
      [1.0, 0.84, 0.58],
      [0.54, 0.36, 0.24],
    ],
    metrics: {
      Distance: '~17 million ly (Coma Berenices)',
      Diameter: '~53,000 ly',
      Anomaly: 'Counter-rotating outer gas disk',
      Dust: 'Dark absorbing dust band',
    },
    reference: {
      dataset: 'NASA/ESA Hubble M64 Heritage Survey',
      epistemicStatus: 'observed',
      notes: 'Famous dark dust ring from an ancient retrograde galaxy merger.',
    },
    summary: 'Spiral galaxy encircled by a dramatic dark dust band and counter-rotating outer gas.',
  },
  {
    id: 'sunflower-m63',
    name: 'Sunflower Galaxy (M63)',
    category: 'galaxy',
    visualStyle: 'spiral',
    universePos: universePosFromLy(equatorialToCartesian(198.9542, 42.0306, 29_300_000)),
    radiusM: 49_000 * LIGHT_YEAR_METERS,
    massKg: 1.4e11 * 1.98847e30,
    distanceFromEarthLy: 29_300_000,
    colors: [
      [1.0, 0.9, 0.68],
      [0.48, 0.72, 0.96],
    ],
    metrics: {
      Distance: '~29.3 million ly (Canes Venatici)',
      Diameter: '~98,000 ly',
      Type: 'SAbc Flocculent Spiral',
      Group: 'M51 Group',
    },
    reference: {
      dataset: 'NASA/ESA Hubble & Spitzer M63 Survey',
      epistemicStatus: 'observed',
      notes: 'Prototypical flocculent spiral galaxy woven from many short spiral arm segments.',
    },
    summary: 'Flocculent spiral galaxy woven with dozens of luminous blue-white star-forming arcs.',
  },
  {
    id: 'm106-ngc4258',
    name: 'Messier 106 (NGC 4258)',
    category: 'galaxy',
    visualStyle: 'spiral',
    universePos: universePosFromLy(equatorialToCartesian(184.7375, 47.3092, 23_700_000)),
    radiusM: 67_500 * LIGHT_YEAR_METERS,
    massKg: 4.0e11 * 1.98847e30,
    distanceFromEarthLy: 23_700_000,
    colors: [
      [1.0, 0.88, 0.66],
      [0.44, 0.72, 1.0],
    ],
    metrics: {
      Distance: '23.7 million ly (Canes Venatici)',
      Diameter: '~135,000 ly',
      Core: '3.9 × 10⁷ M☉ H₂O Megamaser Disk',
      Anomaly: 'Twin anomalous radio/X-ray arms',
    },
    reference: {
      dataset: 'VLBA Megamaser Cosmology / Chandra / Hubble M106',
      epistemicStatus: 'observed',
      notes: 'Anchor galaxy for the extragalactic distance ladder via water megamasers.',
    },
    summary: 'Active Seyfert spiral galaxy sporting two extra glowing X-ray/radio arms.',
  },
  {
    id: 'sculptor-ngc253',
    name: 'Sculptor Galaxy (NGC 253)',
    category: 'galaxy',
    visualStyle: 'barred_spiral',
    universePos: universePosFromLy(equatorialToCartesian(11.8879, -25.2883, 11_400_000)),
    radiusM: 45_000 * LIGHT_YEAR_METERS,
    massKg: 1.5e11 * 1.98847e30,
    distanceFromEarthLy: 11_400_000,
    colors: [
      [1.0, 0.86, 0.64],
      [0.86, 0.56, 0.42],
    ],
    metrics: {
      Distance: '11.4 million ly (Sculptor Group)',
      Diameter: '~90,000 ly',
      Nickname: 'Silver Dollar Galaxy',
      Activity: 'Dusty nuclear starburst outflow',
    },
    reference: {
      dataset: 'ESO VLT / Chandra / ALMA NGC 253 Survey',
      epistemicStatus: 'observed',
      notes: 'Brightest starburst galaxy in the Sculptor Group, inclined nearly edge-on.',
    },
    summary: 'Dust-rich starburst spiral driving superwinds out of the Sculptor Group core.',
  },
  {
    id: 'ngc-1300',
    name: 'NGC 1300 (Barred Spiral Prototype)',
    category: 'galaxy',
    visualStyle: 'barred_spiral',
    universePos: universePosFromLy(equatorialToCartesian(49.9213, -19.4111, 69_000_000)),
    radiusM: 55_000 * LIGHT_YEAR_METERS,
    massKg: 2.0e11 * 1.98847e30,
    distanceFromEarthLy: 69_000_000,
    colors: [
      [1.0, 0.89, 0.68],
      [0.46, 0.72, 1.0],
    ],
    metrics: {
      Distance: '~69 million ly (Eridanus)',
      Diameter: '~110,000 ly',
      Type: 'SB(rs)bc Classic Barred Spiral',
      Core: 'Grand-design spiral within central bar',
    },
    reference: {
      dataset: 'NASA/ESA Hubble Heritage NGC 1300 Survey',
      epistemicStatus: 'observed',
      notes: 'Archetypal two-armed barred spiral with a crisp grand-design nuclear spiral.',
    },
    summary: 'Textbook barred spiral galaxy bisected by a straight golden stellar bar.',
  },
  {
    id: 'm32-ngc221',
    name: 'Messier 32 (NGC 221)',
    category: 'galaxy',
    visualStyle: 'elliptical',
    universePos: universePosFromLy(equatorialToCartesian(10.675, 40.8653, 2_490_000)),
    radiusM: 3_250 * LIGHT_YEAR_METERS,
    massKg: 3.0e9 * 1.98847e30,
    distanceFromEarthLy: 2_490_000,
    colors: [
      [1.0, 0.9, 0.72],
      [0.86, 0.72, 0.52],
    ],
    metrics: {
      Distance: '2.49 million ly (Andromeda)',
      Diameter: '~6,500 ly',
      Type: 'cE2 Compact Elliptical',
      Host: 'M31 Inner Satellite',
    },
    reference: {
      dataset: 'NASA/IPAC NED Local Group Catalog',
      epistemicStatus: 'observed',
      notes: 'Dense stripped galactic core orbiting close to Andromeda (M31).',
    },
    summary:
      'Ultra-dense compact elliptical galaxy orbiting directly inside Andromeda’s outer halo.',
  },
  {
    id: 'm110-ngc205',
    name: 'Messier 110 (NGC 205)',
    category: 'galaxy',
    visualStyle: 'elliptical',
    universePos: universePosFromLy(equatorialToCartesian(10.1, 41.6833, 2_690_000)),
    radiusM: 8_500 * LIGHT_YEAR_METERS,
    massKg: 1.0e10 * 1.98847e30,
    distanceFromEarthLy: 2_690_000,
    colors: [
      [0.98, 0.9, 0.74],
      [0.64, 0.76, 0.94],
    ],
    metrics: {
      Distance: '2.69 million ly (Andromeda)',
      Diameter: '~17,000 ly',
      Type: 'dE5 Dwarf Elliptical',
      Host: 'M31 Brightest Companion',
    },
    reference: {
      dataset: 'NASA/IPAC NED & PAndAS Survey',
      epistemicStatus: 'observed',
      notes:
        'Dwarf elliptical satellite of Andromeda housing unusual dust clouds and young blue stars.',
    },
    summary: 'Largest dwarf elliptical companion of Andromeda with dark dust patches at its core.',
  },
  {
    id: 'barnards-ngc6822',
    name: "Barnard's Galaxy (NGC 6822)",
    category: 'galaxy',
    visualStyle: 'irregular',
    universePos: universePosFromLy(equatorialToCartesian(296.2417, -14.8011, 1_600_000)),
    radiusM: 3_500 * LIGHT_YEAR_METERS,
    massKg: 1.0e9 * 1.98847e30,
    distanceFromEarthLy: 1_600_000,
    colors: [
      [0.94, 0.88, 0.76],
      [0.92, 0.42, 0.64],
    ],
    metrics: {
      Distance: '1.60 million ly (Sagittarius)',
      Diameter: '~7,000 ly',
      Type: 'IB(s)m Barred Dwarf Irregular',
      Observatory: 'JWST NIRCam & MIRI (2023)',
    },
    reference: {
      dataset: 'JWST NGC 6822 Resolved Stellar Population Survey',
      epistemicStatus: 'observed',
      notes:
        'Nearby isolated Local Group dwarf irregular used as an analog of early-universe galaxies.',
    },
    summary: 'Isolated Local Group dwarf irregular galaxy studded with pink H II bubble nebulae.',
  },
  {
    id: 'm87-virgo-a',
    name: 'Messier 87 (Virgo A Supergiant)',
    category: 'galaxy',
    visualStyle: 'elliptical',
    universePos: universePosFromLy(equatorialToCartesian(187.7059, 12.3911, 53_500_000)),
    radiusM: 120_000 * LIGHT_YEAR_METERS,
    massKg: 2.4e12 * 1.98847e30,
    distanceFromEarthLy: 53_500_000,
    colors: [
      [1.0, 0.86, 0.62],
      [0.54, 0.76, 1.0],
    ],
    metrics: {
      Distance: '53.5 million ly (Virgo Core)',
      Diameter: '~240,000 ly',
      'Globular Clusters': '~12,000 (vs 150 in Milky Way)',
      Heart: 'Hosts M87* (6.5 × 10⁹ M☉ SMBH)',
    },
    reference: {
      dataset: 'NASA/ESA Hubble & Event Horizon Telescope Virgo Survey',
      epistemicStatus: 'observed',
      notes: 'Dominant supergiant elliptical galaxy at the center of the Virgo Cluster.',
    },
    summary: 'Colossal elliptical powerhouse containing ~12,000 globular clusters and M87*.',
  },
  {
    id: 'stephans-quintet',
    name: "Stephan's Quintet (HCG 92)",
    category: 'galaxy',
    visualStyle: 'colliding',
    universePos: universePosFromLy(equatorialToCartesian(338.9917, 33.96, 290_000_000)),
    radiusM: 105_000 * LIGHT_YEAR_METERS,
    massKg: 6.0e11 * 1.98847e30,
    distanceFromEarthLy: 290_000_000,
    colors: [
      [1.0, 0.82, 0.6],
      [0.88, 0.44, 0.76],
    ],
    metrics: {
      Distance: '~290 million ly (Pegasus)',
      Group: 'Compact Hickson Group 92',
      Shockwave: '2-million-K intergalactic shock front',
      Observatory: 'JWST Largest Early Mosaic',
    },
    reference: {
      dataset: 'JWST Early Release Observations — Stephan’s Quintet (2022)',
      epistemicStatus: 'observed',
      notes:
        'Five galaxies locked in a cosmic dance generating a giant shockwave in intergalactic gas.',
    },
    summary: 'Compact group of colliding galaxies sculpting shock-heated gas arcs in Pegasus.',
  },
  {
    id: 'mayalls-object',
    name: "Mayall's Object (Arp 148)",
    category: 'galaxy',
    visualStyle: 'ring',
    universePos: universePosFromLy(equatorialToCartesian(165.975, 40.85, 450_000_000)),
    radiusM: 55_000 * LIGHT_YEAR_METERS,
    massKg: 2.0e11 * 1.98847e30,
    distanceFromEarthLy: 450_000_000,
    colors: [
      [1.0, 0.85, 0.62],
      [0.48, 0.74, 1.0],
    ],
    metrics: {
      Distance: '~450 million ly (Ursa Major)',
      Span: '~110,000 ly',
      Structure: 'Expanding shockwave ring + cigar intruder',
      Catalog: 'Arp 148 Atlas of Peculiar Galaxies',
    },
    reference: {
      dataset: 'NASA/ESA Hubble Arp 148 Interacting Pair',
      epistemicStatus: 'observed',
      notes:
        'Head-on collision between two galaxies yielding a luminous starburst ring and spindle core.',
    },
    summary: 'Question-mark pair of colliding galaxies frozen mid-shockwave.',
  },
  {
    id: 'ic-1101',
    name: 'IC 1101 (Abell 2029 Supergiant)',
    category: 'galaxy',
    visualStyle: 'elliptical',
    universePos: universePosFromLy(equatorialToCartesian(227.7338, 5.7447, 1_050_000_000)),
    radiusM: 1_000_000 * LIGHT_YEAR_METERS,
    massKg: 1.0e14 * 1.98847e30,
    distanceFromEarthLy: 1_050_000_000,
    colors: [
      [1.0, 0.84, 0.56],
      [0.92, 0.64, 0.36],
    ],
    metrics: {
      Distance: '~1.05 billion ly (Virgo / Abell 2029)',
      'Halo Diameter': '~2+ million ly',
      Stars: '~100 trillion',
      Status: 'One of largest known galaxies',
    },
    reference: {
      dataset: 'NASA/IPAC NED & Abell 2029 BCG Survey',
      epistemicStatus: 'observed',
      notes:
        'Ultra-luminous cD supergiant elliptical spanning millions of light-years at Abell 2029 core.',
    },
    summary:
      'Gargantuan golden elliptical galaxy spanning millions of light-years with ~100 trillion stars.',
  },
  {
    id: 'gn-z11',
    name: 'GN-z11 (Cosmic Dawn Galaxy)',
    category: 'galaxy',
    visualStyle: 'irregular',
    universePos: universePosFromLy(equatorialToCartesian(189.1063, 62.2419, 32_000_000_000)),
    radiusM: 2_000 * LIGHT_YEAR_METERS,
    massKg: 1.0e9 * 1.98847e30,
    distanceFromEarthLy: 32_000_000_000,
    colors: [
      [1.0, 0.52, 0.3],
      [0.96, 0.72, 0.4],
    ],
    metrics: {
      Redshift: 'z = 10.6 (400 Myr post-Big Bang)',
      'Comoving Distance': '~32 billion ly (Ursa Major)',
      Core: 'Accreting early black hole candidate',
      Observatory: 'Hubble & JWST JADES / NIRSpec',
    },
    reference: {
      dataset: 'HST WFC3 / JWST NIRSpec GN-z11 (Bunker et al. 2023)',
      epistemicStatus: 'observed',
      notes: 'Record-setting cosmic dawn galaxy imaged 400 million years after the Big Bang.',
    },
    summary:
      'Fiercely star-forming primordial galaxy blazing just 400 million years after the Big Bang.',
  },
];
