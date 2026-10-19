import type { BenchmarkMetrics, ConfigData } from '../types/ift.ts';

export const FIXED_CONTROL_CONFIG: ConfigData = {
  experiment_id: "exp_ift_lorenz_ctrl_001",
  name: "fixed_control.json",
  research_mode: "mode_a_reference",
  target_manifold: "rigid_rectangular_torus",
  genus: 1,
  circuit_optimization: {
    engine: "not_configured",
    max_two_qubit_depth: 0,
    adaptive_reweaving: false,
    noise_threshold: 0.025,
  },
  tda_parameters: {
    max_filtration_epsilon: 5.0,
    betti_tolerance: 0.05,
    surgery_iterations: 0,
  },
  hardware_spec: {
    target_backend: "not_configured",
    average_t1_us: 0,
    average_t2_us: 0,
    two_qubit_gate_error: 0,
  },
};

export const ADAPTIVE_BASELINE_CONFIG: ConfigData = {
  experiment_id: "exp_ift_lorenz_adapt_002",
  name: "adaptive_baseline.json",
  research_mode: "mode_c_quantum_hybrid",
  target_manifold: "high_genus_riemannian_surface_g2",
  genus: 2,
  circuit_optimization: {
    engine: "not_configured",
    max_two_qubit_depth: 0,
    adaptive_reweaving: true,
    noise_threshold: 0.005,
  },
  tda_parameters: {
    max_filtration_epsilon: 6.5,
    betti_tolerance: 0.01,
    surgery_iterations: 3,
  },
  hardware_spec: {
    target_backend: "not_configured",
    average_t1_us: 0,
    average_t2_us: 0,
    two_qubit_gate_error: 0,
  },
};

/**
 * Generate an illustrative synthetic series for testing the comparison UI.
 * These values are not measurements and do not model a claimed advantage.
 */
export function generatePairedBenchmarkSeries(steps: number = 30): BenchmarkMetrics[] {
  const metrics: BenchmarkMetrics[] = [];

  for (let i = 0; i < steps; i++) {
    const depth = (i + 1) * 4;

    const baseFidelity = Math.max(0.5, Math.min(0.99, 0.96 - 0.01 * Math.sqrt(depth) + 0.02 * Math.sin(i * 0.6)));
    const hardwareFidelity = baseFidelity;
    const optimizedFidelity = Math.max(0, Math.min(1, baseFidelity + 0.012 * Math.sin(i * 1.7)));
    const baseEntropy = Math.max(0, Math.min(1, 0.12 + depth * 0.004 + 0.02 * Math.sin(i * 0.4)));
    const hardwareEntropy = baseEntropy;
    const optimizedEntropy = Math.max(0, Math.min(1, baseEntropy + 0.015 * Math.sin(i * 1.3)));
    const baseSyndromeRate = Math.max(0, Math.min(1, 0.1 + depth * 0.003 + 0.02 * Math.cos(i * 0.3)));
    const syndromeRateHardware = baseSyndromeRate;
    const syndromeRateOptimized = Math.max(0, Math.min(1, baseSyndromeRate + 0.02 * Math.sin(i * 1.1)));

    metrics.push({
      timestamp: i * 1000,
      depth,
      hardwareFidelity,
      optimizedFidelity,
      hardwareEntropy,
      optimizedEntropy,
      syndromeRateHardware,
      syndromeRateOptimized,
      provenance: 'SYNTHETIC_DEMONSTRATION',
    });
  }

  return metrics;
}

/**
 * Returns descriptive paired differences for the synthetic UI illustration.
 */
export function calculateOptimizationGain(metrics: BenchmarkMetrics[]): {
  meanFidelityDifference: number;
  meanEntropyDifference: number;
} {
  if (metrics.length === 0) {
    return { meanFidelityDifference: 0, meanEntropyDifference: 0 };
  }

  const mean = (values: number[]) => values.reduce((sum, value) => sum + value, 0) / values.length;
  return {
    meanFidelityDifference: mean(metrics.map(metric => metric.optimizedFidelity - metric.hardwareFidelity)),
    meanEntropyDifference: mean(metrics.map(metric => metric.optimizedEntropy - metric.hardwareEntropy)),
  };
}
