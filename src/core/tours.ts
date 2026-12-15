export interface GuidedTourStop {
  readonly targetId: string;
  readonly title: string;
  readonly narration: string;
}

export interface GuidedTour {
  readonly id: string;
  readonly name: string;
  readonly subtitle: string;
  readonly stops: readonly GuidedTourStop[];
}

/**
 * Curated scientific expeditions guiding the player from local worlds to cosmic horizons.
 */
export const GUIDED_TOURS: readonly GuidedTour[] = [
  {
    id: 'tour-solar-worlds',
    name: 'Solar System & Ocean Moons',
    subtitle: 'Earth → Moon → Mars → Europa → Saturn & Titan → 67P',
    stops: [
      {
        targetId: 'earth',
        title: 'Blue Marble & Live ISS',
        narration:
          'Homeworld Earth with Rayleigh scattering, ETOPO topography, and real-time ISS orbital telemetry.',
      },
      {
        targetId: 'moon',
        title: 'Lunar Highlands & Tycho',
        narration:
          'NASA LRO LOLA elevation span from South Pole–Aitken Basin (-9.1 km) to lunar peaks (+10.8 km).',
      },
      {
        targetId: 'mars',
        title: 'Mars: Olympus Mons & Jezero',
        narration:
          'Fly low over Mars MOLA terrain—hover into Valles Marineris or engage Rover Mode to drive on the surface.',
      },
      {
        targetId: 'europa',
        title: 'Europa Subsurface Ocean',
        narration:
          'Jupiter’s fractured water-ice moon concealing a global saltwater ocean beneath Chaos terrains.',
      },
      {
        targetId: 'titan',
        title: 'Titan’s Methane Haze',
        narration:
          'Saturn’s largest moon: 1.45 atm nitrogen atmosphere, thick orange tholin smog, and hydrocarbon seas.',
      },
      {
        targetId: 'comet-67p',
        title: 'Comet 67P/Churyumov–Gerasimenko',
        narration:
          'Bilobed contact-binary nucleus mapped by ESA Rosetta, trailing a solar-driven coma and ion tail.',
      },
    ],
  },
  {
    id: 'tour-relativity',
    name: 'Relativity & Wormhole Transit',
    subtitle: 'Bridge Alpha → Sagittarius A* → Cygnus X-1 → M87*',
    stops: [
      {
        targetId: 'wormhole-galactic-core',
        title: 'Morris–Thorne Bridge Alpha',
        narration:
          'Theoretical traversable throat in the outer Solar System—thrust into the sphere to jump 26,673 ly.',
      },
      {
        targetId: 'sagittarius-a-star',
        title: 'Sagittarius A* (4.3M M☉)',
        narration:
          'Watch gravitational time dilation drop and the Doppler-beamed accretion disk brighten; dive inside or extract.',
      },
      {
        targetId: 'cygnus-x1',
        title: 'Cygnus X-1 Binary',
        narration:
          '21.2 M☉ stellar black hole siphoning a relativistic plasma stream from blue supergiant HDE 226868.',
      },
      {
        targetId: 'm87-star',
        title: 'M87* Supermassive Jet',
        narration:
          '6.5 billion solar-mass black hole launching a 5,000-light-year relativistic jet into Virgo.',
      },
    ],
  },
  {
    id: 'tour-deep-cosmos',
    name: 'Deep Cosmos to the Horizon',
    subtitle: 'Crab Pulsar → Pillars of Creation → Andromeda → Cosmic Web → CMB',
    stops: [
      {
        targetId: 'crab-pulsar',
        title: 'Crab Pulsar (30.2 Hz)',
        narration:
          'City-sized magnetized neutron star born in SN 1054 spinning 30.2 times every second.',
      },
      {
        targetId: 'eagle-nebula',
        title: 'Pillars of Creation (M16)',
        narration:
          'Dense molecular hydrogen columns sculpted by ultraviolet radiation, 5,700 light-years away.',
      },
      {
        targetId: 'andromeda-m31',
        title: 'Andromeda Galaxy (M31)',
        narration:
          'One trillion stars 2.54 million light-years away, approaching the Milky Way at 110 km/s.',
      },
      {
        targetId: 'cosmic-web-laniakea',
        title: 'Laniakea & Cosmic Web',
        narration:
          'SDSS/2MASS large-scale galaxy filaments linking Virgo, Coma, and Shapley superclusters.',
      },
      {
        targetId: 'cmb-planck',
        title: 'Cosmic Microwave Background',
        narration:
          'The 2.7255 K surface of last scattering mapped by ESA Planck at the 46.5 Gly observable horizon.',
      },
    ],
  },
];

export function getGuidedTourById(id: string): GuidedTour | undefined {
  return GUIDED_TOURS.find((t) => t.id === id);
}
