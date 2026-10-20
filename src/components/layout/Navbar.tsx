import React from 'react';
import { useExperiment } from '../../context/ExperimentContext.tsx';
import {
  Activity,
  Cpu,
  Layers,
  Cloud,
  FileCode,
  CheckCircle2,
  SlidersHorizontal,
  Bot,
} from 'lucide-react';

export const Navbar: React.FC = () => {
  const {
    researchMode,
    setResearchMode,
    configMode,
    setConfigMode,
    isAdaptive,
    providersStatus,
    setActiveModal,
  } = useExperiment();

  return (
    <header className="sticky top-0 z-40 w-full border-b border-slate-800 bg-slate-950/90 backdrop-blur-md">
      <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-2">
        
        {/* Brand */}
        <div className="flex items-center gap-2.5 sm:gap-3 shrink-0">
          <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-gradient-to-tr from-cyan-600 via-sky-500 to-purple-600 flex items-center justify-center shadow-lg shadow-cyan-500/20 border border-cyan-400/30 shrink-0">
            <Layers className="w-4 h-4 sm:w-5 sm:h-5 text-white" />
          </div>
          <div className="flex flex-col">
            <div className="flex items-center gap-1.5 sm:gap-2">
              <span className="font-bold text-sm sm:text-lg tracking-tight text-white font-mono whitespace-nowrap">
                Axiom Zeta
              </span>
              <span className="text-[10px] uppercase font-semibold px-2 py-0.5 rounded-full bg-cyan-950/80 text-cyan-400 border border-cyan-800/60 font-mono shrink-0 hidden sm:inline-block">
                IFT Lab
              </span>
            </div>
            <p className="text-[10px] sm:text-[11px] text-slate-400 hidden md:block whitespace-nowrap">
              Interplayed Field Theory Computational Research Platform
            </p>
          </div>
        </div>

        {/* Primary Research Mode Switcher (Phase 1 & Phase 12) */}
        <div className="flex items-center bg-slate-900/90 p-1 rounded-xl border border-slate-800 shrink-0 font-mono text-[11px]">
          <button
            onClick={() => setResearchMode('mode_a_reference')}
            className={`px-2.5 py-1 rounded-lg transition-all ${
              researchMode === 'mode_a_reference'
                ? 'bg-slate-800 text-cyan-300 font-bold border border-slate-700 shadow-sm'
                : 'text-slate-400 hover:text-slate-200'
            }`}
            title="Mode A: Original IFT Reference baseline (Lorenz, Genus 2, paired benchmark)"
          >
            Mode A <span className="hidden lg:inline text-[10px] text-slate-500">(Reference)</span>
          </button>
          <button
            onClick={() => setResearchMode('mode_b_classical_pde')}
            className={`px-2.5 py-1 rounded-lg transition-all ${
              researchMode === 'mode_b_classical_pde'
                ? 'bg-gradient-to-r from-cyan-600 to-purple-600 text-white font-bold shadow-md shadow-cyan-600/30'
                : 'text-slate-400 hover:text-slate-200'
            }`}
            title="Mode B: Classical 10-Field PDE Engine, Wave Form Bridging, and Genera 0-12"
          >
            Mode B <span className="hidden lg:inline text-[10px] text-cyan-200">(10-PDE Engine)</span>
          </button>
          <button
            onClick={() => setResearchMode('mode_c_quantum_hybrid')}
            className={`px-2.5 py-1 rounded-lg transition-all ${
              researchMode === 'mode_c_quantum_hybrid'
                ? 'bg-purple-600 text-white font-bold shadow-md shadow-purple-600/30'
                : 'text-slate-400 hover:text-slate-200'
            }`}
            title="Mode C: Hybrid research interface with optional backend-connected Amazon Braket tasks"
          >
            Mode C <span className="hidden lg:inline text-[10px] text-purple-200">(Quantum)</span>
          </button>
        </div>

        {/* Action Buttons: Gemini Analyst, Traceability, AWS Deploy */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          <button
            onClick={() => setActiveModal('geminiAnalyst')}
            className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-gradient-to-r from-purple-500/20 to-cyan-500/20 hover:from-purple-500/30 hover:to-cyan-500/30 text-purple-200 border border-purple-500/40 font-mono text-xs transition shadow-sm"
            title="Launch Evidence-Aware Local Template Scientific Analyst"
          >
            <Bot className="w-3.5 h-3.5 text-purple-400" />
            <span className="hidden sm:inline">Analyst</span>
          </button>

          <button
            onClick={() => setActiveModal('traceability')}
            className="hidden md:flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-slate-300 border border-slate-800 font-mono text-xs transition"
            title="Inspect 10-PDE Traceability Ledger & Hypotheses"
          >
            <FileCode className="w-3.5 h-3.5 text-cyan-400" />
            <span>Traceability</span>
          </button>

          <button
            onClick={() => setActiveModal('awsDeploy')}
            className="flex items-center gap-1 px-2 sm:px-2.5 py-1.5 rounded-lg bg-amber-500/10 hover:bg-amber-500/20 text-amber-300 border border-amber-500/40 font-mono text-xs transition"
            title="AWS Cloud Environment (Simulation / Production Connector)"
          >
            <Cloud className="w-3.5 h-3.5 text-amber-400" />
            <span className="hidden sm:inline">AWS</span>
          </button>
        </div>

      </div>
    </header>
  );
};
