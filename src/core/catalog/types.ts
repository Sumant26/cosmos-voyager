import type { KeplerianElements } from '../orbits';
import type { UniversePos } from '../math64';

/**
 * Epistemic classification required for every object & phenomenon:
 * - 'observed': Directly measured parameters from mission/telescope catalogs.
 * - 'simulated': Physical simulation constrained by observed mass/radius/temp.
 * - 'theoretical': Mathematical solutions of General Relativity beyond direct observation.
 */
export type EpistemicStatus = 'observed' | 'simulated' | 'theoretical';

export type DestinationCategory =
  | 'star'
  | 'planet'
  | 'dwarf_planet'
  | 'moon'
  | 'exoplanet'
  | 'blackhole'
  | 'wormhole'
  | 'pulsar'
  | 'magnetar'
  | 'quasar'
  | 'nebula'
  | 'cluster'
  | 'asteroid'
  | 'comet'
  | 'spacecraft'
  | 'galaxy'
  | 'cosmic_web'
  | 'cmb';

export interface ScientificReference {
  readonly dataset: string;
  readonly sourceUrl?: string;
  readonly epistemicStatus: EpistemicStatus;
  readonly notes: string;
}

export interface PlanetaryLandmark {
  readonly name: string;
  readonly latDeg: number;
  readonly lonDeg: number;
  /** Peak (+m) or basin (-m) prominence relative to planetary datum. */
  readonly elevationM: number;
  /** Angular radius on sphere in degrees. */
  readonly radiusDeg: number;
  /** Optional elongation aspect for rift valleys like Valles Marineris. */
  readonly kind: 'mountain' | 'crater' | 'canyon' | 'basin' | 'landing_site';
  readonly description: string;
}

export interface AtmosphereSpec {
  readonly present: boolean;
  readonly surfacePressureAtm: number;
  readonly scaleHeightM: number;
  /** Rayleigh/scatter tint in linear sRGB 0..1. */
  readonly scatterColor: readonly [number, number, number];
  readonly hazeColor: readonly [number, number, number];
  readonly composition: string;
}

export interface PlanetPalette {
  readonly lowColor: readonly [number, number, number];
  readonly midColor: readonly [number, number, number];
  readonly highColor: readonly [number, number, number];
  readonly polarColor: readonly [number, number, number];
  readonly oceanColor?: readonly [number, number, number];
  readonly oceanLevelM?: number;
  readonly bandColors?: readonly (readonly [number, number, number])[];
  readonly ringInnerRadiusRatio?: number;
  readonly ringOuterRadiusRatio?: number;
  readonly ringColor?: readonly [number, number, number];
  readonly hasClouds?: boolean;
  readonly hasCityLights?: boolean;
}

export interface PlanetRecord {
  readonly id: string;
  readonly name: string;
  readonly category: 'planet' | 'dwarf_planet' | 'moon' | 'exoplanet';
  readonly parentId: string;
  readonly radiusM: number;
  readonly massKg: number;
  readonly axialTiltDeg: number;
  readonly rotationPeriodHours: number;
  readonly surfaceGravityMs2: number;
  readonly meanTempK: number;
  readonly minElevationM: number;
  readonly maxElevationM: number;
  readonly seed: number;
  readonly isGasGiant: boolean;
  readonly orbit?: KeplerianElements;
  /** For exoplanets or distant bodies anchored outside the Solar System. */
  readonly anchorUniversePos?: UniversePos;
  readonly atmosphere: AtmosphereSpec;
  readonly palette: PlanetPalette;
  readonly landmarks: readonly PlanetaryLandmark[];
  readonly reference: ScientificReference;
  readonly summary: string;
}

export interface StarRecord {
  readonly id: string;
  readonly name: string;
  readonly raDeg: number;
  readonly decDeg: number;
  readonly distanceLy: number;
  readonly apparentMag: number;
  readonly absoluteMag: number;
  readonly spectralType: string;
  readonly temperatureK: number;
  readonly radiusSolar: number;
  readonly massSolar: number;
  /** Proper motion in Right Ascension (mas/yr) and Declination (mas/yr), Gaia DR3 / Hipparcos. */
  readonly pmRaMasYr?: number;
  readonly pmDecMasYr?: number;
  readonly reference: ScientificReference;
}

export interface BlackHoleRecord {
  readonly id: string;
  readonly name: string;
  readonly universePos: UniversePos;
  readonly massKg: number;
  readonly spinDimensionless: number;
  readonly distanceFromEarthLy: number;
  readonly inclinationDeg: number;
  readonly accretionDiskInnerRg: number;
  readonly accretionDiskOuterRg: number;
  readonly accretionTempK: number;
  readonly hasRelativisticJet: boolean;
  readonly companionStar?: string;
  readonly reference: ScientificReference;
  readonly summary: string;
}

export interface WormholeRecord {
  readonly id: string;
  readonly name: string;
  readonly entrancePos: UniversePos;
  readonly exitPos: UniversePos;
  readonly throatRadiusM: number;
  readonly destinationLabel: string;
  readonly entranceLabel: string;
  readonly reference: ScientificReference;
  readonly summary: string;
}

export interface SpaceObjectRecord {
  readonly id: string;
  readonly name: string;
  readonly category:
    | 'pulsar'
    | 'magnetar'
    | 'quasar'
    | 'nebula'
    | 'cluster'
    | 'asteroid'
    | 'comet'
    | 'spacecraft'
    | 'galaxy'
    | 'cosmic_web'
    | 'cmb';
  readonly visualStyle?:
    | 'spiral'
    | 'barred_spiral'
    | 'elliptical'
    | 'ring'
    | 'irregular'
    | 'colliding'
    | 'tadpole'
    | 'planetary_nebula'
    | 'diffuse_nebula'
    | 'metallic'
    | 'contact_binary'
    | 'cigar';
  readonly universePos: UniversePos;
  readonly parentId?: string;
  readonly orbit?: KeplerianElements;
  readonly radiusM: number;
  readonly massKg?: number;
  readonly distanceFromEarthLy: number;
  /** Pulsar spin frequency in Hz (rotations/sec). */
  readonly spinFrequencyHz?: number;
  /** Magnetic axis tilt relative to spin axis in degrees. */
  readonly magneticTiltDeg?: number;
  /** Visual colors (primary, secondary) in 0..1 RGB. */
  readonly colors: readonly [readonly [number, number, number], readonly [number, number, number]];
  readonly metrics: Readonly<Record<string, string>>;
  readonly reference: ScientificReference;
  readonly summary: string;
}

export interface DestinationEntry {
  readonly id: string;
  readonly name: string;
  readonly category: DestinationCategory;
  readonly subtitle: string;
  readonly recommendedApproachDistanceM: number;
  readonly epistemicStatus: EpistemicStatus;
  readonly dataSource: string;
}
