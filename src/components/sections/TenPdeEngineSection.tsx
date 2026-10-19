import React, { useState } from 'react';
import { useExperiment } from '../../context/ExperimentContext.tsx';
import { TEN_PDE_SPECIFICATIONS, computeL2Norm } from '../../simulation/ten_pdes.ts';
import { runTenPdeBackend, type TenPdeRunResult } from '../../services/scientific.ts';
import {
  Activity,
  Play,
  Pause,
  RotateCcw,
  BookOpen,
  CheckCircle2,
  AlertCircle,
  Cpu,
  Layers,
  Sparkles,
  ExternalLink,
} from 'lucide-react';

export const TenPdeEngineSection: React.FC = () => {
  const {
    selectedPDEField,
    setSelectedPDEField,
    pdeFields,
    isPDERunning,
    togglePDESimulation,
    resetPDEFields,
    pdeStepCount,
    wfbCouplingMode,
    wfbEpsilon,
    setActiveModal,
  } = useExperiment();

  const currentSpec = TEN_PDE_SPECIFICATIONS[selectedPDEField - 1];
  const currentFieldArray = pdeFields[selectedPDEField - 1] || new Float64Array(64);
  const l2Norm = computeL2Norm(currentFieldArray, 0.2);
  const [backendResult, setBackendResult] = useState<TenPdeRunResult | null>(null);
  const [backendError, setBackendError] = useState('');
  const [backendBusy, setBackendBusy] = useState(false);

  const runPythonSolver = async () => {
    setBackendBusy(true);
    setBackendError('');
    try {
      const result = await runTenPdeBackend({
        grid_points: 32,
        dx: 0.2,
        final_time: 0.01,
        coupling_mode: wfbCouplingMode,
        epsilon: wfbEpsilon,
      });
      setBackendResult(result);
    } catch (error) {
      setBackendError(error instanceof Error ? error.message : 'Python backend run failed.');
    } finally {
      setBackendBusy(false);
    }
  };

  // SVG Waveform rendering
  const width = 640;
  const height = 220;
  const padding = 30;
  const plotWidth = width - padding * 2;
  const plotHeight = height - padding * 2;

  const pointsString = Array.from(currentFieldArray)
    .map((val, i) => {
      const x = padding + (i / (currentFieldArray.length - 1)) * plotWidth;
      // Clamp visual amplitude to [-4, 4]
      const clamped = Math.max(-4, Math.min(4, val));
      const normalized = (clamped + 4) / 8; // 0 to 1
      const y = padding + (1 - normalized) * plotHeight;
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(' ');

  return (
    <section id="ten-pde-section" className="py-14 lg:py-20 border-b border-slate-900 bg-slate-950">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Section Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between mb-8 gap-4">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-cyan-950/70 border border-cyan-800/60 text-xs font-mono text-cyan-400 mb-3">
              <Cpu className="w-3.5 h-3.5" />
              <span>Phase 2 • The MMURM Draft-C Classical PDE Specification</span>
            </div>
            <h2 className="text-2xl sm:text-4xl font-extrabold text-white tracking-tight font-sans">
              The Ten-Field <span className="text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 via-sky-300 to-purple-400">Classical PDE Engine</span>
            </h2>
            <p className="text-slate-400 text-sm sm:text-base mt-2 max-w-2xl">
              The browser view is an illustrative explicit-Euler model. Run the independent Python backend for adaptive integration; neither result validates physical interpretation.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => void runPythonSolver()}
              disabled={backendBusy}
              className="px-3.5 py-2 rounded-xl bg-cyan-950 hover:bg-cyan-900 disabled:opacity-50 border border-cyan-800 text-cyan-200 font-mono text-xs flex items-center gap-2 transition"
            >
              <Play className="w-4 h-4" />
              <span>{backendBusy ? 'Running Python...' : 'Run Python solver'}</span>
            </button>
            <button
              onClick={() => setActiveModal('traceability')}
              className="px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-200 font-mono text-xs flex items-center gap-2 transition"
            >
              <BookOpen className="w-4 h-4 text-cyan-400" />
              <span>PDE Traceability Ledger</span>
            </button>
          </div>
        </div>

        {/* Field Selector Grid (Fields 1 to 10) */}
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 mb-6 font-mono text-xs">
          {TEN_PDE_SPECIFICATIONS.map((spec) => {
            const isSelected = selectedPDEField === spec.id;
            return (
              <button
                key={spec.id}
                onClick={() => setSelectedPDEField(spec.id)}
                className={`p-3 rounded-xl border text-left transition-all ${
                  isSelected
                    ? 'bg-cyan-950/80 border-cyan-400 text-white shadow-lg shadow-cyan-950/50'
                    : 'bg-slate-900/60 border-slate-800 text-slate-400 hover:text-slate-200 hover:bg-slate-900'
                }`}
              >
                <div className="flex items-center justify-between mb-1">
                  <span className="font-bold text-cyan-300">φ_{spec.id}</span>
                  <span className="text-[10px] text-slate-500 font-sans">
                    {spec.energyConservedOrDissipated.split('-')[0]}
                  </span>
                </div>
                <div className="text-[11px] font-sans font-medium line-clamp-1">
                  {spec.name.split(':')[1]?.trim() || spec.name}
                </div>
              </button>
            );
          })}
        </div>

        {/* Live Simulation Visualizer and Equation Inspector */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          
          {/* Main Waveform Canvas */}
          <div className="lg:col-span-8 bg-slate-900/90 border border-slate-800 rounded-2xl p-5 shadow-2xl">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 mb-4 border-b border-slate-800 gap-3">
              <div>
                <h3 className="font-mono text-sm sm:text-base font-bold text-white flex items-center gap-2">
                  <span>{currentSpec.name}</span>
                  <span className="text-xs px-2 py-0.5 rounded bg-slate-800 text-cyan-300 border border-slate-700 font-normal">
                    Step {pdeStepCount}
                  </span>
                </h3>
                <p className="text-xs text-slate-400 font-sans mt-0.5">
                  {currentSpec.equationName} • L₂ Spatial Norm: {l2Norm.toFixed(4)}
                </p>
              </div>

              {/* Simulation Controls */}
              <div className="flex items-center gap-2 font-mono text-xs">
                <button
                  onClick={togglePDESimulation}
                  className={`px-3 py-1.5 rounded-lg font-semibold flex items-center gap-1.5 transition ${
                    isPDERunning
                      ? 'bg-amber-600/80 hover:bg-amber-500 text-white'
                      : 'bg-emerald-600/80 hover:bg-emerald-500 text-white'
                  }`}
                >
                  {isPDERunning ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5 fill-current" />}
                  <span>{isPDERunning ? 'Pause' : 'Solve'}</span>
                </button>
                <button
                  onClick={resetPDEFields}
                  className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 flex items-center gap-1.5 transition"
                  title="Reset initial wave conditions"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Reset</span>
                </button>
              </div>
            </div>

            {/* SVG Wave Visualizer */}
            <div className="relative w-full overflow-hidden bg-slate-950 rounded-xl border border-slate-800/80 p-2 mb-4">
              <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-auto">
                {/* Zero line */}
                <line
                  x1={padding}
                  y1={height / 2}
                  x2={width - padding}
                  y2={height / 2}
                  stroke="#334155"
                  strokeDasharray="4 4"
                />
                <text x={padding - 6} y={height / 2 + 4} fill="#64748b" fontSize="9" textAnchor="end" fontFamily="monospace">
                  0.0
                </text>
                <text x={padding - 6} y={padding + 6} fill="#64748b" fontSize="9" textAnchor="end" fontFamily="monospace">
                  +4.0
                </text>
                <text x={padding - 6} y={height - padding} fill="#64748b" fontSize="9" textAnchor="end" fontFamily="monospace">
                  -4.0
                </text>

                {/* Primary field wave */}
                <polyline
                  fill="none"
                  stroke="#38bdf8"
                  strokeWidth="2.5"
                  points={pointsString}
                />
              </svg>

              <div className="flex items-center justify-between px-2 pt-2 text-[11px] font-mono text-slate-500">
                <span>Spatial domain: x ∈ [-6.4, +6.4]</span>
                <span>Active Coupling: {wfbCouplingMode} (ε = {wfbEpsilon})</span>
              </div>
            </div>

            {/* Field Telemetry Metrics */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 font-mono text-xs">
              <div className="p-3 bg-slate-950 rounded-xl border border-slate-800">
                <span className="text-[10px] text-slate-500 uppercase block">Spatial Grid</span>
                <span className="text-white font-semibold">N = 64 (dx = 0.20)</span>
              </div>
              <div className="p-3 bg-slate-950 rounded-xl border border-slate-800">
                <span className="text-[10px] text-slate-500 uppercase block">Timestep dt</span>
                <span className="text-cyan-400 font-semibold">dt = 0.004 s</span>
              </div>
              <div className="p-3 bg-slate-950 rounded-xl border border-slate-800">
                <span className="text-[10px] text-slate-500 uppercase block">Thermodynamic State</span>
                <span className="text-purple-400 font-semibold">{currentSpec.energyConservedOrDissipated}</span>
              </div>
              <div className="p-3 bg-slate-950 rounded-xl border border-slate-800">
                <span className="text-[10px] text-slate-500 uppercase block">Stability Check</span>
                <span className="text-amber-300 font-semibold">Not stability-validated</span>
              </div>
            </div>
            <div className="mt-4 p-3 bg-slate-950 rounded-xl border border-slate-800 text-xs font-mono text-slate-300">
              <div className="flex items-center justify-between gap-3">
                <span>Independent Python solver</span>
                <span className="text-cyan-300">{backendResult ? `${backendResult.solver} • ${backendResult.acceptedSteps} accepted steps` : 'Not run'}</span>
              </div>
              {backendError && <p className="mt-2 text-rose-300">{backendError}</p>}
              {backendResult && (
                <p className="mt-2 text-slate-400">
                  Periodic grid N={backendResult.gridPoints}, dx={backendResult.dx}, t={backendResult.time}; rtol={backendResult.relativeTolerance}, atol={backendResult.absoluteTolerance}. Physical interpretation: not validated. L₂ norms: {backendResult.fieldL2Norms.map(value => value.toFixed(3)).join(', ')}
                </p>
              )}
            </div>
          </div>

          {/* Mathematical Specification Inspector Card */}
          <div className="lg:col-span-4 flex flex-col gap-4">
            
            <div className="bg-slate-900/90 border border-slate-800 p-5 rounded-2xl shadow-xl font-mono text-xs">
              <div className="flex items-center justify-between pb-3 mb-3 border-b border-slate-800">
                <span className="text-xs font-bold text-white uppercase tracking-wider">
                  Mathematical Operator
                </span>
                <span className="text-[10px] px-2 py-0.5 rounded bg-cyan-950 text-cyan-300 border border-cyan-800">
                  Proposed Draft-C Form
                </span>
              </div>

              {/* LaTeX representation box */}
              <div className="p-3 rounded-xl bg-slate-950 border border-cyan-500/30 text-cyan-300 font-semibold text-center text-sm mb-3 shadow-inner">
                {currentSpec.latexForm}
              </div>

              <div className="space-y-3 font-sans text-xs text-slate-300">
                <div>
                  <span className="font-mono text-[11px] text-slate-400 font-semibold block uppercase">
                    Physical Interpretation:
                  </span>
                  <p className="mt-0.5 leading-relaxed text-slate-300">
                    {currentSpec.physicalInterpretation}
                  </p>
                </div>

                <div>
                  <span className="font-mono text-[11px] text-slate-400 font-semibold block uppercase">
                    Numerical Discretization:
                  </span>
                  <p className="mt-0.5 text-slate-300 font-mono text-[11px]">
                    {currentSpec.numericalOperator}
                  </p>
                </div>

                <div>
                  <span className="font-mono text-[11px] text-amber-400 font-semibold block uppercase">
                    Proposed Stability Condition:
                  </span>
                  <p className="mt-0.5 text-slate-400 font-mono text-[11px]">
                    {currentSpec.stabilityConstraint}
                  </p>
                </div>

                <div>
                  <span className="font-mono text-[11px] text-slate-400 font-semibold block uppercase">
                    Assumptions &amp; Approximations:
                  </span>
                  <ul className="list-disc pl-4 mt-1 space-y-0.5 text-slate-400 text-[11px]">
                    {currentSpec.assumptions.map((asm, idx) => (
                      <li key={idx}>{asm}</li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>

            {/* Scientific Caveat Banner */}
            <div className="p-4 rounded-xl bg-slate-900/60 border border-slate-800 text-slate-400 text-xs font-sans leading-relaxed flex items-start gap-2.5">
              <AlertCircle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
              <p>
                <strong>Scientific Integrity Principle:</strong> Numerical convergence of these PDEs does not imply physical validation. 
                They represent mathematical hypotheses of the MMURM framework under explicit finite-difference approximations.
              </p>
            </div>

          </div>

        </div>

      </div>
    </section>
  );
};
