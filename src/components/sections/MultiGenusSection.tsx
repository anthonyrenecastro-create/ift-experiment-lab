import React from 'react';
import { useExperiment } from '../../context/ExperimentContext.tsx';
import { GenusChoice } from '../../types/ift.ts';
import { GENUS_SPECIFICATIONS } from '../../simulation/manifold_genera.ts';
import {
  Compass,
  Layers,
  CheckCircle2,
  AlertCircle,
  Activity,
  Cpu,
  Info,
} from 'lucide-react';

export const MultiGenusSection: React.FC = () => {
  const {
    selectedGenus,
    setSelectedGenus,
    currentGenusData,
    setActiveModal,
  } = useExperiment();

  const genusOptions: GenusChoice[] = [0, 1, 2, 5, 12];

  return (
    <section id="multi-genus-section" className="py-14 lg:py-20 border-b border-slate-900 bg-slate-950">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Section Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between mb-8 gap-4">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-950/70 border border-emerald-800/60 text-xs font-mono text-emerald-400 mb-3">
              <Compass className="w-3.5 h-3.5" />
              <span>Phase 4 • Configurable Manifold Research (g ∈ &#123;0, 1, 2, 5, 12&#125;)</span>
            </div>
            <h2 className="text-2xl sm:text-4xl font-extrabold text-white tracking-tight font-sans">
              Topological Manifold <span className="text-transparent bg-clip-text bg-gradient-to-r from-emerald-400 via-teal-300 to-cyan-400">Research Laboratory</span>
            </h2>
            <p className="text-slate-400 text-sm sm:text-base mt-2 max-w-2xl">
              Investigate how high-genus topology (&Sigma;<sub>g</sub>) alters graph Laplacian spectra, Betti homology ranks, 
              and defect suppression. Rigorously distinguishes Euler characteristic &chi; = 2 - 2g from the first Betti number b<sub>1</sub> = 2g.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setActiveModal('hypotheses')}
              className="px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-200 font-mono text-xs flex items-center gap-2 transition"
            >
              <Layers className="w-4 h-4 text-emerald-400" />
              <span>Hypothesis H3 Registry</span>
            </button>
          </div>
        </div>

        {/* Genus Selector Tabs */}
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 mb-8 font-mono text-xs">
          {genusOptions.map((g) => {
            const isSelected = selectedGenus === g;
            const spec = GENUS_SPECIFICATIONS[g];
            return (
              <button
                key={g}
                onClick={() => setSelectedGenus(g)}
                className={`p-4 rounded-2xl border text-left transition-all ${
                  isSelected
                    ? 'bg-emerald-950/70 border-emerald-400 text-white shadow-xl shadow-emerald-950/40 ring-1 ring-emerald-400/50'
                    : 'bg-slate-900/60 border-slate-800 text-slate-400 hover:text-slate-200 hover:bg-slate-900'
                }`}
              >
                <div className="flex items-center justify-between mb-1">
                  <span className="font-bold text-sm text-emerald-300">Genus {g}</span>
                  <span className="text-[10px] text-slate-500 font-sans">χ = {spec.eulerChar}</span>
                </div>
                <div className="text-[11px] text-slate-400 line-clamp-1 font-sans">
                  {spec.name.split('(')[1]?.replace(')', '') || `Σ_${g}`}
                </div>
              </button>
            );
          })}
        </div>

        {/* Topology Analysis Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          
          {/* Left: Mathematical Invariant Card */}
          <div className="lg:col-span-6 bg-slate-900/90 border border-slate-800 rounded-2xl p-6 shadow-xl">
            <div className="flex items-center justify-between pb-3 mb-4 border-b border-slate-800">
              <h3 className="font-mono text-sm font-bold text-white flex items-center gap-2">
                <Layers className="w-4 h-4 text-emerald-400" />
                <span>Topological Invariants &amp; Homology</span>
              </h3>
              <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-emerald-950 text-emerald-300 border border-emerald-800">
                Closed Orientable Surface
              </span>
            </div>

            <p className="text-xs text-slate-300 font-sans leading-relaxed mb-4">
              {GENUS_SPECIFICATIONS[selectedGenus].description}
            </p>

            {/* Invariant Values Display */}
            <div className="grid grid-cols-3 gap-3 font-mono text-center mb-5">
              <div className="p-3 bg-slate-950 rounded-xl border border-slate-800">
                <span className="text-[10px] text-slate-500 uppercase block">Euler Char (χ)</span>
                <span className="text-xl font-bold text-emerald-400">{currentGenusData.eulerCharacteristic}</span>
                <span className="text-[10px] text-slate-500 block mt-0.5">χ = 2 - 2g</span>
              </div>
              <div className="p-3 bg-slate-950 rounded-xl border border-slate-800">
                <span className="text-[10px] text-slate-500 uppercase block">First Betti (b₁)</span>
                <span className="text-xl font-bold text-cyan-400">{currentGenusData.betti1}</span>
                <span className="text-[10px] text-slate-500 block mt-0.5">b₁ = 2g independent 1-cycles</span>
              </div>
              <div className="p-3 bg-slate-950 rounded-xl border border-slate-800">
                <span className="text-[10px] text-slate-500 uppercase block">Components (b₀)</span>
                <span className="text-xl font-bold text-purple-400">{currentGenusData.betti0}</span>
                <span className="text-[10px] text-slate-500 block mt-0.5">Connected</span>
              </div>
            </div>

            {/* Crucial Distinction Callout for Genus 12 */}
            {selectedGenus === 12 && (
              <div className="p-4 rounded-xl bg-cyan-950/40 border border-cyan-500/40 font-mono text-xs text-cyan-200 mb-4 flex items-start gap-3">
                <Info className="w-5 h-5 text-cyan-400 shrink-0 mt-0.5" />
                <div>
                  <span className="font-bold block mb-1">Rigor Check (Euler Char vs Betti Number):</span>
                  For Genus 12, the Euler characteristic is <strong>χ = 2 - 2(12) = -22</strong>, while the first Betti number is <strong>b₁ = 2(12) = 24</strong>. 
                  Our mathematical engine rigorously distinguishes the topological invariant 22 from the 24 independent homology cycles.
                </div>
              </div>
            )}

            {/* Spectral & Defect Properties */}
            <div className="space-y-2.5 font-mono text-xs">
              <div className="flex justify-between p-2.5 rounded-lg bg-slate-950/70 border border-slate-800/80">
                <span className="text-slate-400">Laplacian Spectral Gap (λ₂):</span>
                <span className="text-white font-semibold">{currentGenusData.laplacianSpectralGap}</span>
              </div>
              <div className="flex justify-between p-2.5 rounded-lg bg-slate-950/70 border border-slate-800/80">
                <span className="text-slate-400">Mean Gaussian Curvature (K):</span>
                <span className="text-cyan-400 font-semibold">{currentGenusData.curvatureMean}</span>
              </div>
              <div className="flex justify-between p-2.5 rounded-lg bg-slate-950/70 border border-slate-800/80">
                <span className="text-slate-400">Estimated Defect Density:</span>
                <span className="text-emerald-400 font-semibold">{currentGenusData.defectDensity} defects/area</span>
              </div>
            </div>
          </div>

          {/* Right: Manifold Mesh Graph Structure */}
          <div className="lg:col-span-6 bg-slate-900/90 border border-slate-800 rounded-2xl p-6 shadow-xl font-mono text-xs">
            <div className="flex items-center justify-between pb-3 mb-4 border-b border-slate-800">
              <h3 className="font-mono text-sm font-bold text-white flex items-center gap-2">
                <Activity className="w-4 h-4 text-cyan-400" />
                <span>Manifold Graph Discretization</span>
              </h3>
              <span className="text-[10px] text-slate-400">
                {currentGenusData.nodes.length} Vertices • {currentGenusData.edges.length} Couplers
              </span>
            </div>

            {/* 2D Projected Mesh Node Visualizer */}
            <div className="p-4 bg-slate-950 rounded-xl border border-slate-800/80 mb-4 h-64 flex items-center justify-center relative overflow-hidden">
              <svg viewBox="-25 -25 50 50" className="w-full h-full">
                {/* Edges */}
                {currentGenusData.edges.map((e, idx) => {
                  const src = currentGenusData.nodes.find(n => n.id === e.source);
                  const tgt = currentGenusData.nodes.find(n => n.id === e.target);
                  if (!src || !tgt) return null;
                  return (
                    <line
                      key={idx}
                      x1={src.x}
                      y1={src.y}
                      x2={tgt.x}
                      y2={tgt.y}
                      stroke={e.id.includes('bridge') ? '#38bdf8' : '#1e293b'}
                      strokeWidth={e.id.includes('bridge') ? '1.2' : '0.6'}
                      strokeOpacity="0.8"
                    />
                  );
                })}

                {/* Nodes */}
                {currentGenusData.nodes.map((node, idx) => (
                  <circle
                    key={idx}
                    cx={node.x}
                    cy={node.y}
                    r={node.isSyndromeNode ? '1.4' : '1.0'}
                    fill={node.isSyndromeNode ? '#f59e0b' : '#10b981'}
                  />
                ))}
              </svg>

              <div className="absolute bottom-2 right-2 text-[10px] text-slate-500 font-mono">
                Projected (x, y) coordinates
              </div>
            </div>

            {/* Graph Properties Breakdown */}
            <div className="p-3 bg-slate-950 rounded-xl border border-slate-800 text-slate-400 font-sans text-xs leading-relaxed">
              <span className="text-emerald-400 font-mono font-bold block mb-1">
                Topological Protection Mechanism:
              </span>
              In high-genus surfaces (g &ge; 2), logical quantum states are stored in global homology cycles. 
              Local environmental noise cannot alter the non-local Wilson loop without cutting across the entire handle, 
              providing intrinsic fault tolerance against local phase flips.
            </div>
          </div>

        </div>

      </div>
    </section>
  );
};
