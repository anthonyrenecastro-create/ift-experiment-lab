import React, { useState } from 'react';
import { useExperiment } from '../../context/ExperimentContext.tsx';
import {
  X,
  Sparkles,
  Bot,
  ShieldCheck,
  AlertTriangle,
  CheckCircle2,
  HelpCircle,
  FileText,
  Send,
  Cloud,
} from 'lucide-react';

interface AnalysisReport {
  title: string;
  category: string;
  hypothesized: string;
  computed: string;
  observed: string;
  verified: string;
  conclusion: string;
}

export const GeminiAnalystModal: React.FC = () => {
  const { activeModal, setActiveModal, wfbMetrics, selectedGenus } = useExperiment();
  const [selectedTopic, setSelectedTopic] = useState<'aws' | 'h1_wfb' | 'topology' | 'ten_pde'>('aws');
  const [userQuery, setUserQuery] = useState('');
  const [customReply, setCustomReply] = useState<string | null>(null);

  if (activeModal !== 'geminiAnalyst') return null;

  const reports: Record<'aws' | 'h1_wfb' | 'topology' | 'ten_pde', AnalysisReport> = {
    aws: {
      title: 'AWS Quantum Connection Status',
      category: 'Cloud Infrastructure Audit',
      hypothesized: 'User asked: "Is this a real connection to AWS?" and whether the browser directly provisions live quantum hardware.',
      computed: 'This local analyst template is not connected to a Braket task record. Check the Braket task console for a backend readiness response and any submitted task ARN.',
      observed: 'No AWS task ARN or cloud measurement is available to this report.',
      verified: 'This report does not verify AWS authentication or device availability. AWS credentials must remain on the backend.',
      conclusion: 'Cloud execution is unverified here. A successful execution requires a backend-confirmed Braket task record and retrieved measurements.',
    },
    h1_wfb: {
      title: 'Hypothesis H1 Audit: Wave Form Bridging Rank-3 Tensor',
      category: 'Mathematical & Numerical Assessment',
      hypothesized: 'The IFT rank-3 sinusoidal tensor T_{nmp}(x, ω) produces superior cross-field synchronization over conventional linear and random coupling.',
      computed: 'Current model snapshot: phase proxy = ' + wfbMetrics.crossSynchronization + ', normalized field overlap = ' + wfbMetrics.spectralCoherence + ', mode = ' + wfbMetrics.couplingMode + '.',
      observed: 'These are descriptive outputs from one numerical state, not repeated experimental observations.',
      verified: 'H1 has not been tested against matched controls or with an uncertainty estimate.',
      conclusion: 'No synchronization advantage or physical interpretation is established by this snapshot.',
    },
    topology: {
      title: 'Topology Invariant Verification: Genus g = ' + selectedGenus,
      category: 'Topological Data Analysis',
      hypothesized: 'High-genus manifolds (Σ_g) shield quantum information through non-local Betti invariants (b₁ = 2g), immune to local environmental decoherence.',
      computed: 'For the selected closed orientable surface, χ = 2 - 2g and b₁ = 2g. At genus 12 these formulas give χ = -22 and b₁ = 24.',
      observed: 'The displayed mesh is generated model geometry. No quantum circuit or physical noise experiment is run.',
      verified: 'The analytic Euler-characteristic and Betti-number formulas are checked by local tests; this does not verify physical protection.',
      conclusion: 'Topology provides mathematical invariants; a connection to hardware encoding and noise protection remains untested.',
    },
    ten_pde: {
      title: 'Ten-Field Classical PDE Engine: Numerical Verification',
      category: 'Numerical Analysis & PDE Solvers',
      hypothesized: 'Ten coupled nonlinear PDEs (Swift-Hohenberg, Sine-Gordon, Ginzburg-Landau, Cahn-Hilliard, KdV, Kuramoto-Sivashinsky) govern emergent multiscale fields.',
      computed: 'The browser model uses periodic finite differences and explicit time stepping; some operators are reduced approximations that remain under review.',
      observed: 'The local tests check finiteness for one input, derivative accuracy for selected stencils, and an uncoupled Cahn–Hilliard mass-rate identity. They do not establish stability or convergence.',
      verified: 'The ten equations are theoretical specifications. Operator equivalence and numerical convergence are not established by the current checks.',
      conclusion: 'Draft-C physical interpretations remain hypotheses; numerical and empirical validation is required.',
    },
  };

  const currentReport = reports[selectedTopic];

  const handleCustomQuery = (e: React.FormEvent) => {
    e.preventDefault();
    if (!userQuery.trim()) return;

    if (userQuery.toLowerCase().includes('aws') || userQuery.toLowerCase().includes('real')) {
      setCustomReply(
        'This local analyst response is a rules-based template, not a Gemini API response. Use the Braket task console to check backend readiness; AWS execution is verified only by a returned task record and measurements.'
      );
    } else if (userQuery.toLowerCase().includes('pde') || userQuery.toLowerCase().includes('field')) {
      setCustomReply(
        'The ten equations are theoretical specifications represented by finite-difference model operators. Current tests do not establish convergence or physical validity, and several operators remain approximations.'
      );
    } else {
      setCustomReply(
        `Local analyst template for "${userQuery}": This rules-based response is not a live Gemini analysis or an empirical result. Compare claims against recorded data and the stated model assumptions.`
      );
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md">
      <div className="relative w-full max-w-4xl max-h-[90vh] bg-slate-900 border border-slate-700 rounded-2xl shadow-2xl flex flex-col overflow-hidden">
        
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-800 bg-slate-950/80">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-gradient-to-tr from-cyan-600 to-purple-600 text-white">
              <Bot className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-mono text-base font-bold text-white flex items-center gap-2">
                <span>Scientific Analyst (Local Template)</span>
                <span className="text-[10px] uppercase px-2 py-0.5 rounded-full bg-cyan-950 text-cyan-300 border border-cyan-800 font-semibold">
                  Phase 10 Integrity Audit
                </span>
              </h3>
              <p className="text-xs text-slate-400">
                Critical research analysis separating hypotheses, simulation, and experimental verification.
              </p>
            </div>
          </div>

          <button
            onClick={() => setActiveModal('none')}
            className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition"
            aria-label="Close dialog"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Topic Selector Pills */}
        <div className="flex items-center gap-2 px-6 pt-4 border-b border-slate-800 bg-slate-900 font-mono text-xs overflow-x-auto pb-3">
          <button
            onClick={() => { setSelectedTopic('aws'); setCustomReply(null); }}
            className={`px-3 py-1.5 rounded-xl transition ${
              selectedTopic === 'aws'
                ? 'bg-amber-600 text-white font-bold'
                : 'bg-slate-800 text-slate-300 hover:text-white'
            }`}
          >
            Is AWS Connection Real?
          </button>
          <button
            onClick={() => { setSelectedTopic('h1_wfb'); setCustomReply(null); }}
            className={`px-3 py-1.5 rounded-xl transition ${
              selectedTopic === 'h1_wfb'
                ? 'bg-purple-600 text-white font-bold'
                : 'bg-slate-800 text-slate-300 hover:text-white'
            }`}
          >
            Hypothesis H1 (WFB Tensor)
          </button>
          <button
            onClick={() => { setSelectedTopic('topology'); setCustomReply(null); }}
            className={`px-3 py-1.5 rounded-xl transition ${
              selectedTopic === 'topology'
                ? 'bg-emerald-600 text-white font-bold'
                : 'bg-slate-800 text-slate-300 hover:text-white'
            }`}
          >
            Topology (Genus 0–12 Invariants)
          </button>
          <button
            onClick={() => { setSelectedTopic('ten_pde'); setCustomReply(null); }}
            className={`px-3 py-1.5 rounded-xl transition ${
              selectedTopic === 'ten_pde'
                ? 'bg-cyan-600 text-white font-bold'
                : 'bg-slate-800 text-slate-300 hover:text-white'
            }`}
          >
            Ten-PDE Numerical Bounds
          </button>
        </div>

        {/* Content Body */}
        <div className="p-6 overflow-y-auto space-y-6">
          
          {/* Scientific Audit Report Card */}
          <div className="p-5 rounded-2xl bg-slate-950 border border-slate-800 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <h4 className="font-mono text-sm font-bold text-white">
                {currentReport.title}
              </h4>
              <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-slate-800 text-slate-300">
                {currentReport.category}
              </span>
            </div>

            {/* 4 Pillars of Scientific Epistemology */}
            <div className="space-y-3 font-sans text-xs">
              <div className="p-3 rounded-xl bg-slate-900/80 border border-slate-800">
                <span className="font-mono text-[11px] font-bold text-amber-400 block mb-1 uppercase">
                  1. What Was Hypothesized (Theoretical Claim):
                </span>
                <p className="text-slate-300 leading-relaxed">{currentReport.hypothesized}</p>
              </div>

              <div className="p-3 rounded-xl bg-slate-900/80 border border-slate-800">
                <span className="font-mono text-[11px] font-bold text-cyan-400 block mb-1 uppercase">
                  2. What The Software Computed (Numerical Execution):
                </span>
                <p className="text-slate-300 leading-relaxed font-mono text-[11px]">{currentReport.computed}</p>
              </div>

              <div className="p-3 rounded-xl bg-slate-900/80 border border-slate-800">
                <span className="font-mono text-[11px] font-bold text-purple-400 block mb-1 uppercase">
                  3. What Was Empirically Observed (Data &amp; Measurements):
                </span>
                <p className="text-slate-300 leading-relaxed">{currentReport.observed}</p>
              </div>

              <div className="p-3 rounded-xl bg-slate-900/80 border border-slate-800">
                <span className="font-mono text-[11px] font-bold text-emerald-400 block mb-1 uppercase">
                  4. What Has Been Independently Verified (Scientific Validity):
                </span>
                <p className="text-slate-300 leading-relaxed">{currentReport.verified}</p>
              </div>
            </div>

            {/* Analyst Bottom-Line Verdict */}
            <div className="p-3.5 rounded-xl bg-gradient-to-r from-slate-900 to-slate-950 border border-slate-700 font-mono text-xs flex items-start gap-2.5">
              <ShieldCheck className="w-4 h-4 text-cyan-400 shrink-0 mt-0.5" />
              <div>
                <span className="text-white font-bold block mb-0.5">Analyst Verdict:</span>
                <p className="text-slate-300 font-sans text-xs">{currentReport.conclusion}</p>
              </div>
            </div>
          </div>

          {/* Ask Gemini Input */}
          <div className="p-4 rounded-xl bg-slate-950 border border-slate-800">
            <span className="font-mono text-xs text-slate-300 font-bold block mb-2">
              Ask Evidence-Aware Scientific Analyst (Local Template):
            </span>
            <form onSubmit={handleCustomQuery} className="flex gap-2">
              <input
                type="text"
                placeholder="Ask about equation stability, AWS authentication, or hypothesis falsification..."
                value={userQuery}
                onChange={(e) => setUserQuery(e.target.value)}
                className="flex-grow px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-slate-200 font-mono text-xs focus:outline-none focus:border-cyan-400"
              />
              <button
                type="submit"
                className="px-4 py-2 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white font-mono text-xs font-semibold flex items-center gap-1.5 transition"
              >
                <Send className="w-3.5 h-3.5" />
                <span>Evaluate</span>
              </button>
            </form>

            {customReply && (
              <div className="mt-3 p-3 rounded-lg bg-slate-900 border border-cyan-500/40 font-mono text-xs text-slate-200">
                <span className="text-cyan-400 font-bold block mb-1">Analyst Response:</span>
                <p className="font-sans text-xs leading-relaxed text-slate-300">{customReply}</p>
              </div>
            )}
          </div>

        </div>

        {/* Footer */}
        <div className="px-6 py-3 border-t border-slate-800 bg-slate-950/80 flex items-center justify-between text-xs text-slate-400">
          <span>Axiom Zeta Innovations • Evidence-Aware Research Governance</span>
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
