import React from 'react';
import { useExperiment } from '../../context/ExperimentContext.tsx';
import { X, Download, Terminal, Play, CheckCircle2, Copy } from 'lucide-react';

export const NotebookModal: React.FC = () => {
  const { activeModal, setActiveModal } = useExperiment();
  const [copied, setCopied] = React.useState(false);

  if (activeModal !== 'notebook') return null;

  const handleDownload = () => {
    const notebookData = {
      cells: [
        {
          cell_type: "markdown",
          metadata: { language: "markdown" },
          source: [
            "# IFT ten-field numerical model\n",
            "This notebook runs the proposed Draft-C model using the local Python backend. Numerical output does not validate the physical interpretation.\n"
          ]
        },
        {
          cell_type: "code",
          execution_count: null,
          metadata: { language: "python" },
          outputs: [],
          source: [
            "from backend.scientific import run_ten_field_simulation\n\n",
            "result = run_ten_field_simulation(\n",
            "    grid_points=32, dx=0.2, final_time=0.01,\n",
            "    coupling_mode='none', epsilon=0.0,\n",
            ")\n",
            "print('Provenance:', result['provenance'])\n",
            "print('Solver:', result['solver'])\n",
            "print('Physical interpretation validated:', result['physicalInterpretationValidated'])\n",
            "print('Field L2 norms:', result['fieldL2Norms'])\n"
          ]
        }
      ],
      metadata: {
        language_info: { name: "python" }
      },
      nbformat: 4,
      nbformat_minor: 5
    };

    const blob = new Blob([JSON.stringify(notebookData, null, 2)], { type: 'application/x-ipynb+json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'IFT_Quantum_Manifold_Prototype.ipynb';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const copyCode = () => {
    navigator.clipboard.writeText(`from backend.scientific import run_ten_field_simulation\n\nresult = run_ten_field_simulation(grid_points=32, dx=0.2, final_time=0.01)\nprint(result['provenance'])\nprint(result['fieldL2Norms'])`);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md">
      <div className="relative w-full max-w-4xl max-h-[88vh] bg-slate-900 border border-slate-700 rounded-2xl shadow-2xl flex flex-col overflow-hidden">
        
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-800 bg-slate-950/80">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-cyan-950 border border-cyan-800 text-cyan-400">
              <Terminal className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-mono text-base font-bold text-white">
                IFT_Quantum_Manifold_Prototype.ipynb
              </h3>
              <p className="text-xs text-slate-400">
                Local Python model • Dependencies in backend/requirements.txt
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handleDownload}
              className="px-3 py-1.5 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white font-mono text-xs font-semibold flex items-center gap-1.5 transition shadow"
            >
              <Download className="w-4 h-4" />
              <span>Download .ipynb</span>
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

        {/* Notebook Content Preview */}
        <div className="p-6 overflow-y-auto space-y-6 font-mono text-xs text-slate-300">
          
          {/* Cell 1: Markdown */}
          <div className="p-4 rounded-xl bg-slate-950 border border-slate-800/80">
            <div className="text-[11px] text-slate-400 mb-2 font-sans font-medium uppercase">
              Markdown Cell [1]
            </div>
            <h4 className="text-sm font-bold text-cyan-300 mb-2 font-sans">
              # Information Field Theory (IFT) to High-Genus Quantum Circuit
            </h4>
            <p className="text-slate-300 font-sans leading-relaxed text-xs">
              The notebook runs a periodic one-dimensional numerical model of the proposed ten-field system. It does not map Lorenz dynamics into a quantum state or demonstrate topological protection.
            </p>
          </div>

          {/* Cell 2: Python Code */}
          <div className="p-4 rounded-xl bg-slate-950 border border-slate-800/80">
            <div className="flex items-center justify-between text-[11px] text-slate-400 mb-2">
              <span className="flex items-center gap-1.5 text-emerald-400">
                <Play className="w-3.5 h-3.5 fill-current" /> In [1]:
              </span>
              <button
                onClick={copyCode}
                className="text-slate-400 hover:text-white flex items-center gap-1 transition"
              >
                {copied ? <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copied ? 'Copied' : 'Copy'}</span>
              </button>
            </div>
            <pre className="text-slate-200 overflow-x-auto leading-relaxed text-[11px]">
{`from backend.scientific import run_ten_field_simulation

result = run_ten_field_simulation(
  grid_points=32,
  dx=0.2,
  final_time=0.01,
  coupling_mode="none",
  epsilon=0.0,
)

print("Provenance:", result["provenance"])
print("Solver:", result["solver"])
print("Physical interpretation validated:", result["physicalInterpretationValidated"])
print("Field L2 norms:", result["fieldL2Norms"])`}
            </pre>
          </div>

          {/* Cell 3: Output */}
          <div className="p-4 rounded-xl bg-slate-950/60 border border-slate-800 text-slate-300 font-mono text-xs">
            <span className="text-slate-400 block mb-1">Output [1]:</span>
            <div className="text-amber-300">Not executed in this preview. Run the code in a configured Python environment to generate numerical output.</div>
          </div>

        </div>

        {/* Footer */}
        <div className="px-6 py-3 border-t border-slate-800 bg-slate-950/80 flex items-center justify-between text-xs text-slate-400">
          <span>Notebook preview: theoretical model, numerical output not precomputed</span>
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
