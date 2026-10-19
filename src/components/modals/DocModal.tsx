import React from 'react';
import { useExperiment } from '../../context/ExperimentContext.tsx';
import { X, BookOpen, FileText, CheckCircle2 } from 'lucide-react';

export const DocModal: React.FC = () => {
  const { activeModal, setActiveModal } = useExperiment();

  if (activeModal !== 'architecture' && activeModal !== 'protocol') return null;

  const isArch = activeModal === 'architecture';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md">
      <div className="relative w-full max-w-3xl max-h-[85vh] bg-slate-900 border border-slate-700 rounded-2xl shadow-2xl flex flex-col overflow-hidden">
        
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-800 bg-slate-950/80">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-purple-950 border border-purple-800 text-purple-400">
              {isArch ? <BookOpen className="w-5 h-5" /> : <FileText className="w-5 h-5" />}
            </div>
            <div>
              <h3 className="font-mono text-base font-bold text-white">
                {isArch ? 'docs/architecture.md' : 'docs/experiment_protocol.md'}
              </h3>
              <p className="text-xs text-slate-400">
                {isArch ? 'Current System Design & Module Architecture' : 'Numerical Model Protocol & Invariant Audit'}
              </p>
            </div>
          </div>

          <button
            onClick={() => setActiveModal('none')}
            className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition"
            aria-label="Close documentation modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Markdown Content Viewer */}
        <div className="p-6 overflow-y-auto space-y-5 text-slate-300 text-xs sm:text-sm leading-relaxed">
          {isArch ? (
            <>
              <h2 className="text-lg font-bold text-cyan-300 border-b border-slate-800 pb-2">
                1. System Overview &amp; Data Pipeline
              </h2>
              <p>
                This repository contains a React research interface, browser-based illustrative models, and an optional Python numerical/API backend. No circuit synthesis or quantum hardware result is bundled:
              </p>
              <div className="p-3 bg-slate-950 rounded-xl border border-slate-800 font-mono text-xs space-y-1">
                <div>• <strong>Frontend:</strong> <code>src/simulation/</code> (browser-side Lorenz, topology, and proposed PDE models)</div>
                <div>• <strong>Scientific backend:</strong> <code>backend/scientific.py</code> (periodic 1D ten-field integration with stated approximations)</div>
                <div>• <strong>Cloud task API:</strong> <code>backend/app.py</code> (optional Braket task operations; AWS credentials stay server-side)</div>
              </div>

              <h2 className="text-lg font-bold text-cyan-300 border-b border-slate-800 pb-2 pt-2">
                2. Information Field Theory (IFT) Invariants
              </h2>
              <p>
                Classical field configurations φ(x) are governed by the action Hamiltonian H[φ]. 
                When discretized onto a high-genus surface &Sigma;<sub>g</sub> with genus g=2, the topological qubits are encoded 
                into non-contractible Wilson loop integrals:
              </p>
              <div className="p-3 bg-slate-950 rounded-xl border border-slate-800 text-center font-mono text-cyan-400 text-xs">
                W<sub>&gamma;</sub> = P exp( i ∮<sub>&gamma;</sub> A<sub>&mu;</sub> dx<sup>&mu;</sup> )
              </div>
              <p>
                This expression is theoretical context only. The current mesh visualization does not encode a state on this surface, and no immunity to local noise is demonstrated.
              </p>

              <h2 className="text-lg font-bold text-cyan-300 border-b border-slate-800 pb-2 pt-2">
                3. Quantum execution status
              </h2>
              <p>
                No Classiq or Qiskit integration exists in this repository. Amazon Braket task submission is available only when backend authentication, region, device ARN, and S3 output bucket are configured. A task record and retrieved measurements are required before the UI reports completion.
              </p>
            </>
          ) : (
            <>
              <h2 className="text-lg font-bold text-emerald-300 border-b border-slate-800 pb-2">
                Laboratory Experiment Protocol (v2.4)
              </h2>
              <p>
                The following stages describe reproducible model checks. They do not constitute a physical laboratory protocol or claim to execute a quantum circuit:
              </p>
              
              <div className="space-y-3 font-mono text-xs">
                <div className="p-3 rounded-xl bg-slate-950 border border-slate-800">
                  <span className="text-cyan-400 font-bold block mb-1">Stage 1: Calibration &amp; Seed Initialization</span>
                  Run the browser Lorenz simulation with recorded parameters and timestep. Treat the generated trajectory as a classical numerical simulation.
                </div>

                <div className="p-3 rounded-xl bg-slate-950 border border-slate-800">
                  <span className="text-purple-400 font-bold block mb-1">Stage 2: Manifold Discretization &amp; Betti Verification</span>
                  Inspect generated graph geometry and analytic genus formulas. The mesh is not a device topology, and no GUDHI persistent-homology computation is present.
                </div>

                <div className="p-3 rounded-xl bg-slate-950 border border-slate-800">
                  <span className="text-emerald-400 font-bold block mb-1">Stage 3: Circuit Synthesis &amp; Hardware Deployment</span>
                  Run <code>backend.scientific.run_ten_field_simulation</code> for the numerical PDE model. Braket submission requires explicit backend configuration and is a separate workflow.
                </div>

                <div className="p-3 rounded-xl bg-slate-950 border border-slate-800">
                  <span className="text-amber-400 font-bold block mb-1">Stage 4: Randomized Benchmarking &amp; Surgery Audit</span>
                  Record grid spacing, integration tolerances, boundary conditions, and model provenance. There are no state-tomography or syndrome measurements unless returned by an actual backend task.
                </div>
              </div>
            </>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-3 border-t border-slate-800 bg-slate-950/80 flex items-center justify-between text-xs text-slate-400">
          <span>ift-quantum-circuit-experiment-main documentation</span>
          <button
            onClick={() => setActiveModal('none')}
            className="px-4 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-white font-mono"
          >
            Close
          </button>
        </div>

      </div>
    </div>
  );
};
