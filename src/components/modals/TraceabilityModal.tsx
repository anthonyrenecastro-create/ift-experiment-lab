import React, { useState } from 'react';
import { useExperiment } from '../../context/ExperimentContext.tsx';
import { PDE_TRACEABILITY_LEDGER, HYPOTHESIS_REGISTRY } from '../../simulation/traceability_ledger.ts';
import { X, BookOpen, CheckCircle2, AlertTriangle, ShieldCheck, FileText, Layers, Download } from 'lucide-react';

export const TraceabilityModal: React.FC = () => {
  const { activeModal, setActiveModal, exportResearchBundle } = useExperiment();
  const [tab, setTab] = useState<'traceability' | 'hypotheses'>('traceability');

  if (activeModal !== 'traceability' && activeModal !== 'hypotheses') return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md">
      <div className="relative w-full max-w-5xl max-h-[90vh] bg-slate-900 border border-slate-700 rounded-2xl shadow-2xl flex flex-col overflow-hidden">
        
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-800 bg-slate-950/80">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-cyan-950 border border-cyan-800 text-cyan-400">
              <BookOpen className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-mono text-base font-bold text-white">
                PDE Traceability Ledger &amp; Hypothesis Registry
              </h3>
              <p className="text-xs text-slate-400">
                Phase 8 Mandatory Traceability System • Phase 13 Hypothesis Audit
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => exportResearchBundle('json')}
              className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 font-mono text-xs flex items-center gap-1.5 transition"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export JSON</span>
            </button>
            <button
              onClick={() => setActiveModal('none')}
              className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition"
              aria-label="Close dialog"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Tab Switcher */}
        <div className="flex items-center gap-2 px-6 pt-4 border-b border-slate-800 bg-slate-900 font-mono text-xs">
          <button
            onClick={() => setTab('traceability')}
            className={`pb-3 px-3 border-b-2 font-semibold transition ${
              tab === 'traceability'
                ? 'border-cyan-400 text-cyan-300'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            1. Ten-PDE Traceability Ledger
          </button>
          <button
            onClick={() => setTab('hypotheses')}
            className={`pb-3 px-3 border-b-2 font-semibold transition ${
              tab === 'hypotheses'
                ? 'border-purple-400 text-purple-300'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            2. Formal Hypotheses H1–H5 Registry
          </button>
        </div>

        {/* Content Body */}
        <div className="p-6 overflow-y-auto space-y-4">
          {tab === 'traceability' ? (
            <div className="space-y-4">
              <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 text-xs text-slate-400 leading-relaxed">
                <strong>Traceability Mandate:</strong> Every PDE links: 
                <span className="text-cyan-300 font-mono"> Source equation → Defined variables → Numerical operator → Implementing code → Automated unit test → Physical status</span>.
              </div>

              <div className="space-y-3">
                {PDE_TRACEABILITY_LEDGER.map((entry) => (
                  <div key={entry.pdeIndex} className="p-4 rounded-xl bg-slate-950 border border-slate-800 font-mono text-xs space-y-2">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2 border-b border-slate-800/80">
                      <div className="flex items-center gap-2">
                        <span className="w-6 h-6 rounded bg-cyan-950 text-cyan-300 border border-cyan-800 flex items-center justify-center font-bold">
                          {entry.pdeIndex}
                        </span>
                        <span className="text-white font-bold">{entry.fieldCode}</span>
                        <span className="text-cyan-400 font-semibold">{entry.sourceEquation}</span>
                      </div>
                      <span className={`px-2 py-0.5 rounded text-[10px] font-semibold ${
                        entry.status === 'DISSIPATIVE_VERIFIED'
                          ? 'bg-emerald-950 text-emerald-400 border border-emerald-800'
                          : entry.status === 'CONDITIONAL_STABILITY'
                          ? 'bg-amber-950 text-amber-300 border border-amber-800'
                          : 'bg-cyan-950 text-cyan-300 border border-cyan-800'
                      }`}>
                        {entry.status}
                      </span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px] text-slate-300 pt-1">
                      <div>
                        <span className="text-slate-500 uppercase block">Implementing Function:</span>
                        <span className="text-purple-300">{entry.implementingFunction}</span>
                      </div>
                      <div>
                        <span className="text-slate-500 uppercase block">Verification Test:</span>
                        <span className="text-emerald-400">{entry.testFunction}</span>
                      </div>
                    </div>

                    <div className="text-[11px] text-slate-400 pt-1">
                      <span className="text-slate-500 uppercase block">Assumptions &amp; Stability:</span>
                      <span>{entry.assumptions}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="p-3 rounded-xl bg-purple-950/40 border border-purple-500/30 text-xs text-purple-200 leading-relaxed font-sans">
                <strong>Hypothesis Registry (Draft-C Validation):</strong> Each hypothesis defines a measurable target, 
                an explicit null hypothesis, and a conventional baseline before evaluation to prevent post-hoc rationalization.
              </div>

              <div className="space-y-3">
                {HYPOTHESIS_REGISTRY.map((hypo) => (
                  <div key={hypo.id} className="p-4 rounded-xl bg-slate-950 border border-slate-800 font-mono text-xs space-y-2">
                    <div className="flex items-center justify-between pb-2 border-b border-slate-800">
                      <div className="flex items-center gap-2">
                        <span className="px-2 py-0.5 rounded bg-purple-950 text-purple-300 border border-purple-800 font-bold">
                          {hypo.id}
                        </span>
                        <span className="text-white font-bold">{hypo.title}</span>
                      </div>
                      <span className={`px-2 py-0.5 rounded text-[10px] font-semibold ${
                        hypo.status === 'SUPPORTED_IN_BOUNDED_REGIME'
                          ? 'bg-emerald-950 text-emerald-300 border border-emerald-800'
                          : hypo.status === 'INCONCLUSIVE_NO_ADVANTAGE'
                          ? 'bg-amber-950 text-amber-300 border border-amber-800'
                          : 'bg-rose-950 text-rose-300 border border-rose-800'
                      }`}>
                        {hypo.status}
                      </span>
                    </div>

                    <div className="space-y-1.5 text-[11px] text-slate-300 font-sans">
                      <div>
                        <strong className="text-slate-400 font-mono uppercase text-[10px]">Measurable Target: </strong>
                        <span>{hypo.measurableTarget}</span>
                      </div>
                      <div>
                        <strong className="text-rose-400 font-mono uppercase text-[10px]">Null Hypothesis: </strong>
                        <span className="text-slate-400">{hypo.nullHypothesis}</span>
                      </div>
                      <div>
                        <strong className="text-cyan-400 font-mono uppercase text-[10px]">Conventional Baseline: </strong>
                        <span>{hypo.conventionalBaseline}</span>
                      </div>
                      <div>
                        <strong className="text-emerald-400 font-mono uppercase text-[10px]">Empirical Result: </strong>
                        <span className="text-emerald-300">{hypo.empiricalResult} (p = {hypo.reproduciblePValue}, {hypo.confidenceInterval})</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-3 border-t border-slate-800 bg-slate-950/80 flex items-center justify-between text-xs text-slate-400">
          <span>Axiom Zeta Innovations • Scientific Traceability Ledger</span>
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
