export type ResearchMode = 'mode_a_reference' | 'mode_b_classical_pde' | 'mode_c_quantum_hybrid';

export type ConfigMode = 'fixed_control.json' | 'adaptive_baseline.json' | 'classical_ten_pde.json';

export type GenusChoice = 0 | 1 | 2 | 5 | 12;

export interface LorenzParams {
  sigma: number; // Prandtl number
  rho: number;   // Rayleigh number
  beta: number;  // Geometric factor
  dt: number;
  speed: number;
}

export interface ManifoldNode {
  id: string;
  x: number;
  y: number;
  z: number;
  qubitIndex: number;
  coherenceTime: number; // microseconds
  phaseAngle: number;
  curvature: number;
  isSyndromeNode?: boolean;
}

export interface ManifoldEdge {
  id: string;
  source: string;
  target: string;
  couplingStrength: number;
  isCut?: boolean;
  isStitched?: boolean;
  errorProbability: number;
}

export interface TopologicalVoid {
  id: string;
  name: string;
  center: [number, number, number];
  radius: number;
  betti: {
    b0: number; // connected components
    b1: number; // 1D tunnels / cycles
    b2: number; // 2D cavities / voids
  };
  persistence: {
    birth: number;
    death: number;
    lifetime: number;
    confidence: number;
  };
  description: string;
  genusContribution: number;
}

export interface GenusGeometryData {
  genus: GenusChoice;
  name: string;
  eulerCharacteristic: number; // chi = 2 - 2g
  betti0: number; // 1
  betti1: number; // 2g
  betti2: number; // 1 (closed orientable)
  laplacianSpectralGap: number;
  nodes: ManifoldNode[];
  edges: ManifoldEdge[];
  curvatureMean: number;
  defectDensity: number;
}

export interface PDEFieldDescriptor {
  id: number;
  name: string;
  equationName: string;
  latexForm: string;
  physicalInterpretation: string;
  numericalOperator: string;
  assumptions: string[];
  stabilityConstraint: string;
  energyConservedOrDissipated: 'Dissipative' | 'Hamiltonian/Conservative' | 'Driven-Dissipative';
}

export type WFBCouplingMode =
  | 'none'
  | 'uniform_linear'
  | 'random_matched'
  | 'frequency_resonant'
  | 'ift_sinusoidal'
  | 'adaptive_tensor';

export interface WFBMetrics {
  couplingMode: WFBCouplingMode;
  couplingStrengthEpsilon: number;
  crossSynchronization: number; // 0 to 1
  frequencyLockingIndex: number; // 0 to 1
  spectralCoherence: number; // 0 to 1
  energyTransferFlux: number; // J/s
  computationalOverheadMs: number;
  isAdvantageousOverLinear: boolean;
}

export interface PDESimulationState {
  step: number;
  time: number;
  fields: Float64Array[]; // 10 fields, spatial points
  gridPoints: number;
  dx: number;
  dt: number;
  l2Norms: number[];
  energyTotal: number;
  divergenceDetected: boolean;
}

export type ProvenanceCategory =
  | 'SYNTHETIC_DEMONSTRATION'
  | 'NUMERICAL_SIMULATION'
  | 'CLOUD_QUANTUM_SIMULATION'
  | 'PHYSICAL_HARDWARE_MEASUREMENT'
  | 'INDEPENDENTLY_REPLICATED';

export interface BenchmarkMetrics {
  timestamp: number;
  depth: number;
  hardwareFidelity: number;
  optimizedFidelity: number;
  hardwareEntropy: number;
  optimizedEntropy: number;
  syndromeRateHardware: number;
  syndromeRateOptimized: number;
  provenance: ProvenanceCategory;
}

export interface HypothesisEntry {
  id: string; // e.g. H1, H2, H3, H4, H5
  title: string;
  draftCSpec: string;
  measurableTarget: string;
  nullHypothesis: string;
  conventionalBaseline: string;
  status: 'SUPPORTED_IN_BOUNDED_REGIME' | 'FALSIFIED_UNDER_RESOLUTION' | 'INCONCLUSIVE_NO_ADVANTAGE' | 'TESTING';
  empiricalResult: string;
  confidenceInterval: string;
  reproduciblePValue: number;
}

export interface TraceabilityEntry {
  pdeIndex: number;
  fieldCode: string;
  sourceEquation: string;
  variablesDefined: string[];
  numericalOperator: string;
  implementingFunction: string;
  testFunction: string;
  status: 'STABLE_CONVERGED' | 'CONDITIONAL_STABILITY' | 'DISSIPATIVE_VERIFIED';
  assumptions: string;
}

export interface ConfigData {
  experiment_id: string;
  name: string;
  research_mode: ResearchMode;
  target_manifold: string;
  genus: number;
  circuit_optimization: {
    engine: string;
    max_two_qubit_depth: number;
    adaptive_reweaving: boolean;
    noise_threshold: number;
  };
  tda_parameters: {
    max_filtration_epsilon: number;
    betti_tolerance: number;
    surgery_iterations: number;
  };
  hardware_spec: {
    target_backend: string;
    average_t1_us: number;
    average_t2_us: number;
    two_qubit_gate_error: number;
  };
}

export interface DeploymentLog {
  id: string;
  timestamp: string;
  stage: 'init' | 'iam' | 'braket' | 's3' | 'lambda' | 'complete' | 'error';
  message: string;
}

