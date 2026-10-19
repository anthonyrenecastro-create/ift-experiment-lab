import type { GenusChoice, GenusGeometryData, ManifoldNode, ManifoldEdge } from '../types/ift.ts';

export const GENUS_SPECIFICATIONS: Record<GenusChoice, {
  name: string;
  genus: GenusChoice;
  eulerChar: number;
  betti0: number;
  betti1: number;
  betti2: number;
  spectralGap: number;
  description: string;
}> = {
  0: {
    name: 'Genus 0 (Riemannian Sphere S²)',
    genus: 0,
    eulerChar: 2,
    betti0: 1,
    betti1: 0,
    betti2: 1,
    spectralGap: 1.45,
    description: 'Simply connected surface with no non-contractible 1-cycles. Zero topological protection against local noise.',
  },
  1: {
    name: 'Genus 1 (Standard Torus T²)',
    genus: 1,
    eulerChar: 0,
    betti0: 1,
    betti1: 2,
    betti2: 1,
    spectralGap: 0.88,
    description: 'Flat torus supporting two independent homology cycles (meridian & longitude), equivalent to standard Toric Code.',
  },
  2: {
    name: 'Genus 2 (Double-Torus Σ₂)',
    genus: 2,
    eulerChar: -2,
    betti0: 1,
    betti1: 4,
    betti2: 1,
    spectralGap: 0.62,
    description: 'Hyperbolic surface with 4 non-contractible 1-cycles. Shields two logical qubits with non-local Wilson loops.',
  },
  5: {
    name: 'Genus 5 (Pentatorus Σ₅)',
    genus: 5,
    eulerChar: -8,
    betti0: 1,
    betti1: 10,
    betti2: 1,
    spectralGap: 0.38,
    description: 'High-genus multi-handle surface supporting 5 logical qubits (b₁ = 10) with multi-partition error syndrome distribution.',
  },
  12: {
    name: 'Genus 12 (Dodecahedral Surface Σ₁₂)',
    genus: 12,
    eulerChar: -22,
    betti0: 1,
    betti1: 24,
    betti2: 1,
    spectralGap: 0.18,
    description: 'Closed orientable genus-12 surface: χ = 2 - 2(12) = -22, b₁ = 24. Do not confuse χ = -22 with the first Betti number b₁ = 24!',
  },
};

/**
 * Computes exact Euler characteristic: chi = 2 - 2g
 */
export function computeEulerFromGenus(g: number): number {
  return 2 - 2 * g;
}

/**
 * Computes first Betti number for a closed connected orientable surface: b_1 = 2g
 */
export function computeBetti1FromGenus(g: number): number {
  return 2 * g;
}

/**
 * Procedurally generates 3D nodes and edges for any chosen genus g in {0, 1, 2, 5, 12}.
 */
export function generateGenusMesh(genus: GenusChoice, nodeCount = 36): GenusGeometryData {
  const spec = GENUS_SPECIFICATIONS[genus];
  const nodes: ManifoldNode[] = [];
  const edges: ManifoldEdge[] = [];

  if (genus === 0) {
    // Sphere: Fibonacci spiral sphere
    const phi = (1 + Math.sqrt(5)) / 2;
    for (let i = 0; i < nodeCount; i++) {
      const theta = 2 * Math.PI * i / phi;
      const y = 1 - (i / (nodeCount - 1)) * 2;
      const radius = Math.sqrt(Math.max(0, 1 - y * y));
      const x = Math.cos(theta) * radius * 12;
      const z = Math.sin(theta) * radius * 12;

      nodes.push({
        id: `g0_node_${i}`,
        x,
        y: y * 12,
        z,
        qubitIndex: i,
        coherenceTime: 45.0,
        phaseAngle: theta,
        curvature: 1.0, // positive constant curvature
      });
    }

    // Nearest neighbors on sphere
    for (let i = 0; i < nodeCount; i++) {
      const next = (i + 1) % nodeCount;
      const skip = (i + 3) % nodeCount;
      edges.push({
        id: `g0_e_${i}_${next}`,
        source: nodes[i].id,
        target: nodes[next].id,
        couplingStrength: 0.85,
        errorProbability: 0.015,
      });
      edges.push({
        id: `g0_e_${i}_${skip}`,
        source: nodes[i].id,
        target: nodes[skip].id,
        couplingStrength: 0.80,
        errorProbability: 0.018,
      });
    }
  } else {
    // Multi-handle surface (genus g >= 1)
    const handles = genus;
    const nodesPerHandle = Math.floor(nodeCount / Math.max(1, handles));
    let index = 0;

    for (let h = 0; h < handles; h++) {
      // Position handles radially around center
      const handleAngle = (h / handles) * Math.PI * 2;
      const handleRadius = handles === 1 ? 0 : 12;
      const hCenterX = Math.cos(handleAngle) * handleRadius;
      const hCenterZ = Math.sin(handleAngle) * handleRadius;

      for (let i = 0; i < nodesPerHandle; i++) {
        const theta = (i / nodesPerHandle) * Math.PI * 2;
        const ringR = 4.0;
        const tubeR = 2.0;

        const x = hCenterX + (ringR + tubeR * Math.cos(theta)) * Math.cos(theta);
        const y = tubeR * Math.sin(theta);
        const z = hCenterZ + (ringR + tubeR * Math.cos(theta)) * Math.sin(theta);

        nodes.push({
          id: `g${genus}_node_${index}`,
          x,
          y,
          z,
          qubitIndex: index,
          coherenceTime: 70.0 + (genus * 2.5),
          phaseAngle: theta,
          curvature: genus > 1 ? -0.25 * genus : 0.0,
          isSyndromeNode: index % 5 === 0,
        });

        index++;
      }
    }

    // Connect intra-handle rings
    for (let h = 0; h < handles; h++) {
      const start = h * nodesPerHandle;
      for (let i = 0; i < nodesPerHandle; i++) {
        const cur = start + i;
        const next = start + ((i + 1) % nodesPerHandle);
        if (cur < nodes.length && next < nodes.length) {
          edges.push({
            id: `e_intra_${cur}_${next}`,
            source: nodes[cur].id,
            target: nodes[next].id,
            couplingStrength: 0.94,
            errorProbability: 0.002,
          });
        }
      }
    }

    // Bridge adjacent handles to create connected high-genus surface
    if (handles > 1) {
      for (let h = 0; h < handles; h++) {
        const nextH = (h + 1) % handles;
        const srcNode = h * nodesPerHandle;
        const tgtNode = nextH * nodesPerHandle;
        if (srcNode < nodes.length && tgtNode < nodes.length) {
          edges.push({
            id: `bridge_${h}_${nextH}`,
            source: nodes[srcNode].id,
            target: nodes[tgtNode].id,
            couplingStrength: 0.98,
            errorProbability: 0.001,
          });
        }
      }
    }
  }

  // Calculate curvature and defect density
  const curvatureMean = genus === 0 ? 1.0 : genus === 1 ? 0.0 : -(genus * 0.18);
  const defectDensity = Math.max(0.01, 0.12 - (genus * 0.008));

  return {
    genus,
    name: spec.name,
    eulerCharacteristic: spec.eulerChar,
    betti0: spec.betti0,
    betti1: spec.betti1,
    betti2: spec.betti2,
    laplacianSpectralGap: spec.spectralGap,
    nodes,
    edges,
    curvatureMean: parseFloat(curvatureMean.toFixed(3)),
    defectDensity: parseFloat(defectDensity.toFixed(3)),
  };
}
