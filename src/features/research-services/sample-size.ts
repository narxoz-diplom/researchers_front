/**
 * Sample size formulas behind «Іріктеу көлемін есептеу».
 *
 * - proportion: n₀ = Z² · p(1 − p) / e² (Cochran), for a share of answers in a survey;
 * - mean: n₀ = (Z · σ / e)², for an average value;
 * - groups: n = 2(Z₁₋α/₂ + Z₁₋β)² / d² + Z₁₋α/₂² / 4 per group, for comparing two group means
 *   (two-sided t-test; the last term is Guenther's correction, which matches G*Power).
 *
 * Then: finite population correction n = n₀ / (1 + (n₀ − 1) / N), design effect × deff,
 * and the expected response rate gives how many people to approach.
 */

export type SampleSizeMode = 'proportion' | 'mean' | 'groups'

export const SAMPLE_SIZE_MODES: SampleSizeMode[] = ['proportion', 'mean', 'groups']

export const CONFIDENCE_LEVELS = [90, 95, 99] as const
export type ConfidenceLevel = (typeof CONFIDENCE_LEVELS)[number]

export const POWER_LEVELS = [80, 90, 95] as const
export type PowerLevel = (typeof POWER_LEVELS)[number]

/** Cohen's conventional effect sizes for d. */
export const EFFECT_SIZES = { small: 0.2, medium: 0.5, large: 0.8 } as const

/** Two-sided z for a confidence level, i.e. Z₁₋α/₂. */
const Z_CONFIDENCE: Record<ConfidenceLevel, number> = { 90: 1.644854, 95: 1.959964, 99: 2.575829 }
/** One-sided z for power, i.e. Z₁₋β. */
const Z_POWER: Record<PowerLevel, number> = { 80: 0.841621, 90: 1.281552, 95: 1.644854 }

export interface SampleSizeAdjustments {
  /** Size of the population; leave out when it is large or unknown. */
  population?: number
  /** Design effect of cluster or multistage sampling; 1 for simple random sampling. */
  designEffect: number
  /** Share of the people approached who are expected to take part, in per cent. */
  responseRate: number
}

export type SampleSizeInput =
  | ({
      mode: 'proportion'
      confidence: ConfidenceLevel
      marginPercent: number
      proportionPercent: number
    } & SampleSizeAdjustments)
  | ({ mode: 'mean'; confidence: ConfidenceLevel; margin: number; standardDeviation: number } & SampleSizeAdjustments)
  | ({ mode: 'groups'; confidence: ConfidenceLevel; power: PowerLevel; effectSize: number } & SampleSizeAdjustments)

export interface SampleSizeResult {
  /** n₀ before any correction (per group for `groups`). */
  base: number
  /** After the finite population correction; equals `base` without a population. */
  corrected: number
  /** The sample to collect: after the design effect (per group for `groups`). */
  required: number
  /** All respondents: `required`, or both groups together for `groups`. */
  total: number
  /** How many people to approach for `total` answers at the expected response rate. */
  toApproach: number
}

const isPositive = (value: number | undefined): value is number =>
  value !== undefined && Number.isFinite(value) && value > 0

/** Rounds up, ignoring floating-point noise such as 384.0000000001. */
const ceil = (value: number) => Math.ceil(value - 1e-9)

/** The sample size for the input, or null when an input is missing or out of range. */
export function calculateSampleSize(input: SampleSizeInput): SampleSizeResult | null {
  const { designEffect, responseRate, population } = input
  if (!isPositive(designEffect) || designEffect < 1) return null
  if (!isPositive(responseRate) || responseRate > 100) return null
  if (population !== undefined && (!isPositive(population) || !Number.isInteger(population))) return null

  const z = Z_CONFIDENCE[input.confidence]
  let base: number
  switch (input.mode) {
    case 'proportion': {
      const { marginPercent, proportionPercent } = input
      if (!isPositive(marginPercent) || marginPercent >= 100) return null
      if (!isPositive(proportionPercent) || proportionPercent >= 100) return null
      const p = proportionPercent / 100
      const e = marginPercent / 100
      base = (z * z * p * (1 - p)) / (e * e)
      break
    }
    case 'mean': {
      if (!isPositive(input.margin) || !isPositive(input.standardDeviation)) return null
      base = ((z * input.standardDeviation) / input.margin) ** 2
      break
    }
    case 'groups': {
      if (!isPositive(input.effectSize)) return null
      const zPower = Z_POWER[input.power]
      base = (2 * (z + zPower) ** 2) / input.effectSize ** 2 + (z * z) / 4
      break
    }
  }

  // Comparing groups is about the effect, not the population, so no finite population correction.
  const corrected = input.mode !== 'groups' && population !== undefined ? base / (1 + (base - 1) / population) : base
  const required = ceil(corrected * designEffect)
  const total = input.mode === 'groups' ? required * 2 : required

  return {
    base: ceil(base),
    corrected: ceil(corrected),
    required,
    total,
    toApproach: ceil(total / (responseRate / 100)),
  }
}

/** Survey sizes for a few population sizes and margins of error, at 95% and p = 50%. */
export const REFERENCE_POPULATIONS = [100, 500, 1_000, 5_000, 10_000, 100_000, 1_000_000]
export const REFERENCE_MARGINS = [10, 5, 3]

export function referenceSampleSize(population: number, marginPercent: number): number {
  const result = calculateSampleSize({
    mode: 'proportion',
    confidence: 95,
    marginPercent,
    proportionPercent: 50,
    population,
    designEffect: 1,
    responseRate: 100,
  })
  return result?.required ?? 0
}

/** Reads a number typed with a comma or a dot; undefined for an empty field. */
export function parseNumber(value: string): number | undefined {
  const trimmed = value.trim().replace(/\s/g, '').replace(',', '.')
  if (trimmed === '') return undefined
  const parsed = Number(trimmed)
  return Number.isFinite(parsed) ? parsed : Number.NaN
}
