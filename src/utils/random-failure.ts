import { env } from '../config/env.config';

export function simulateRandomFailure(): void {
  if (!env.simulation.enabled) return;

  if (Math.random() < env.simulation.failureRate) {
    throw new Error('[SIMULATED] Random failure during order processing');
  }
}
