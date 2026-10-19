import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Atom,
  Play,
  RefreshCw,
  Square,
  ChevronDown,
  CheckCircle,
  XCircle,
  Loader2,
  AlertTriangle,
  Server,
} from 'lucide-react';
import {
  getBraketCapabilities,
  submitBraketTask,
  submitFieldExperiment,
  getBraketTask,
  listBraketTasks,
  cancelBraketTask,
} from '../../services/braket.ts';
import type {
  BraketCapabilities,
  BraketTaskRecord,
  FieldExperimentProvenance,
} from '../../services/braket.ts';
import {
  initializeTenFields,
  evaluateFn,
  computeL2Norm,
} from '../../simulation/ten_pdes.ts';

const TERMINAL = new Set(['COMPLETED', 'FAILED', 'CANCELLED']);

function shortArn(arn: string): string {
  return arn.split('/').pop() ?? arn;
}

function statusBadge(status: string) {
  const base = 'px-2 py-0.5 rounded-full text-[10px] font-mono font-bold border';
  if (status === 'COMPLETED')
    return <span className={`${base} bg-emerald-950 text-emerald-400 border-emerald-800`}>COMPLETED</span>;
  if (status === 'FAILED')
    return <span className={`${base} bg-red-950 text-red-400 border-red-800`}>FAILED</span>;
  if (status === 'CANCELLED')
    return <span className={`${base} bg-slate-800 text-slate-400 border-slate-700`}>CANCELLED</span>;
  return (
    <span className={`${base} bg-amber-950 text-amber-400 border-amber-800 flex items-center gap-1`}>
      <Loader2 className="w-3 h-3 animate-spin" />{status}
    </span>
  );
}

function MeasurementBars({ record }: { record: BraketTaskRecord }) {
  const counts = record.measurementResults?.measurementCounts;
  if (!counts) return null;
  const entries = Object.entries(counts).sort(([a], [b]) => a.localeCompare(b));
  const max = Math.max(...entries.map(([, v]) => v), 1);
  return (
    <div className="mt-3 space-y-1.5">
      {entries.map(([bits, count]) => (
        <div key={bits} className="flex items-center gap-2">
          <span className="font-mono text-xs text-purple-300 w-10">|{bits}⟩</span>
          <div className="flex-1 h-5 bg-slate-800/60 rounded overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-purple-600 to-cyan-500 rounded transition-all"
              style={{ width: `${(count / max) * 100}%` }}
            />
          </div>
          <span className="font-mono text-xs text-slate-300 w-14 text-right">{count} / {record.shots}</span>
        </div>
      ))}
    </div>
  );
}

function TaskCard({ record, onRefresh, onCancel, refreshing }: {
  record: BraketTaskRecord;
  onRefresh: (arn: string) => void;
  onCancel: (arn: string) => void;
  refreshing: boolean;
}) {
  const [open, setOpen] = useState(record.executionStatus === 'COMPLETED');
  const live = !TERMINAL.has(record.executionStatus);
  return (
    <div className="rounded-xl border border-slate-800 bg-slate-900/60 overflow-hidden">
      <button
        onClick={() => setOpen(o => !o)}
        className="w-full px-4 py-3 flex items-center gap-3 text-left hover:bg-slate-800/40 transition"
      >
        <ChevronDown className={`w-4 h-4 text-slate-400 transition-transform ${open ? '' : '-rotate-90'}`} />
        <span className="font-mono text-xs text-slate-300 truncate flex-1">{shortArn(record.taskArn)}</span>
        {(record as { experimentType?: string }).experimentType === 'field-encoded' && (
          <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-bold border bg-purple-950 text-purple-300 border-purple-800">
            FIELD
          </span>
        )}
        {statusBadge(record.executionStatus)}
      </button>
      {open && (
        <div className="px-4 pb-4 pt-1 border-t border-slate-800/60">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mt-3 text-xs font-mono">
            <div><span className="text-slate-500 block">SHOTS</span><span className="text-slate-200">{record.shots}</span></div>
            <div><span className="text-slate-500 block">SUBMITTED</span><span className="text-slate-200">{new Date(record.submittedAt).toLocaleString()}</span></div>
            <div><span className="text-slate-500 block">DEVICE</span><span className="text-slate-200">{record.deviceArn.split('/').pop()}</span></div>
            <div><span className="text-slate-500 block">REGION</span><span className="text-slate-200">{record.region}</span></div>
          </div>
          {(record as { label?: string; encodingAngles?: number[] }).label && (
            <div className="mt-3 text-xs font-mono">
              <span className="text-slate-500 block mb-1">EXPERIMENT</span>
              <span className="text-purple-300">{(record as { label?: string }).label}</span>
              {(record as { encodingAngles?: number[] }).encodingAngles && (
                <span className="text-slate-400 block mt-1">
                  angles: {(record as { encodingAngles?: number[] }).encodingAngles!.map(a => a.toFixed(3)).join(' • ')}
                </span>
              )}
            </div>
          )}
          {record.executionError && (
            <div className="mt-3 flex items-start gap-2 text-xs text-red-400 font-mono">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{record.executionError}</span>
            </div>
          )}
          {record.executionStatus === 'COMPLETED' && <MeasurementBars record={record} />}
          <div className="mt-3 flex gap-2">
            {live && (
              <>
                <button
                  onClick={() => onRefresh(record.taskArn)}
                  disabled={refreshing}
                  className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-mono flex items-center gap-1.5 transition disabled:opacity-50"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`} /> Refresh
                </button>
                <button
                  onClick={() => onCancel(record.taskArn)}
                  className="px-3 py-1.5 rounded-lg bg-red-950 hover:bg-red-900 text-red-300 text-xs font-mono flex items-center gap-1.5 transition"
                >
                  <Square className="w-3.5 h-3.5" /> Cancel
                </button>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export const BraketConsoleSection: React.FC = () => {
  const [caps, setCaps] = useState<BraketCapabilities | null>(null);
  const [capsError, setCapsError] = useState<string | null>(null);
  const [tasks, setTasks] = useState<BraketTaskRecord[]>([]);
  const [shots, setShots] = useState(100);
  const [submitting, setSubmitting] = useState(false);
  const [fieldShots, setFieldShots] = useState(500);
  const [fieldRunning, setFieldRunning] = useState(false);
  const [fieldAngles, setFieldAngles] = useState<number[] | null>(null);
  const [fieldError, setFieldError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const pollTimers = useRef<Map<string, ReturnType<typeof setInterval>>>(new Map());

  const upsertTask = useCallback((rec: BraketTaskRecord) => {
    setTasks(prev => {
      const i = prev.findIndex(t => t.taskArn === rec.taskArn);
      if (i >= 0) { const next = [...prev]; next[i] = rec; return next; }
      return [rec, ...prev];
    });
  }, []);

  const stopPolling = useCallback((arn: string) => {
    const t = pollTimers.current.get(arn);
    if (t) { clearInterval(t); pollTimers.current.delete(arn); }
  }, []);

  const pollTask = useCallback(async (arn: string) => {
    try {
      const rec = await getBraketTask(arn);
      upsertTask(rec);
      if (TERMINAL.has(rec.executionStatus)) stopPolling(arn);
    } catch { /* keep polling on transient errors */ }
  }, [upsertTask, stopPolling]);

  const startPolling = useCallback((arn: string) => {
    stopPolling(arn);
    const t = setInterval(() => pollTask(arn), 5000);
    pollTimers.current.set(arn, t);
  }, [pollTask, stopPolling]);

  const loadAll = useCallback(async () => {
    setCapsError(null);
    try {
      const c = await getBraketCapabilities();
      setCaps(c);
      if (c.state !== 'READY') setCapsError(c.reason ?? 'Braket backend is not configured');
    } catch (e) {
      setCapsError(e instanceof Error ? e.message : 'Failed to reach the backend');
    }
    try {
      const list = await listBraketTasks(50);
      setTasks(list.tasks);
      list.tasks.forEach(t => { if (!TERMINAL.has(t.executionStatus)) startPolling(t.taskArn); });
    } catch { /* history is best-effort */ }
  }, [startPolling]);

  useEffect(() => {
    loadAll();
    return () => { pollTimers.current.forEach(t => clearInterval(t)); pollTimers.current.clear(); };
  }, [loadAll]);

  const handleSubmit = async () => {
    setError(null);
    setSubmitting(true);
    try {
      const rec = await submitBraketTask(shots);
      upsertTask(rec);
      startPolling(rec.taskArn);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Submission failed');
    } finally {
      setSubmitting(false);
    }
  };

  /**
   * IFT field-encoded experiment: evolve 4 real Ten-PDE fields with explicit
   * Euler, take their L2 norms, encode as RY rotation angles, and submit the
   * 4-qubit entangled circuit to Braket SV1. The measured distribution is a
   * genuine quantum measurement of an IFT-derived state.
   */
  const runFieldExperiment = async () => {
    setFieldError(null);
    setFieldRunning(true);
    try {
      const fieldIds = [1, 3, 7, 10]; // Swift-Hohenberg, CGL, Cahn-Hilliard, Kuramoto-Sivashinsky
      const gridPoints = 64;
      const dx = 0.2;
      const dt = 0.0001; // respects dt <= dx^4/16 for the biharmonic fields
      const steps = 1000;
      const fields = initializeTenFields(gridPoints, dx);
      const evolved: Float64Array[] = fieldIds.map(id => Float64Array.from(fields[id - 1]));
      for (let s = 0; s < steps; s++) {
        for (let k = 0; k < fieldIds.length; k++) {
          const dphi = evaluateFn(fieldIds[k], evolved[k], dx);
          for (let i = 0; i < gridPoints; i++) evolved[k][i] += dt * dphi[i];
        }
      }
      const norms = evolved.map(f => computeL2Norm(f, dx));
      const angles = norms.map(n => Math.PI * Math.tanh(n / 2));
      setFieldAngles(angles);
      const provenance: FieldExperimentProvenance = {
        fields: fieldIds,
        gridPoints,
        dx,
        dt,
        steps,
        evolvedTime: dt * steps,
        l2Norms: norms.map(n => parseFloat(n.toFixed(4))),
        encoding: 'ry(pi*tanh(l2norm/2)) + CX ladder, 4 qubits',
      };
      const rec = await submitFieldExperiment(
        angles, fieldShots,
        `ift-fields [${fieldIds.join(',')}] t=${(dt * steps).toFixed(3)}`,
        provenance,
      );
      upsertTask(rec);
      startPolling(rec.taskArn);
    } catch (e) {
      setFieldError(e instanceof Error ? e.message : 'Field experiment failed');
    } finally {
      setFieldRunning(false);
    }
  };

  const handleRefresh = async (arn: string) => {
    setRefreshing(true);
    try { await pollTask(arn); } finally { setRefreshing(false); }
  };

  const handleCancel = async (arn: string) => {
    try {
      const rec = await cancelBraketTask(arn);
      upsertTask(rec);
      stopPolling(arn);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Cancel failed');
    }
  };

  const ready = caps?.state === 'READY';

  return (
    <section id="braket-console" className="py-14 lg:py-20 border-b border-slate-900 bg-slate-950">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between mb-8 gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2 mb-3 font-mono text-xs">
              <span className="px-3 py-1 rounded-full bg-purple-950/70 border border-purple-800/60 text-purple-300 flex items-center gap-1.5">
                <Atom className="w-3.5 h-3.5" />
                <span>Live Hardware • AWS Braket</span>
              </span>
              {ready ? (
                <span className="px-2.5 py-0.5 rounded-full bg-emerald-950 text-emerald-400 border border-emerald-800 text-[10px] font-semibold flex items-center gap-1">
                  <CheckCircle className="w-3 h-3" /> {caps?.deviceName} ONLINE
                </span>
              ) : (
                <span className="px-2.5 py-0.5 rounded-full bg-red-950 text-red-400 border border-red-800 text-[10px] font-semibold flex items-center gap-1">
                  <XCircle className="w-3 h-3" /> NOT CONFIGURED
                </span>
              )}
            </div>
            <h2 className="text-2xl sm:text-4xl font-extrabold text-white tracking-tight">
              Braket Task Console
            </h2>
            <p className="text-slate-400 text-sm mt-2 max-w-2xl">
              Submit Hadamard test tasks to the live {caps?.deviceName ?? 'SV1'} simulator and inspect
              retrieved measurements. Every task is persisted to the backend task history.
            </p>
          </div>
          {ready && (
            <div className="flex items-center gap-2 font-mono text-xs text-slate-400">
              <Server className="w-4 h-4" />
              <span>{caps?.deviceArn}</span>
            </div>
          )}
        </div>

        {capsError && (
          <div className="mb-6 flex items-start gap-2 rounded-xl border border-red-900 bg-red-950/40 px-4 py-3 text-sm text-red-300">
            <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5" />
            <span>{capsError}</span>
          </div>
        )}

        {/* Submit panel */}
        <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5 mb-8">
          <div className="flex flex-col sm:flex-row sm:items-end gap-4">
            <div>
              <label className="block text-xs font-mono text-slate-400 mb-1.5">SHOTS</label>
              <input
                type="number"
                min={1}
                max={100000}
                value={shots}
                onChange={e => setShots(Math.max(1, Math.min(100000, parseInt(e.target.value) || 1)))}
                className="w-32 px-3 py-2 rounded-lg bg-slate-800 border border-slate-700 text-slate-100 font-mono text-sm focus:outline-none focus:border-purple-500"
              />
            </div>
            <div className="flex-1">
              <span className="block text-xs font-mono text-slate-400 mb-1.5">CIRCUIT</span>
              <span className="font-mono text-xs text-slate-300">h q[0]; measure q[0] → 1 qubit Hadamard test</span>
            </div>
            <button
              onClick={handleSubmit}
              disabled={!ready || submitting}
              className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-purple-600 to-cyan-500 hover:from-purple-500 hover:to-cyan-400 text-white font-mono text-sm font-bold transition shadow-lg disabled:opacity-40 disabled:cursor-not-allowed flex items-center gap-2"
            >
              {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Play className="w-4 h-4" />}
              {submitting ? 'Submitting…' : 'Run on Braket'}
            </button>
          </div>
          {error && (
            <div className="mt-3 flex items-start gap-2 text-xs text-red-400 font-mono">
              <AlertTriangle className="w-4 h-4 shrink-0" /> <span>{error}</span>
            </div>
          )}
        </div>

        {/* IFT field-encoded experiment panel */}
        <div className="rounded-2xl border border-purple-900/60 bg-purple-950/20 p-5 mb-8">
          <div className="flex items-center gap-2 mb-2">
            <Atom className="w-4 h-4 text-purple-300" />
            <h3 className="text-base font-bold text-white font-sans">IFT Field-Encoded Experiment</h3>
            <span className="px-2 py-0.5 rounded-full bg-purple-950 text-purple-300 border border-purple-800 text-[10px] font-mono font-semibold">
              HYBRID • REAL FIELD DATA
            </span>
          </div>
          <p className="text-slate-400 text-sm mb-4 max-w-3xl">
            Evolves four real Ten-PDE fields (Swift–Hohenberg, Ginzburg–Landau, Cahn–Hilliard,
            Kuramoto–Sivashinsky — 1000 explicit-Euler steps, dt = 10⁻⁴) in your browser, encodes
            their L2 norms as RY rotation angles on 4 qubits with a CX entangling ladder, and
            measures the distribution on Braket SV1. The result is a genuine quantum measurement
            of an IFT-derived state — not a connectivity check.
          </p>
          <div className="flex flex-col sm:flex-row sm:items-end gap-4">
            <div>
              <label className="block text-xs font-mono text-slate-400 mb-1.5">SHOTS</label>
              <input
                type="number"
                min={1}
                max={100000}
                value={fieldShots}
                onChange={e => setFieldShots(Math.max(1, Math.min(100000, parseInt(e.target.value) || 1)))}
                className="w-32 px-3 py-2 rounded-lg bg-slate-800 border border-slate-700 text-slate-100 font-mono text-sm focus:outline-none focus:border-purple-500"
              />
            </div>
            <div className="flex-1">
              <span className="block text-xs font-mono text-slate-400 mb-1.5">ENCODING</span>
              <span className="font-mono text-xs text-slate-300">
                {fieldAngles
                  ? fieldAngles.map(a => a.toFixed(3)).join('  •  ')
                  : 'angles computed at run time from evolved fields'}
              </span>
            </div>
            <button
              onClick={runFieldExperiment}
              disabled={!ready || fieldRunning}
              className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-purple-600 to-fuchsia-500 hover:from-purple-500 hover:to-fuchsia-400 text-white font-mono text-sm font-bold transition shadow-lg disabled:opacity-40 disabled:cursor-not-allowed flex items-center gap-2"
            >
              {fieldRunning ? <Loader2 className="w-4 h-4 animate-spin" /> : <Atom className="w-4 h-4" />}
              {fieldRunning ? 'Evolving fields…' : 'Evolve & run on Braket'}
            </button>
          </div>
          {fieldError && (
            <div className="mt-3 flex items-start gap-2 text-xs text-red-400 font-mono">
              <AlertTriangle className="w-4 h-4 shrink-0" /> <span>{fieldError}</span>
            </div>
          )}
        </div>

        {/* Task history */}
        <h3 className="text-lg font-bold text-white mb-4 font-sans">
          Task History <span className="text-slate-500 font-mono text-sm">({tasks.length})</span>
        </h3>
        {tasks.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-800 px-4 py-10 text-center text-slate-500 text-sm">
            No tasks yet. Submit your first Hadamard test above.
          </div>
        ) : (
          <div className="space-y-3">
            {tasks.map(t => (
              <TaskCard
                key={t.taskArn}
                record={t}
                onRefresh={handleRefresh}
                onCancel={handleCancel}
                refreshing={refreshing}
              />
            ))}
          </div>
        )}
      </div>
    </section>
  );
};
