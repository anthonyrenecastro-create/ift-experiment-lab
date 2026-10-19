import React from 'react';
import { useExperiment } from '../../context/ExperimentContext.tsx';
import { WFBCouplingMode } from '../../types/ift.ts';
import {
  Share2,
  Sliders,
  Zap,
  Activity,
  Layers,
  HelpCircle,
} from 'lucide-react';

export const WaveFormBridgingSection: React.FC = () => {
  const {
    wfbCouplingMode,
    setWfbCouplingMode,
    wfbEpsilon,
    setWfbEpsilon,
    wfbMetrics,
    setActiveModal,
  } = useExperiment();

  const couplingOptions: { mode: WFBCouplingMode; label: string; desc: string }[] = [
    {
      mode: 'none',
      label: 'No Coupling (ε = 0)',
      desc: 'Independent decoupled evolution of all 10 fields.',
    },
    {
      mode: 'uniform_linear',
      label: 'Uniform Linear',
      desc: 'Standard unweighted linear cross-coupling baseline.',
    },
    {
      mode: 'random_matched',
      label: 'Random Matched',
      desc: 'Deterministic hash-based tensor weights; not a sampled Gaussian ensemble.',
    },
    {
      mode: 'frequency_resonant',
      label: 'Frequency Resonant',
      desc: 'Resonant 3-wave triad condition δ(ω_n - ω_m - ω_p).',
    },
    {
      mode: 'ift_sinusoidal',
      label: 'IFT Sinusoidal Tensor',
      desc: 'Proposed Draft-C rank-3 tensor T_nmp = sin(k_n x) cos(k_m x) sin(k_p x).',
    },
    {
      mode: 'adaptive_tensor',
      label: 'Adaptive Metric Tensor',
      desc: 'Fixed spatial weighting kernel; it does not adapt to computed field gradients.',
    },
  ];

  return (
    <section id="wfb-section" className="py-14 lg:py-20 border-b border-slate-900 bg-gradient-to-b from-slate-950 via-slate-900/60 to-slate-950">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Section Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between mb-8 gap-4">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-purple-950/70 border border-purple-800/60 text-xs font-mono text-purple-400 mb-3">
              <Share2 className="w-3.5 h-3.5" />
              <span>Phase 3 • Wave Form Bridging (WFB) Research Module</span>
            </div>
            <h2 className="text-2xl sm:text-4xl font-extrabold text-white tracking-tight font-sans">
              Rank-3 Tensor <span className="text-transparent bg-clip-text bg-gradient-to-r from-purple-400 via-pink-300 to-cyan-400">Wave Form Bridging</span>
            </h2>
            <p className="text-slate-400 text-sm sm:text-base mt-2 max-w-2xl">
              Numerical exploration of the proposed interaction tensor T<sub>nmp</sub>(x, &omega;). The displayed diagnostics are calculated from the current model state; they are not experimental measurements or a statistical comparison against a baseline.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setActiveModal('hypotheses')}
              className="px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-200 font-mono text-xs flex items-center gap-2 transition"
            >
              <Zap className="w-4 h-4 text-purple-400" />
              <span>Hypothesis H1 Registry</span>
            </button>
          </div>
        </div>

        {/* 6 Coupling Mode Selector Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 mb-8">
          {couplingOptions.map((opt) => {
            const isSelected = wfbCouplingMode === opt.mode;
            return (
              <button
                key={opt.mode}
                onClick={() => setWfbCouplingMode(opt.mode)}
                className={`p-4 rounded-2xl border text-left transition-all ${
                  isSelected
                    ? 'bg-purple-950/70 border-purple-400 text-white shadow-xl shadow-purple-950/40 ring-1 ring-purple-400/50'
                    : 'bg-slate-900/60 border-slate-800 text-slate-400 hover:text-slate-200 hover:bg-slate-900'
                }`}
              >
                <div className="flex items-center justify-between mb-1.5 font-mono text-xs">
                  <span className={`font-bold ${isSelected ? 'text-purple-300' : 'text-slate-300'}`}>
                    {opt.label}
                  </span>
                  {isSelected && <span className="w-2 h-2 rounded-full bg-purple-400"></span>}
                </div>
                <p className="text-[11px] text-slate-400 leading-relaxed font-sans">
                  {opt.desc}
                </p>
              </button>
            );
          })}
        </div>

        {/* Controlled Metrics Dashboard and Slider */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          
          {/* Left: Interactive Coupling Parameter & Tensor Math */}
          <div className="lg:col-span-5 bg-slate-900/90 border border-slate-800 rounded-2xl p-6 shadow-xl">
            <h3 className="font-mono text-sm font-bold text-white mb-4 flex items-center gap-2">
              <Sliders className="w-4 h-4 text-purple-400" />
              <span>Coupling Strength Scalar (ε)</span>
            </h3>

            <div className="space-y-4 mb-6">
              <div className="flex justify-between font-mono text-xs text-slate-300">
                <span>Coupling Magnitude (ε):</span>
                <span className="text-purple-400 font-bold">{wfbEpsilon.toFixed(3)}</span>
              </div>
              <input
                type="range"
                min="0.0"
                max="0.2"
                step="0.005"
                value={wfbEpsilon}
                onChange={(e) => setWfbEpsilon(parseFloat(e.target.value))}
                className="w-full h-2 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-purple-500"
              />
              <div className="flex justify-between text-[10px] font-mono text-slate-500">
                <span>0.000 (Decoupled)</span>
                <span>0.100 (Nominal)</span>
                <span>0.200 (Strong Coupling)</span>
              </div>
            </div>

            {/* Tensor Contraction Formula Box */}
            <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 font-mono text-xs text-slate-300">
              <span className="text-purple-400 font-bold block mb-1">Tensor Contraction Operator:</span>
              <div className="text-cyan-300 text-center py-2 text-xs font-semibold">
                C_n(x) = ∑_{'{m,p}'} T_{'{nmp}'}(x, ω) · φ_m(x) · φ_p(x)
              </div>
              <p className="text-[11px] text-slate-400 font-sans mt-2 leading-relaxed">
                Evaluated across the 10x10 field pairing space. In the IFT mode, the triad resonance condition transfers 
                energy selectively between commensurate spatial frequencies.
              </p>
            </div>
          </div>

          {/* Right: Model diagnostics */}
          <div className="lg:col-span-7 bg-slate-900/90 border border-slate-800 rounded-2xl p-6 shadow-xl">
            <div className="flex items-center justify-between pb-3 mb-4 border-b border-slate-800">
              <h3 className="font-mono text-sm font-bold text-white flex items-center gap-2">
                <Activity className="w-4 h-4 text-cyan-400" />
                <span>Model-Derived Diagnostics</span>
              </h3>
              <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-slate-800 text-slate-300 border border-slate-700">
                {wfbCouplingMode}
              </span>
            </div>

            {/* 4 Metric Cards */}
            <div className="grid grid-cols-2 gap-3 mb-4 font-mono text-xs">
              <div className="p-3.5 bg-slate-950 rounded-xl border border-slate-800">
                <span className="text-[10px] text-slate-500 uppercase block">Snapshot phase proxy</span>
                <span className="text-lg font-bold text-cyan-400">{wfbMetrics.crossSynchronization}</span>
                <span className="text-[10px] text-slate-500 block mt-0.5">Kuramoto order parameter</span>
              </div>
              <div className="p-3.5 bg-slate-950 rounded-xl border border-slate-800">
                <span className="text-[10px] text-slate-500 uppercase block">Zero-crossing proxy</span>
                <span className="text-lg font-bold text-purple-400">{wfbMetrics.frequencyLockingIndex}</span>
                <span className="text-[10px] text-slate-500 block mt-0.5">Zero-crossing variance</span>
              </div>
              <div className="p-3.5 bg-slate-950 rounded-xl border border-slate-800">
                <span className="text-[10px] text-slate-500 uppercase block">Normalized field overlap</span>
                <span className="text-lg font-bold text-emerald-400">{wfbMetrics.spectralCoherence}</span>
                <span className="text-[10px] text-slate-500 block mt-0.5">Swift-Hohenberg ↔ CGL</span>
              </div>
              <div className="p-3.5 bg-slate-950 rounded-xl border border-slate-800">
                <span className="text-[10px] text-slate-500 uppercase block">Compute time</span>
                <span className="text-lg font-bold text-amber-400">{wfbMetrics.computationalOverheadMs} ms</span>
                <span className="text-[10px] text-slate-500 block mt-0.5">Browser step timing</span>
              </div>
            </div>

            <div className="p-4 rounded-xl border bg-slate-950 border-slate-800 text-slate-300 font-sans text-xs">
              <div>
                <span className="font-mono font-bold block mb-1 text-[11px] uppercase tracking-wider">
                  H1 status: not tested
                </span>
                <p className="leading-relaxed">
                  A single simulated state and descriptive proxies do not establish synchronization advantage. No matched-control runs, uncertainty estimate, or physical interpretation are available here.
                </p>
                <span className="font-mono text-[10px] text-slate-500 block mt-1">
                  Compute time: {wfbMetrics.computationalOverheadMs} ms/step
                </span>
              </div>
            </div>

          </div>

        </div>

      </div>
    </section>
  );
};
