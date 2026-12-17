/**
 * Interactive benches an experiment can embed. Each key maps to a
 * developer-maintained React component (src/components/lab/benches); editors
 * only choose a key, so no admin-provided code is ever executed.
 */
export const SIMULATIONS = {
  pendulum: { label: 'Simple pendulum — period, length and gravity' },
  'zero-shadow': { label: 'Noon Sun over Rajkot — zero shadow days' },
  refraction: { label: 'Refraction of light — Snell’s law and total internal reflection' },
  'ohms-law': { label: 'Ohm’s law — current, voltage and resistance' },
} as const;

export type SimulationKey = keyof typeof SIMULATIONS;

export function isSimulationKey(value: unknown): value is SimulationKey {
  return typeof value === 'string' && Object.prototype.hasOwnProperty.call(SIMULATIONS, value);
}

export const EXPERIMENT_LEVELS = ['introductory', 'intermediate', 'advanced'] as const;
export type ExperimentLevel = (typeof EXPERIMENT_LEVELS)[number];

export function isExperimentLevel(value: unknown): value is ExperimentLevel {
  return typeof value === 'string' && (EXPERIMENT_LEVELS as readonly string[]).includes(value);
}
