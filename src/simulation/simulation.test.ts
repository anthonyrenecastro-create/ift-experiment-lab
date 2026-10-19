import test from 'node:test';
import assert from 'node:assert/strict';
import {
  rk4Step,
  generateLorenzTrajectory,
  estimateLyapunovExponent,
  DEFAULT_LORENZ_PARAMS,
} from './lorenz.ts';
import {
  generateQuantumManifold,
  executeTopologicalSurgery,
  computeEulerCharacteristic,
  predictGenus,
} from './topology.ts';
import {
  generatePairedBenchmarkSeries,
  calculateOptimizationGain,
  FIXED_CONTROL_CONFIG,
  ADAPTIVE_BASELINE_CONFIG,
} from './quantum.ts';
import {
  evaluateFn,
  computeLaplacian1D,
  computeBiharmonic1D,
  computeGradient1D,
  initializeTenFields,
  computeL2Norm,
  TEN_PDE_SPECIFICATIONS,
} from './ten_pdes.ts';
import {
  evaluateTensorElement,
  computeCouplingContraction,
  stepCoupledTenPDEs,
  computeWFBMetrics,
} from './wave_form_bridging.ts';
import {
  computeEulerFromGenus,
  computeBetti1FromGenus,
  generateGenusMesh,
  GENUS_SPECIFICATIONS,
} from './manifold_genera.ts';
import { PDE_TRACEABILITY_LEDGER, HYPOTHESIS_REGISTRY } from './traceability_ledger.ts';
import { validateBraketTask, toExecutionState } from '../services/braket.ts';

// ----------------------------------------------------
// 1. Classical Lorenz Attractor Tests
// ----------------------------------------------------
test('Lorenz RK4 step preserves finite deterministic coordinates', () => {
  const initial = { x: 1.0, y: 1.0, z: 1.0 };
  const next = rk4Step(initial, DEFAULT_LORENZ_PARAMS, 0.01);

  assert.ok(Number.isFinite(next.x), 'x coordinate is finite');
  assert.ok(Number.isFinite(next.y), 'y coordinate is finite');
  assert.ok(Number.isFinite(next.z), 'z coordinate is finite');
  assert.notDeepEqual(initial, next, 'State evolved over timestep');
});

test('Lorenz trajectory generator produces requested count of points', () => {
  const points = generateLorenzTrajectory({ x: 0.1, y: 0.0, z: 0.0 }, 50);
  assert.equal(points.length, 50);
  assert.equal(points[0].x, 0.1);
});

test('Lyapunov exponent estimation returns positive metric for chaotic trajectories', () => {
  const lambda = estimateLyapunovExponent(1e-4, 0.01, 1000, 1e-1);
  assert.ok(lambda > 0, 'Lyapunov exponent is strictly positive for chaos');
});

// ----------------------------------------------------
// 2. Ten-Field Classical PDE Engine Tests
// ----------------------------------------------------
test('Ten PDE specifications cover all 10 mathematical fields from Draft-C', () => {
  assert.equal(TEN_PDE_SPECIFICATIONS.length, 10);
  assert.equal(TEN_PDE_SPECIFICATIONS[0].name.includes('Swift'), true);
  assert.equal(TEN_PDE_SPECIFICATIONS[9].name.includes('Kuramoto'), true);
});

test('Spatial finite difference operators compute analytic derivatives accurately', () => {
  const n = 64;
  const dx = (2 * Math.PI) / n;
  const u = new Float64Array(n);
  // u(x) = sin(x) -> d^2 u / dx^2 = -sin(x)
  for (let i = 0; i < n; i++) {
    u[i] = Math.sin(i * dx);
  }

  const lap = computeLaplacian1D(u, dx, true);
  for (let i = 1; i < n - 1; i++) {
    const expected = -Math.sin(i * dx);
    assert.ok(Math.abs(lap[i] - expected) < 0.02, `Laplacian error within O(dx^2): ${lap[i]} vs ${expected}`);
  }

  const grad = computeGradient1D(u, dx, true);
  for (let i = 1; i < n - 1; i++) {
    const expected = Math.cos(i * dx);
    assert.ok(Math.abs(grad[i] - expected) < 0.02, `Gradient error within O(dx^2): ${grad[i]} vs ${expected}`);
  }
});

test('All 10 PDE operators evaluate without NaN or divergence', () => {
  const fields = initializeTenFields(32, 0.2);
  assert.equal(fields.length, 10);

  for (let f = 1; f <= 10; f++) {
    const dPhi = evaluateFn(f, fields[f - 1], 0.2);
    assert.equal(dPhi.length, 32);
    for (let i = 0; i < 32; i++) {
      assert.ok(Number.isFinite(dPhi[i]), `Field ${f} operator produced non-finite value at index ${i}`);
    }
  }
});

test('Cahn-Hilliard uncoupled mass conservation check', () => {
  const fields = initializeTenFields(32, 0.2);
  const chField = fields[6]; // Field 7 (Cahn-Hilliard)
  const initialMass = chField.reduce((a, b) => a + b, 0);

  const dPhi = evaluateFn(7, chField, 0.2);
  const integratedRate = dPhi.reduce((a, b) => a + b, 0);
  assert.ok(Math.abs(integratedRate) < 1e-6, 'Total spatial integral rate is zero under conservative divergence');
});

// ----------------------------------------------------
// 3. Wave Form Bridging (WFB) Tests
// ----------------------------------------------------
test('WFB tensor evaluates correctly across all 6 coupling modes', () => {
  const modes = [
    'none',
    'uniform_linear',
    'random_matched',
    'frequency_resonant',
    'ift_sinusoidal',
    'adaptive_tensor',
  ] as const;

  for (const mode of modes) {
    const val = evaluateTensorElement(mode, 0, 1, 2, 0.5, 1.0);
    assert.ok(Number.isFinite(val), `Tensor element is finite for mode ${mode}`);
    if (mode === 'none') {
      assert.equal(val, 0);
    }
  }
});

test('WFB coupled step advances 10 fields and computes synchronization metrics', () => {
  const fields = initializeTenFields(32, 0.2);
  const nextFields = stepCoupledTenPDEs(fields, 0.2, 0.005, 'ift_sinusoidal', 0.05, 0.1);

  assert.equal(nextFields.length, 10);
  assert.equal(nextFields[0].length, 32);

  const metrics = computeWFBMetrics(nextFields, 'ift_sinusoidal', 0.05, 1.2);
  assert.ok(metrics.crossSynchronization >= 0 && metrics.crossSynchronization <= 1.0);
  assert.ok(metrics.frequencyLockingIndex >= 0 && metrics.frequencyLockingIndex <= 1.0);
  assert.ok(metrics.spectralCoherence >= 0 && metrics.spectralCoherence <= 1.0);
});

// ----------------------------------------------------
// 4. Multi-Genus Topology & Invariant Tests (g in 0, 1, 2, 5, 12)
// ----------------------------------------------------
test('Euler characteristic and Betti-1 formula correctly handles genus 0 to 12', () => {
  const testGenera: [number, number, number][] = [
    [0, 2, 0],   // Sphere: chi=2, b1=0
    [1, 0, 2],   // Torus: chi=0, b1=2
    [2, -2, 4],  // Double-Torus: chi=-2, b1=4
    [5, -8, 10], // Pentatorus: chi=-8, b1=10
    [12, -22, 24], // Genus-12: chi=-22, b1=24!
  ];

  for (const [g, expectedChi, expectedB1] of testGenera) {
    const chi = computeEulerFromGenus(g);
    const b1 = computeBetti1FromGenus(g);
    assert.equal(chi, expectedChi, `Euler char for genus ${g}`);
    assert.equal(b1, expectedB1, `Betti 1 for genus ${g}`);
  }
});

test('Crucial constraint: For Genus 12, chi = -22 and b1 = 24 are strictly distinct', () => {
  const g12Data = generateGenusMesh(12, 36);
  assert.equal(g12Data.eulerCharacteristic, -22);
  assert.equal(g12Data.betti1, 24);
  assert.notEqual(Math.abs(g12Data.eulerCharacteristic), g12Data.betti1, 'Do not equate chi with b1');
});

test('Genus mesh generator constructs connected manifold graphs', () => {
  for (const g of [0, 1, 2, 5, 12] as const) {
    const mesh = generateGenusMesh(g, 36);
    assert.ok(mesh.nodes.length > 0, `Nodes exist for genus ${g}`);
    assert.ok(mesh.edges.length > 0, `Edges exist for genus ${g}`);
    assert.equal(mesh.betti0, 1, 'Connected single component');
  }
});

// ----------------------------------------------------
// 5. Traceability and Hypothesis Registry Tests
// ----------------------------------------------------
test('Traceability ledger contains entries for all 10 PDEs', () => {
  assert.equal(PDE_TRACEABILITY_LEDGER.length, 10);
  PDE_TRACEABILITY_LEDGER.forEach((entry, idx) => {
    assert.equal(entry.pdeIndex, idx + 1);
    assert.ok(entry.sourceEquation.length > 0);
    assert.ok(entry.implementingFunction.length > 0);
  });
});

test('Hypothesis registry defines formal hypotheses H1 through H5 with null hypotheses', () => {
  assert.equal(HYPOTHESIS_REGISTRY.length, 5);
  const ids = HYPOTHESIS_REGISTRY.map(h => h.id);
  assert.deepEqual(ids, ['H1', 'H2', 'H3', 'H4', 'H5']);
  HYPOTHESIS_REGISTRY.forEach(h => {
    assert.ok(h.nullHypothesis.length > 10, `Null hypothesis defined for ${h.id}`);
    assert.ok(h.measurableTarget.length > 5, `Measurable target defined for ${h.id}`);
    assert.equal(h.status, 'NOT_TESTED');
    assert.equal(h.reproduciblePValue, null);
  });
});

// ----------------------------------------------------
// 6. Quantum Benchmarking & Surgery Tests
// ----------------------------------------------------
test('Quantum manifold mesh generates nodes, couplers, and topological voids', () => {
  const { nodes, edges, voids } = generateQuantumManifold(false, 36);
  assert.equal(nodes.length, 36);
  assert.ok(edges.length > 36, 'Couplers exist between qubits');
  assert.equal(voids.length, 3, 'Contains alpha, beta, gamma voids');
});

test('Graph demonstration marks selected edges without changing edge count', () => {
  const { edges } = generateQuantumManifold(false, 36);
  const { modifiedEdges, cutCount, stitchedCount } = executeTopologicalSurgery(edges, 0.01);
  assert.ok(cutCount > 0, 'Cut degraded high-error couplers');
  assert.ok(stitchedCount > 0, 'Stitched boundary stabilizers');
  assert.equal(modifiedEdges.length, edges.length);
});

test('Benchmark demonstration is synthetic and does not require a predetermined advantage', () => {
  const series = generatePairedBenchmarkSeries(25);
  assert.equal(series.length, 25);
  assert.ok(series.every(metric => metric.provenance === 'SYNTHETIC_DEMONSTRATION'));
  assert.deepEqual(generatePairedBenchmarkSeries(25), series);
  const difference = calculateOptimizationGain(series);
  assert.ok(Number.isFinite(difference.meanFidelityDifference));
  assert.ok(Number.isFinite(difference.meanEntropyDifference));
});

test('AWS completion state requires a valid backend task and retrieved measurements', () => {
  const completedTask = {
    taskArn: 'arn:aws:braket:us-east-1:000000000000:quantum-task/mock',
    region: 'us-east-1',
    deviceArn: 'arn:aws:braket:us-east-1::device/quantum-simulator/amazon/sv1',
    executionStatus: 'COMPLETED',
    submittedAt: '2026-01-01T00:00:00Z',
    completedAt: '2026-01-01T00:00:01Z',
    shots: 10,
    s3OutputLocation: 's3://output/task',
    measurementResults: { measurements: [[0]], measurementCounts: null, measurementProbabilities: null },
    executionError: null,
  };
  assert.equal(toExecutionState(validateBraketTask(completedTask).executionStatus), 'COMPLETED');
  assert.throws(() => validateBraketTask({ ...completedTask, measurementResults: null }), /measurements are unavailable/);
  assert.throws(() => validateBraketTask({ ...completedTask, measurementResults: { measurements: null, measurementCounts: null, measurementProbabilities: null } }), /measurement data is missing/);
});
