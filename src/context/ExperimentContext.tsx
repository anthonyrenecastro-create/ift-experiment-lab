import React, { createContext, useContext, useState, useEffect, useMemo } from 'react';
import {
  ResearchMode,
  ConfigMode,
  GenusChoice,
  LorenzParams,
  ManifoldNode,
  ManifoldEdge,
  TopologicalVoid,
  BenchmarkMetrics,
  ConfigData,
  WFBCouplingMode,
  WFBMetrics,
  GenusGeometryData,
} from '../types/ift.ts';
import { DEFAULT_LORENZ_PARAMS } from '../simulation/lorenz.ts';
import {
  generateQuantumManifold,
  executeTopologicalSurgery,
} from '../simulation/topology.ts';
import {
  FIXED_CONTROL_CONFIG,
  ADAPTIVE_BASELINE_CONFIG,
  generatePairedBenchmarkSeries,
} from '../simulation/quantum.ts';
import {
  initializeTenFields,
  computeL2Norm,
  TEN_PDE_SPECIFICATIONS,
} from '../simulation/ten_pdes.ts';
import {
  stepCoupledTenPDEs,
  computeWFBMetrics,
} from '../simulation/wave_form_bridging.ts';
import {
  generateGenusMesh,
  GENUS_SPECIFICATIONS,
} from '../simulation/manifold_genera.ts';

interface ExperimentContextType {
  // Research Mode
  researchMode: ResearchMode;
  setResearchMode: (mode: ResearchMode) => void;

  // Config State
  configMode: ConfigMode;
  setConfigMode: (mode: ConfigMode) => void;
  configData: ConfigData;

  // Mode A: Classical Lorenz
  lorenzParams: LorenzParams;
  setLorenzParams: React.Dispatch<React.SetStateAction<LorenzParams>>;
  currentPhaseCoords: [number, number, number];
  setCurrentPhaseCoords: (coords: [number, number, number]) => void;

  // Mode A & C: Manifold mesh
  nodes: ManifoldNode[];
  edges: ManifoldEdge[];
  voids: TopologicalVoid[];
  selectedVoid: TopologicalVoid | null;
  setSelectedVoid: (v: TopologicalVoid | null) => void;
  isAdaptive: boolean;
  setIsAdaptive: (adaptive: boolean) => void;

  // Surgery
  isPerformingSurgery: boolean;
  surgeryResults: { cutCount: number; stitchedCount: number } | null;
  runTopologicalSurgery: () => void;

  // Benchmarks
  benchmarkSeries: BenchmarkMetrics[];
  selectedStep: number;
  setSelectedStep: (step: number) => void;

  // Mode B: Ten PDE & WFB Engine
  selectedPDEField: number; // 1 to 10
  setSelectedPDEField: (f: number) => void;
  pdeFields: Float64Array[];
  isPDERunning: boolean;
  togglePDESimulation: () => void;
  resetPDEFields: () => void;
  pdeStepCount: number;
  wfbCouplingMode: WFBCouplingMode;
  setWfbCouplingMode: (mode: WFBCouplingMode) => void;
  wfbEpsilon: number;
  setWfbEpsilon: (eps: number) => void;
  wfbMetrics: WFBMetrics;

  // Mode B: Multi-Genus Research (0, 1, 2, 5, 12)
  selectedGenus: GenusChoice;
  setSelectedGenus: (g: GenusChoice) => void;
  currentGenusData: GenusGeometryData;

  // Data Providers Status
  providersStatus: {
    classicalLorenz: 'STREAMING' | 'PAUSED' | 'CALIBRATING';
    classiqProvider: 'SYNTHESIZED' | 'OPTIMIZING' | 'IDLE';
    simulatorProvider: 'ACTIVE' | 'STANDBY';
    tenPdeEngine: 'CONVERGED' | 'COMPUTING' | 'IDLE';
  };

  // Modals & Navigation
  activeModal: 'none' | 'notebook' | 'architecture' | 'protocol' | 'awsDeploy' | 'geminiAnalyst' | 'traceability' | 'hypotheses';
  setActiveModal: (modal: 'none' | 'notebook' | 'architecture' | 'protocol' | 'awsDeploy' | 'geminiAnalyst' | 'traceability' | 'hypotheses') => void;

  // Export
  exportResearchBundle: (format: 'json' | 'csv') => void;
}

const ExperimentContext = createContext<ExperimentContextType | undefined>(undefined);

export const ExperimentProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  // Research Mode (Mode A: Reference, Mode B: Classical PDE Lab, Mode C: Quantum Hybrid)
  const [researchMode, setResearchMode] = useState<ResearchMode>('mode_b_classical_pde');
  const [configMode, setConfigMode] = useState<ConfigMode>('adaptive_baseline.json');
  const [lorenzParams, setLorenzParams] = useState<LorenzParams>(DEFAULT_LORENZ_PARAMS);
  const [currentPhaseCoords, setCurrentPhaseCoords] = useState<[number, number, number]>([1.0, 1.0, 1.0]);

  const isAdaptive = configMode === 'adaptive_baseline.json';

  const configData = useMemo(() => {
    const base = isAdaptive ? ADAPTIVE_BASELINE_CONFIG : FIXED_CONTROL_CONFIG;
    return {
      ...base,
      research_mode: researchMode,
    };
  }, [isAdaptive, researchMode]);

  // Manifold state
  const [manifoldData, setManifoldData] = useState(() => generateQuantumManifold(isAdaptive));
  const [selectedVoid, setSelectedVoid] = useState<TopologicalVoid | null>(null);

  useEffect(() => {
    const updated = generateQuantumManifold(isAdaptive);
    setManifoldData(updated);
    if (!selectedVoid) {
      setSelectedVoid(updated.voids[0]);
    }
  }, [isAdaptive]);

  // Surgery state
  const [isPerformingSurgery, setIsPerformingSurgery] = useState(false);
  const [surgeryResults, setSurgeryResults] = useState<{ cutCount: number; stitchedCount: number } | null>(null);

  const runTopologicalSurgery = () => {
    setIsPerformingSurgery(true);
    setTimeout(() => {
      const { modifiedEdges, cutCount, stitchedCount } = executeTopologicalSurgery(manifoldData.edges, 0.008);
      setManifoldData(prev => ({
        ...prev,
        edges: modifiedEdges,
      }));
      setSurgeryResults({ cutCount, stitchedCount });
      setIsPerformingSurgery(false);
    }, 1000);
  };

  // Benchmarks
  const [benchmarkSeries] = useState<BenchmarkMetrics[]>(() => generatePairedBenchmarkSeries(24));
  const [selectedStep, setSelectedStep] = useState<number>(20);

  // ----------------------------------------------------
  // Mode B: Ten PDE & Wave Form Bridging State
  // ----------------------------------------------------
  const [selectedPDEField, setSelectedPDEField] = useState<number>(1);
  const [pdeFields, setPdeFields] = useState<Float64Array[]>(() => initializeTenFields(64, 0.2));
  const [isPDERunning, setIsPDERunning] = useState<boolean>(true);
  const [pdeStepCount, setPdeStepCount] = useState<number>(0);
  const [wfbCouplingMode, setWfbCouplingMode] = useState<WFBCouplingMode>('ift_sinusoidal');
  const [wfbEpsilon, setWfbEpsilon] = useState<number>(0.05);

  const [wfbMetrics, setWfbMetrics] = useState<WFBMetrics>(() =>
    computeWFBMetrics(pdeFields, 'ift_sinusoidal', 0.05, 0.8)
  );

  // Mode B: Multi-Genus State
  const [selectedGenus, setSelectedGenus] = useState<GenusChoice>(2);
  const currentGenusData = useMemo(() => generateGenusMesh(selectedGenus, 36), [selectedGenus]);

  // PDE Simulation Loop
  useEffect(() => {
    if (!isPDERunning) return;

    const interval = setInterval(() => {
      setPdeFields((prev) => {
        const t0 = performance.now();
        const next = stepCoupledTenPDEs(prev, 0.2, 0.004, wfbCouplingMode, wfbEpsilon, pdeStepCount * 0.004);
        const elapsed = performance.now() - t0;
        setWfbMetrics(computeWFBMetrics(next, wfbCouplingMode, wfbEpsilon, elapsed));
        return next;
      });
      setPdeStepCount((c) => c + 1);
    }, 120);

    return () => clearInterval(interval);
  }, [isPDERunning, wfbCouplingMode, wfbEpsilon, pdeStepCount]);

  const togglePDESimulation = () => setIsPDERunning(prev => !prev);
  const resetPDEFields = () => {
    setPdeFields(initializeTenFields(64, 0.2));
    setPdeStepCount(0);
  };

  // Modals state
  const [activeModal, setActiveModal] = useState<'none' | 'notebook' | 'architecture' | 'protocol' | 'awsDeploy' | 'geminiAnalyst' | 'traceability' | 'hypotheses'>('none');

  // Export functionality
  const exportResearchBundle = (format: 'json' | 'csv') => {
    if (format === 'json') {
      const bundle = {
        experiment_id: configData.experiment_id,
        timestamp: new Date().toISOString(),
        research_mode: researchMode,
        config: configData,
        genus_data: {
          genus: currentGenusData.genus,
          euler_characteristic: currentGenusData.eulerCharacteristic,
          betti_1: currentGenusData.betti1,
          laplacian_spectral_gap: currentGenusData.laplacianSpectralGap,
          curvature_mean: currentGenusData.curvatureMean,
          defect_density: currentGenusData.defectDensity,
        },
        wfb_metrics: wfbMetrics,
        pde_l2_norms: pdeFields.map(f => computeL2Norm(f, 0.2)),
        benchmark_snapshot: benchmarkSeries[selectedStep],
      };
      const blob = new Blob([JSON.stringify(bundle, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `IFT_Research_Bundle_${researchMode}_${Date.now()}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } else {
      let csv = 'depth,hardware_fidelity,optimized_fidelity,hardware_entropy,optimized_entropy,syndrome_rate_hw,syndrome_rate_opt,provenance\n';
      benchmarkSeries.forEach(m => {
        csv += `${m.depth},${m.hardwareFidelity.toFixed(4)},${m.optimizedFidelity.toFixed(4)},${m.hardwareEntropy.toFixed(4)},${m.optimizedEntropy.toFixed(4)},${m.syndromeRateHardware.toFixed(4)},${m.syndromeRateOptimized.toFixed(4)},${m.provenance}\n`;
      });
      const blob = new Blob([csv], { type: 'text/csv' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `IFT_Benchmark_Metrics_${Date.now()}.csv`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    }
  };

  return (
    <ExperimentContext.Provider
      value={{
        researchMode,
        setResearchMode,
        configMode,
        setConfigMode,
        configData,
        lorenzParams,
        setLorenzParams,
        currentPhaseCoords,
        setCurrentPhaseCoords,
        nodes: manifoldData.nodes,
        edges: manifoldData.edges,
        voids: manifoldData.voids,
        selectedVoid,
        setSelectedVoid,
        isAdaptive,
        setIsAdaptive: (adaptive: boolean) => setConfigMode(adaptive ? 'adaptive_baseline.json' : 'fixed_control.json'),
        isPerformingSurgery,
        surgeryResults,
        runTopologicalSurgery,
        benchmarkSeries,
        selectedStep,
        setSelectedStep,
        selectedPDEField,
        setSelectedPDEField,
        pdeFields,
        isPDERunning,
        togglePDESimulation,
        resetPDEFields,
        pdeStepCount,
        wfbCouplingMode,
        setWfbCouplingMode,
        wfbEpsilon,
        setWfbEpsilon,
        wfbMetrics,
        selectedGenus,
        setSelectedGenus,
        currentGenusData,
        providersStatus: {
          classicalLorenz: 'STREAMING',
          classiqProvider: 'IDLE',
          simulatorProvider: 'ACTIVE',
          tenPdeEngine: isPDERunning ? 'COMPUTING' : 'IDLE',
        },
        activeModal,
        setActiveModal,
        exportResearchBundle,
      }}
    >
      {children}
    </ExperimentContext.Provider>
  );
};

export function useExperiment() {
  const context = useContext(ExperimentContext);
  if (!context) {
    throw new Error('useExperiment must be used within an ExperimentProvider');
  }
  return context;
}
