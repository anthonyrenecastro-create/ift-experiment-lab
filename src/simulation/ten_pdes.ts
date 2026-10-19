import type { PDEFieldDescriptor, PDESimulationState } from '../types/ift.ts';

export const TEN_PDE_SPECIFICATIONS: PDEFieldDescriptor[] = [
  {
    id: 1,
    name: 'Field 1: Modified Swift–Hohenberg',
    equationName: 'Pattern Formation & Convective Stability',
    latexForm: '∂_t φ₁ = [r - (1 + ∇²)²]φ₁ - φ₁³ + ε C₁',
    physicalInterpretation: 'Models spatial symmetry breaking and Turing-like cellular convection rolls.',
    numericalOperator: 'Biharmonic damped polynomial reaction-diffusion',
    assumptions: ['Small amplitude expansion near Rayleigh critical threshold', 'Periodic lateral boundaries', 'Quenching cubic saturation'],
    stabilityConstraint: 'dt <= dx^4 / 16 for explicit biharmonic stability',
    energyConservedOrDissipated: 'Dissipative',
  },
  {
    id: 2,
    name: 'Field 2: Sine-Gordon Dynamics',
    equationName: 'Soliton Transport & Topological Kinks',
    latexForm: '∂_t² φ₂ + γ ∂_t φ₂ = c² ∇² φ₂ - sin(φ₂) + ε C₂',
    physicalInterpretation: 'Models topological solitons, dislocation propagation, and phase slipping.',
    numericalOperator: 'Browser model is a first-order scalar reduction; Python backend evolves the second-order equation with a velocity state',
    assumptions: ['Browser model omits the independent velocity state', 'Python backend uses periodic boundaries and γ = 0.15', 'Topological winding conservation depends on boundary flux'],
    stabilityConstraint: 'CFL condition: c * dt / dx <= 1.0',
    energyConservedOrDissipated: 'Driven-Dissipative',
  },
  {
    id: 3,
    name: 'Field 3: Complex Ginzburg–Landau',
    equationName: 'Spatiotemporal Chaos & Vortex Cores',
    latexForm: '∂_t φ₃ = φ₃ + (1 + i c₁)∇² φ₃ - (1 - i c₃)|φ₃|² φ₃ + ε C₃',
    physicalInterpretation: 'Universal amplitude equation for Hopf bifurcations, spiral waves, and quantum phase turbulence.',
    numericalOperator: 'Browser model projects onto a real scalar; Python backend evolves a complex-valued field',
    assumptions: ['Slowly varying complex envelope around critical mode', 'Python backend uses c₁ = c₃ = 1 defaults', 'Weak subcritical non-equilibrium drive'],
    stabilityConstraint: 'dt <= dx^2 / (4 * max(1, |c1|))',
    energyConservedOrDissipated: 'Driven-Dissipative',
  },
  {
    id: 4,
    name: 'Field 4: Higher-Order Surface Waves',
    equationName: 'Hyperbolic Capillary-Gravity Surface Waves',
    latexForm: '∂_t φ₄ = -κ ∇⁴ φ₄ + ∇·(|∇φ₄|² ∇φ₄) + ε C₄',
    physicalInterpretation: 'Models high-curvature bending elasticity and non-linear surface tension relaxation.',
    numericalOperator: 'Quasilinear 4th-order geometric curvature flow',
    assumptions: ['Small slope approximation for metric tensor', 'Bending modulus κ > 0'],
    stabilityConstraint: 'dt <= min(dx^4 / (8*κ), dx^2 / (6 * max_grad^2))',
    energyConservedOrDissipated: 'Dissipative',
  },
  {
    id: 5,
    name: 'Field 5: Logarithmic Non-Linearity',
    equationName: 'Logarithmic Quantum Wave Dynamics',
    latexForm: '∂_t φ₅ = D ∇² φ₅ + λ φ₅ ln(|φ₅|² + δ) + ε C₅',
    physicalInterpretation: 'Describes non-linear wavepacket retention without dispersion, akin to Everett/Bialynicki-Birula wave mechanics.',
    numericalOperator: 'Diffusive log-potential non-Lipschitz operator',
    assumptions: ['Regularization parameter δ = 1e-6 to avoid singularity at nodes', 'Inverted harmonic-like log well'],
    stabilityConstraint: 'dt <= dx^2 / (4*D)',
    energyConservedOrDissipated: 'Driven-Dissipative',
  },
  {
    id: 6,
    name: 'Field 6: Nonlinear Diffusion & Advection',
    equationName: 'Concentration-Dependent Transport',
    latexForm: '∂_t φ₆ = ∇·(D(φ₆) ∇φ₆) - v ∇φ₆ + ε C₆',
    physicalInterpretation: 'Density-dependent carrier diffusion with directional drift in non-homogeneous media.',
    numericalOperator: 'Advective divergence-gradient transport operator',
    assumptions: ['Diffusion coefficient D(φ) = D0 * (1 + α φ²)', 'Incompressible background flow v'],
    stabilityConstraint: 'dt <= dx^2 / (4 * max_D) and v*dt/dx <= 1.0',
    energyConservedOrDissipated: 'Dissipative',
  },
  {
    id: 7,
    name: 'Field 7: Fourth-Order Cahn–Hilliard Coupling',
    equationName: 'Phase Separation & Spinodal Decomposition',
    latexForm: '∂_t φ₇ = ∇² (φ₇³ - φ₇ - γ ∇² φ₇) + ε C₇',
    physicalInterpretation: 'Conserved order parameter dynamics governing spontaneous domain coarsening.',
    numericalOperator: 'Conservative biharmonic chemical potential laplacian',
    assumptions: ['Conserved total mass ∫ φ₇ dx = const (in uncoupled limit)', 'Ginzburg-Landau free energy gradient flow'],
    stabilityConstraint: 'dt <= dx^4 / (16 * γ)',
    energyConservedOrDissipated: 'Dissipative',
  },
  {
    id: 8,
    name: 'Field 8: Hyperbolic-Sine Interaction',
    equationName: 'Nonlinear Debye-Hückel / Sine-Laplace',
    latexForm: '∂_t φ₈ = ∇² φ₈ - α sinh(β φ₈) + ε C₈',
    physicalInterpretation: 'Models non-linear screening in strongly coupled plasmas or charge density fields.',
    numericalOperator: 'Nonlinear exponential screening reaction-diffusion',
    assumptions: ['Symmetric dual charge carriers', 'Truncation or clamping at large |φ₈| to prevent overflow'],
    stabilityConstraint: 'dt <= min(dx^2 / 4, 1 / (α * β * cosh(β * max_val)))',
    energyConservedOrDissipated: 'Dissipative',
  },
  {
    id: 9,
    name: 'Field 9: Quadratic Transport (KdV/Burgers)',
    equationName: 'Nonlinear Wave Steepening & Dispersion',
    latexForm: '∂_t φ₉ = -φ₉ ∇φ₉ + ν ∇² φ₉ - μ ∇³ φ₉ + ε C₉',
    physicalInterpretation: 'Models shock formation balanced by third-order dispersive soliton stabilization.',
    numericalOperator: 'Convective-dispersive hydrodynamic operator',
    assumptions: ['Unidirectional wave propagation along characteristic coordinate', 'Kinematic viscosity ν > 0'],
    stabilityConstraint: 'dt <= min(dx / max_u, dx^3 / (4 * μ))',
    energyConservedOrDissipated: 'Driven-Dissipative',
  },
  {
    id: 10,
    name: 'Field 10: Kuramoto–Sivashinsky Interface',
    equationName: 'Interfacial Instability & Phase Turbulence',
    latexForm: '∂_t φ₁₀ = -∇² φ₁₀ - ∇⁴ φ₁₀ - ½ |∇φ₁₀|² + ε C₁₀',
    physicalInterpretation: 'Models negative diffusion instability stabilized by 4th-order hyper-viscosity, producing intrinsic spatiotemporal chaos.',
    numericalOperator: 'Anti-diffusive biharmonic flame-front operator',
    assumptions: ['Long-wavelength destabilization with short-wavelength damping', 'Energy input at wavenumber k ~ 1/sqrt(2)'],
    stabilityConstraint: 'dt <= dx^4 / 16',
    energyConservedOrDissipated: 'Driven-Dissipative',
  },
];

// Spatial 1D difference helpers
export function computeLaplacian1D(u: Float64Array, dx: number, periodic = true): Float64Array {
  const n = u.length;
  const lap = new Float64Array(n);
  const invDx2 = 1.0 / (dx * dx);

  for (let i = 0; i < n; i++) {
    const prev = i === 0 ? (periodic ? u[n - 1] : u[0]) : u[i - 1];
    const next = i === n - 1 ? (periodic ? u[0] : u[n - 1]) : u[i + 1];
    lap[i] = (next - 2.0 * u[i] + prev) * invDx2;
  }
  return lap;
}

export function computeGradient1D(u: Float64Array, dx: number, periodic = true): Float64Array {
  const n = u.length;
  const grad = new Float64Array(n);
  const inv2Dx = 1.0 / (2.0 * dx);

  for (let i = 0; i < n; i++) {
    const prev = i === 0 ? (periodic ? u[n - 1] : u[0]) : u[i - 1];
    const next = i === n - 1 ? (periodic ? u[0] : u[n - 1]) : u[i + 1];
    grad[i] = (next - prev) * inv2Dx;
  }
  return grad;
}

export function computeBiharmonic1D(u: Float64Array, dx: number, periodic = true): Float64Array {
  const lap = computeLaplacian1D(u, dx, periodic);
  return computeLaplacian1D(lap, dx, periodic);
}

/**
 * Evaluates the decoupled differential operator F_n[phi_n] for field n (1-indexed).
 */
export function evaluateFn(
  fieldIndex: number,
  phi: Float64Array,
  dx: number
): Float64Array {
  const n = phi.length;
  const dPhi = new Float64Array(n);

  switch (fieldIndex) {
    case 1: {
      // Swift-Hohenberg: [r - (1 + ∇²)²]φ - φ³ with r = 0.3
      const r = 0.3;
      const lap = computeLaplacian1D(phi, dx);
      const biharm = computeLaplacian1D(lap, dx);
      for (let i = 0; i < n; i++) {
        // (1 + lap)^2 phi = phi + 2 lap + biharm
        const operatorL = phi[i] + 2.0 * lap[i] + biharm[i];
        dPhi[i] = r * phi[i] - operatorL - Math.pow(phi[i], 3);
      }
      break;
    }
    case 2: {
      // Sine-Gordon: c^2 ∇² φ - sin(φ) - γ v with c=1.0, γ=0.15
      const lap = computeLaplacian1D(phi, dx);
      for (let i = 0; i < n; i++) {
        dPhi[i] = 1.0 * lap[i] - Math.sin(phi[i]) - 0.15 * phi[i];
      }
      break;
    }
    case 3: {
      // Complex Ginzburg-Landau (real part projection): φ + ∇² φ - |φ|² φ - c1*lap + c3*phi^3
      const lap = computeLaplacian1D(phi, dx);
      for (let i = 0; i < n; i++) {
        const u = phi[i];
        dPhi[i] = u + 1.2 * lap[i] - 1.1 * u * u * u;
      }
      break;
    }
    case 4: {
      // Surface dynamics: -κ ∇⁴ φ + ∇·(|∇φ|² ∇φ)
      const biharm = computeBiharmonic1D(phi, dx);
      const grad = computeGradient1D(phi, dx);
      const flux = new Float64Array(n);
      for (let i = 0; i < n; i++) {
        flux[i] = Math.pow(grad[i], 3);
      }
      const divFlux = computeGradient1D(flux, dx);
      for (let i = 0; i < n; i++) {
        dPhi[i] = -0.5 * biharm[i] + divFlux[i];
      }
      break;
    }
    case 5: {
      // Logarithmic non-linearity: D ∇² φ + λ φ ln(φ² + δ)
      const lap = computeLaplacian1D(phi, dx);
      const delta = 1e-6;
      for (let i = 0; i < n; i++) {
        const val = phi[i];
        const logTerm = Math.log(val * val + delta);
        dPhi[i] = 0.8 * lap[i] + 0.4 * val * logTerm;
      }
      break;
    }
    case 6: {
      // Nonlinear diffusion: ∇·(D(φ) ∇φ) - v ∇φ with D(φ) = 0.5 * (1 + 0.2*φ²)
      const grad = computeGradient1D(phi, dx);
      const flux = new Float64Array(n);
      for (let i = 0; i < n; i++) {
        const dCoeff = 0.5 * (1.0 + 0.2 * phi[i] * phi[i]);
        flux[i] = dCoeff * grad[i];
      }
      const divFlux = computeGradient1D(flux, dx);
      for (let i = 0; i < n; i++) {
        dPhi[i] = divFlux[i] - 0.25 * grad[i];
      }
      break;
    }
    case 7: {
      // Cahn-Hilliard: ∇² (φ³ - φ - γ ∇² φ) with γ = 0.2
      const lap = computeLaplacian1D(phi, dx);
      const chemPot = new Float64Array(n);
      for (let i = 0; i < n; i++) {
        chemPot[i] = Math.pow(phi[i], 3) - phi[i] - 0.2 * lap[i];
      }
      const dChem = computeLaplacian1D(chemPot, dx);
      for (let i = 0; i < n; i++) {
        dPhi[i] = dChem[i];
      }
      break;
    }
    case 8: {
      // Hyperbolic-sine: ∇² φ - α sinh(β φ)
      const lap = computeLaplacian1D(phi, dx);
      for (let i = 0; i < n; i++) {
        // clamp argument to prevent overflow
        const clampedArg = Math.max(-10, Math.min(10, 0.8 * phi[i]));
        dPhi[i] = 1.0 * lap[i] - 0.5 * Math.sinh(clampedArg);
      }
      break;
    }
    case 9: {
      // KdV / Burgers: -φ ∇φ + ν ∇² φ - μ ∇³ φ
      const grad = computeGradient1D(phi, dx);
      const lap = computeLaplacian1D(phi, dx);
      const thirdDeriv = computeGradient1D(lap, dx);
      for (let i = 0; i < n; i++) {
        dPhi[i] = -phi[i] * grad[i] + 0.1 * lap[i] - 0.05 * thirdDeriv[i];
      }
      break;
    }
    case 10: {
      // Kuramoto-Sivashinsky: -∇² φ - ∇⁴ φ - 0.5*(∇φ)²
      const lap = computeLaplacian1D(phi, dx);
      const biharm = computeLaplacian1D(lap, dx);
      const grad = computeGradient1D(phi, dx);
      for (let i = 0; i < n; i++) {
        dPhi[i] = -lap[i] - biharm[i] - 0.5 * grad[i] * grad[i];
      }
      break;
    }
    default:
      dPhi.fill(0);
  }

  return dPhi;
}

/**
 * Initializes 10 fields on a 1D grid with physically distinct perturbations.
 */
export function initializeTenFields(gridPoints = 64, dx = 0.2): Float64Array[] {
  const fields: Float64Array[] = [];

  for (let f = 1; f <= 10; f++) {
    const arr = new Float64Array(gridPoints);
    for (let i = 0; i < gridPoints; i++) {
      const x = (i - gridPoints / 2) * dx;
      switch (f) {
        case 1:
          // Swift-Hohenberg seeding: multi-mode sinusoid
          arr[i] = 0.4 * Math.cos(x) + 0.1 * Math.sin(3 * x);
          break;
        case 2:
          // Sine-Gordon: 4 * arctan(exp(x)) kink
          arr[i] = 4.0 * Math.atan(Math.exp(x * 0.8));
          break;
        case 3:
          // Complex Ginzburg-Landau: localized wave packet
          arr[i] = Math.exp(-0.2 * x * x) * Math.cos(2.0 * x);
          break;
        case 4:
          // Surface wave: droplet profile
          arr[i] = 0.8 * Math.exp(-0.5 * x * x);
          break;
        case 5:
          // Logarithmic: Gaussian bell
          arr[i] = 0.5 * Math.exp(-0.3 * x * x);
          break;
        case 6:
          // Diffusion step function
          arr[i] = 0.5 * (1.0 + Math.tanh(x));
          break;
        case 7:
          // Cahn-Hilliard random spinodal noise
          arr[i] = 0.1 * Math.sin(i * 1.7) * Math.cos(i * 0.9);
          break;
        case 8:
          // Hyperbolic-sine dipole
          arr[i] = 0.6 * (Math.exp(-0.5 * Math.pow(x - 2, 2)) - Math.exp(-0.5 * Math.pow(x + 2, 2)));
          break;
        case 9:
          // Soliton sech^2 profile for KdV
          const sech = 1.0 / Math.cosh(0.8 * x);
          arr[i] = 1.2 * sech * sech;
          break;
        case 10:
          // Kuramoto-Sivashinsky perturbed flat front
          arr[i] = 0.2 * Math.sin(0.5 * x) + 0.05 * Math.cos(2.0 * x);
          break;
      }
    }
    fields.push(arr);
  }

  return fields;
}

/**
 * Computes L2 Norm of a 1D field: sqrt( sum(phi^2 * dx) )
 */
export function computeL2Norm(phi: Float64Array, dx: number): number {
  let sum = 0;
  for (let i = 0; i < phi.length; i++) {
    sum += phi[i] * phi[i];
  }
  return Math.sqrt(sum * dx);
}
