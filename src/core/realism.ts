import { AU_METERS, clamp } from './constants';

export interface RealismMetricsInput {
  readonly prevHullTempK: number;
  readonly speedMs: number;
  readonly solarDistanceM: number;
  readonly nearestPlanetAltM: number | null;
  readonly nearestPlanetAtmoAtm: number;
  readonly nearestPlanetScaleHeightM: number;
  readonly nearestObjectId: string | null;
  readonly blackHolePhase: string;
  readonly dtSeconds: number;
}

export interface RealismMetricsOutput {
  readonly hullTempK: number;
  readonly radiationMsvHr: number;
  readonly deltaVStepMs: number;
}

/**
 * Compute physically motivated spacecraft hull thermal load, ambient radiation dose,
 * and delta-v expenditure step for optional Realism Mode telemetry.
 */
export function stepRealismMetrics(input: RealismMetricsInput): RealismMetricsOutput {
  const dt = clamp(input.dtSeconds, 0, 0.1);

  // 1. Equilibrium radiative temperature from inverse-square solar flux
  const distAu = Math.max(input.solarDistanceM / AU_METERS, 0.04);
  const solarEqTempK = clamp(278 / Math.sqrt(distAu), 3.0, 2_200);

  // 2. Aerothermal entry heating inside dense planetary atmospheres
  let aeroHeatK = 0;
  if (
    input.nearestPlanetAltM !== null &&
    input.nearestPlanetAltM >= 0 &&
    input.nearestPlanetAtmoAtm > 1e-4 &&
    input.nearestPlanetScaleHeightM > 0
  ) {
    const scaleHeights = input.nearestPlanetAltM / input.nearestPlanetScaleHeightM;
    if (scaleHeights < 10) {
      const densityFactor = input.nearestPlanetAtmoAtm * Math.exp(-scaleHeights);
      const speedKmS = Math.min(input.speedMs / 1000, 35);
      aeroHeatK = clamp(densityFactor * speedKmS * speedKmS * 4.5, 0, 2_400);
    }
  }

  const targetTempK = Math.max(solarEqTempK, 240) + aeroHeatK;
  const hullTempK =
    input.prevHullTempK + (targetTempK - input.prevHullTempK) * (1 - Math.exp(-dt * 1.8));

  // 3. Ambient ionizing radiation dose (mSv/hr)
  let radiationMsvHr = 0.05; // Deep-space GCR baseline
  if (distAu < 0.25) {
    radiationMsvHr += 1.2 / (distAu * distAu);
  }
  if (
    input.nearestObjectId === 'jupiter' ||
    input.nearestObjectId === 'io' ||
    input.nearestObjectId === 'europa'
  ) {
    radiationMsvHr += 18.5; // Jovian trapped radiation belt
  } else if (input.nearestObjectId === 'sgr-1806-20' || input.nearestObjectId === 'quasar-3c-273') {
    radiationMsvHr += 140.0;
  }
  if (input.blackHolePhase !== 'outside') {
    radiationMsvHr += 85.0;
  }

  const deltaVStepMs = input.speedMs > 1 ? Math.min(input.speedMs * 0.0005 * dt, 50) : 0;

  return {
    hullTempK,
    radiationMsvHr,
    deltaVStepMs,
  };
}
