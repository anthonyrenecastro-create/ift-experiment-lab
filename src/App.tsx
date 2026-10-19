import React from 'react';
import { ExperimentProvider, useExperiment } from './context/ExperimentContext.tsx';
import { Navbar } from './components/layout/Navbar.tsx';
import { HeroChaosSection } from './components/sections/HeroChaosSection.tsx';
import { ManifoldControllerSection } from './components/sections/ManifoldControllerSection.tsx';
import { TdaExplorerSection } from './components/sections/TdaExplorerSection.tsx';
import { BenchmarkDashboardSection } from './components/sections/BenchmarkDashboardSection.tsx';
import { TenPdeEngineSection } from './components/sections/TenPdeEngineSection.tsx';
import { WaveFormBridgingSection } from './components/sections/WaveFormBridgingSection.tsx';
import { MultiGenusSection } from './components/sections/MultiGenusSection.tsx';
import { FooterAndProvenance } from './components/sections/FooterAndProvenance.tsx';
import { NotebookModal } from './components/modals/NotebookModal.tsx';
import { DocModal } from './components/modals/DocModal.tsx';
import { AwsDeployModal } from './components/modals/AwsDeployModal.tsx';
import { GeminiAnalystModal } from './components/modals/GeminiAnalystModal.tsx';
import { TraceabilityModal } from './components/modals/TraceabilityModal.tsx';
import { BraketConsoleSection } from './components/sections/BraketConsoleSection.tsx';

function MainResearchContent() {
  const { researchMode, setActiveModal } = useExperiment();

  return (
    <main className="flex-grow">
      {/* Mode B: Classical IFT Laboratory (Ten PDEs, WFB, Genera 0-12) */}
      {researchMode === 'mode_b_classical_pde' && (
        <>
          <TenPdeEngineSection />
          <WaveFormBridgingSection />
          <MultiGenusSection />
          <HeroChaosSection />
          <BraketConsoleSection />
          <BenchmarkDashboardSection />
        </>
      )}

      {/* Mode A: Original IFT Reference Baseline */}
      {researchMode === 'mode_a_reference' && (
        <>
          <HeroChaosSection />
          <ManifoldControllerSection />
          <TdaExplorerSection />
          <BraketConsoleSection />
          <BenchmarkDashboardSection />
        </>
      )}

      {/* Mode C: Hybrid Quantum-Classical Laboratory */}
      {researchMode === 'mode_c_quantum_hybrid' && (
        <>
          <div className="py-8 bg-purple-950/20 border-b border-purple-900/50">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4">
              <div>
                <span className="text-xs font-mono font-bold text-purple-400 block mb-1">
                  MODE C: HYBRID QUANTUM-CLASSICAL LABORATORY
                </span>
                <p className="text-xs sm:text-sm text-slate-300">
                  Displays a generated manifold model and the Braket task console. No Classiq compilation or physical topological encoding is claimed.
                </p>
              </div>
              <button
                onClick={() => setActiveModal('awsDeploy')}
                className="px-4 py-2 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-400 hover:to-orange-400 text-slate-950 font-mono text-xs font-bold transition shadow-lg shrink-0"
              >
                Inspect AWS Braket Stack
              </button>
            </div>
          </div>
          <ManifoldControllerSection />
          <BraketConsoleSection />
          <TdaExplorerSection />
          <BenchmarkDashboardSection />
        </>
      )}
    </main>
  );
}

export default function App() {
  return (
    <ExperimentProvider>
      <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans selection:bg-cyan-500/30 selection:text-cyan-200">
        {/* Navigation Bar with Mode Selector & Scientific Analyst Trigger */}
        <Navbar />

        {/* Dynamic Mode-Dependent Content */}
        <MainResearchContent />

        {/* Footer and Documentation Links */}
        <FooterAndProvenance />

        {/* Modals & Inspection Drawers */}
        <NotebookModal />
        <DocModal />
        <AwsDeployModal />
        <GeminiAnalystModal />
        <TraceabilityModal />
      </div>
    </ExperimentProvider>
  );
}
