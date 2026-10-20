import React, { useEffect, useState } from 'react';
import { useExperiment } from '../../context/ExperimentContext.tsx';
import {
  cancelBraketTask,
  getBraketCapabilities,
  getBraketTask,
  runLocalQuantumSimulation,
  submitBraketTask,
  toExecutionState,
  type BraketCapabilities,
  type BraketTaskRecord,
  type ExecutionState,
} from '../../services/braket.ts';
import {
  X,
  Cloud,
  CheckCircle2,
  Cpu,
  ShieldCheck,
  Server,
  Play,
  Layers,
  AlertTriangle,
} from 'lucide-react';

export const AwsDeployModal: React.FC = () => {
  const { activeModal, setActiveModal } = useExperiment();
  const [executionState, setExecutionState] = useState<ExecutionState>('NOT_CONFIGURED');
  const [capabilities, setCapabilities] = useState<BraketCapabilities | null>(null);
  const [task, setTask] = useState<BraketTaskRecord | null>(null);
  const [localResult, setLocalResult] = useState<{ device: string; shots: number; measurementCounts: Record<string, number> } | null>(null);
  const [shots, setShots] = useState(100);
  const [notice, setNotice] = useState('');
  const [localSimAvailable, setLocalSimAvailable] = useState<boolean | null>(null);

  const isModalOpen = activeModal === 'awsDeploy';

  useEffect(() => {
    if (!isModalOpen) return;
    let cancelled = false;
    // The local simulator exists only in the optional local Python backend
    // (backend/app.py, POST /api/braket/simulate/local). Hosted deployments
    // serve api/braket/*.py, which has no such route and answers 404, while
    // the real route answers 405 to a GET. Probe with GET so no simulation
    // is executed, and only offer the button when the backend is connected.
    fetch('/api/braket/simulate/local', { method: 'GET' })
      .then(response => { if (!cancelled) setLocalSimAvailable(response.status !== 404); })
      .catch(() => { if (!cancelled) setLocalSimAvailable(false); });
    return () => { cancelled = true; };
  }, [isModalOpen]);

  useEffect(() => {
    if (!isModalOpen || task) return;
    let cancelled = false;
    setExecutionState('AUTHENTICATING');
    setNotice('Checking backend authentication and configured Braket device...');
    getBraketCapabilities()
      .then(result => {
        if (cancelled) return;
        setCapabilities(result);
        setExecutionState(result.state);
        setNotice(result.reason ?? 'Backend responded. No task has been submitted.');
      })
      .catch(error => {
        if (cancelled) return;
        setCapabilities({ state: 'NOT_CONFIGURED' });
        setExecutionState('NOT_CONFIGURED');
        setNotice(error instanceof Error ? error.message : 'Braket backend is unavailable.');
      });
    return () => { cancelled = true; };
  }, [isModalOpen, task]);

  useEffect(() => {
    if (!isModalOpen || !task || !['SUBMITTED', 'RUNNING'].includes(executionState)) return;
    const poll = window.setInterval(() => {
      getBraketTask(task.taskArn)
        .then(record => {
          setTask(record);
          setExecutionState(toExecutionState(record.executionStatus));
          setNotice(record.executionStatus === 'COMPLETED'
            ? 'AWS returned the task record and measurement results.'
            : `AWS task status: ${record.executionStatus}`);
        })
        .catch(error => {
          setNotice(error instanceof Error ? error.message : 'Could not refresh the AWS task record.');
        });
    }, 5000);
    return () => window.clearInterval(poll);
  }, [isModalOpen, task, executionState]);

  const submitTask = async () => {
    setExecutionState('AUTHENTICATING');
    setNotice('Verifying backend credentials and submitting a Braket task...');
    try {
      const record = await submitBraketTask(shots);
      setTask(record);
      setExecutionState(toExecutionState(record.executionStatus));
      setNotice(`Braket accepted task ${record.taskArn}`);
    } catch (error) {
      setExecutionState('NOT_CONFIGURED');
      setNotice(error instanceof Error ? error.message : 'Braket task submission failed.');
    }
  };

  const cancelTask = async () => {
    if (!task) return;
    setNotice('Requesting cancellation from Amazon Braket...');
    try {
      const record = await cancelBraketTask(task.taskArn);
      setTask(record);
      setExecutionState(toExecutionState(record.executionStatus));
      setNotice(`AWS task status: ${record.executionStatus}`);
    } catch (error) {
      setNotice(error instanceof Error ? error.message : 'Braket task cancellation failed.');
    }
  };

  const showDemo = () => {
    setTask(null);
    setLocalResult(null);
    setExecutionState('AUTHENTICATING');
    setNotice('Running the Braket local statevector simulator. No AWS request will be sent.');
    runLocalQuantumSimulation(shots)
      .then(result => {
        if (result.awsTaskExecuted || result.state !== 'SIMULATION_ONLY') {
          throw new Error('Local simulator returned an invalid execution record');
        }
        setLocalResult(result);
        setExecutionState('SIMULATION_ONLY');
        setNotice('Local quantum simulation completed. DEMO — NO AWS TASK EXECUTED.');
      })
      .catch(error => {
        setExecutionState(capabilities?.state ?? 'NOT_CONFIGURED');
        setNotice(error instanceof Error ? error.message : 'Local quantum simulator is unavailable.');
      });
  };

  const stateLabel: Record<ExecutionState, string> = {
    NOT_CONFIGURED: 'Not configured',
    AUTHENTICATING: 'Authenticating',
    READY: 'Ready',
    SUBMITTED: 'Submitted / queued',
    RUNNING: 'Running',
    COMPLETED: 'Completed with verified results',
    FAILED: 'Failed',
    CANCELLED: 'Cancelled',
    SIMULATION_ONLY: 'DEMO — NO AWS TASK EXECUTED',
  };

  if (!isModalOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md">
      <div className="relative w-full max-w-3xl max-h-[90vh] bg-slate-900 border border-slate-700 rounded-2xl shadow-2xl flex flex-col overflow-hidden">
        
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-800 bg-slate-950/80">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-amber-950 border border-amber-800 text-amber-400">
              <Cloud className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-mono text-base font-bold text-white">
                Amazon Braket Task Console
              </h3>
              <p className="text-xs text-slate-400">
                Backend-authenticated task submission • No browser AWS credentials
              </p>
            </div>
          </div>

          <button
            onClick={() => setActiveModal('none')}
            className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition"
            aria-label="Close AWS deployment modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-6 overflow-y-auto space-y-5">
          
          {/* Explicit Transparency Banner on AWS Connection Reality */}
          <div className="p-4 rounded-xl bg-amber-950/40 border border-amber-500/50 shadow-inner font-sans text-xs">
            <div className="flex items-center gap-2 mb-1.5 text-amber-300 font-mono font-bold">
              <ShieldCheck className="w-4 h-4 text-amber-400" />
              <span>Execution and authentication status:</span>
            </div>
            <p className="text-slate-300 leading-relaxed">
              <strong>{stateLabel[executionState]}.</strong> AWS tasks are submitted only through the authenticated Python backend, using its AWS credential chain. This modal does not provision CloudFormation, IAM roles, ECS services, or buckets. A completed state requires a backend task record and retrieved measurements.
            </p>
          </div>

          {/* Scientific Callout: Why IFT Protects Topological Qubits */}
          <div className="p-4 rounded-xl bg-gradient-to-br from-cyan-950/40 via-purple-950/30 to-slate-900 border border-cyan-500/40 shadow-inner">
            <div className="flex items-center gap-2 mb-2 text-cyan-300 font-mono text-xs font-semibold">
              <Cpu className="w-4 h-4 text-cyan-400" />
              <span>Research interpretation</span>
            </div>
            <p className="text-xs text-slate-200 leading-relaxed font-sans">
              IFT and the proposed high-genus encoding are theoretical research hypotheses. The displayed manifold is a model; it does not establish a hardware encoding, topological protection, or immunity to environmental noise. AWS task results are reported separately from these interpretations.
            </p>
          </div>

          {/* Cloud Infrastructure Topology Preview */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 font-mono text-xs">
            <div className="p-3 bg-slate-950 rounded-xl border border-slate-800">
              <div className="flex items-center gap-2 text-cyan-400 font-bold mb-1">
                <Cpu className="w-4 h-4" />
                <span>{capabilities?.deviceName ?? 'Configured Braket device'}</span>
              </div>
              <p className="text-[11px] text-slate-400">
                {capabilities?.deviceType === 'QPU' ? 'Physical QPU task target.' : capabilities?.deviceType === 'SIMULATOR' ? 'AWS cloud simulator task target.' : 'Device type is not verified until backend readiness succeeds.'}
              </p>
            </div>

            <div className="p-3 bg-slate-950 rounded-xl border border-slate-800">
              <div className="flex items-center gap-2 text-purple-400 font-bold mb-1">
                <Server className="w-4 h-4" />
                <span>Local simulator</span>
              </div>
              <p className="text-[11px] text-slate-400">
                Braket local CPU statevector execution; no AWS task is created.
              </p>
            </div>

            <div className="p-3 bg-slate-950 rounded-xl border border-slate-800">
              <div className="flex items-center gap-2 text-amber-400 font-bold mb-1">
                <Layers className="w-4 h-4" />
                <span>Braket task output</span>
              </div>
              <p className="text-[11px] text-slate-400">
                AWS output location is shown only when returned by the task record.
              </p>
            </div>
          </div>

          {/* Backend task status */}
          <div className="p-4 bg-slate-950 rounded-xl border border-slate-800">
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-mono text-slate-300">
                Braket execution state:
              </span>
              <span className={`text-xs font-mono font-bold ${executionState === 'COMPLETED' ? 'text-emerald-400' : executionState === 'FAILED' ? 'text-rose-400' : 'text-amber-400'}`}>
                {stateLabel[executionState]}
              </span>
            </div>
            <p className="mb-3 text-xs text-slate-400">{notice}</p>
            {capabilities?.state === 'READY' && !task && executionState === 'READY' && (
              <label className="flex items-center gap-3 text-xs text-slate-300">
                Shots
                <input
                  type="number"
                  min={1}
                  max={100000}
                  step={1}
                  value={shots}
                  onChange={event => setShots(Math.max(1, Math.min(100000, Number(event.target.value) || 1)))}
                  className="w-28 rounded border border-slate-700 bg-slate-900 px-2 py-1 text-white"
                />
              </label>
            )}
            {task && (
              <dl className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px] font-mono text-slate-300">
                <div><dt className="text-slate-500">Task ARN</dt><dd className="break-all">{task.taskArn}</dd></div>
                <div><dt className="text-slate-500">Region / device</dt><dd className="break-all">{task.region} / {task.deviceArn}</dd></div>
                <div><dt className="text-slate-500">Submitted / shots</dt><dd>{task.submittedAt} / {task.shots}</dd></div>
                {task.completedAt && <div><dt className="text-slate-500">Completed</dt><dd>{task.completedAt}</dd></div>}
                {task.s3OutputLocation && <div className="sm:col-span-2"><dt className="text-slate-500">S3 output</dt><dd className="break-all">{task.s3OutputLocation}</dd></div>}
                {task.executionError && <div className="sm:col-span-2 text-rose-300"><dt className="text-slate-500">Execution error</dt><dd>{task.executionError}</dd></div>}
                {task.measurementResults && <div className="sm:col-span-2"><dt className="text-slate-500">Retrieved measurement results</dt><dd className="break-all">{JSON.stringify(task.measurementResults.measurementCounts ?? task.measurementResults.measurements)}</dd></div>}
              </dl>
            )}
            {localResult && (
              <dl className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px] font-mono text-slate-300">
                <div><dt className="text-slate-500">Local simulator</dt><dd>{localResult.device}</dd></div>
                <div><dt className="text-slate-500">Shots / measurement counts</dt><dd>{localResult.shots} / {JSON.stringify(localResult.measurementCounts)}</dd></div>
              </dl>
            )}
            {executionState === 'SIMULATION_ONLY' && (
              <button
                onClick={() => {
                  setLocalResult(null);
                  setExecutionState('AUTHENTICATING');
                  getBraketCapabilities()
                    .then(result => {
                      setCapabilities(result);
                      setExecutionState(result.state);
                      setNotice(result.reason ?? 'AWS readiness checked. No task has been submitted.');
                    })
                    .catch(error => {
                      setExecutionState('NOT_CONFIGURED');
                      setNotice(error instanceof Error ? error.message : 'Braket backend is unavailable.');
                    });
                }}
                className="mt-3 px-3 py-1.5 rounded bg-slate-800 text-slate-300 font-mono text-xs"
              >
                Recheck AWS readiness
              </button>
            )}
            {executionState === 'NOT_CONFIGURED' && (
              <div className="flex items-center gap-2 text-xs text-amber-300"><AlertTriangle className="h-4 w-4" />No Braket task can be submitted until backend authentication and device configuration are ready.</div>
            )}
          </div>

        </div>

        {/* Footer Actions */}
        <div className="px-6 py-4 border-t border-slate-800 bg-slate-950/80 flex items-center justify-between">
          <span className="text-xs font-mono text-slate-400">
            Region: {capabilities?.region ?? 'not verified'}
          </span>

          <div className="flex items-center gap-3">
            <button
              onClick={() => setActiveModal('none')}
              className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 font-mono text-xs transition"
            >
              Cancel
            </button>
            <button
              onClick={() => void submitTask()}
              disabled={executionState !== 'READY' || Boolean(task) || shots < 1}
              className={`px-5 py-2 rounded-xl font-mono text-xs font-bold flex items-center gap-2 transition shadow-lg ${
                executionState !== 'READY' || task
                  ? 'bg-slate-700 text-slate-400 cursor-not-allowed'
                  : 'bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-400 hover:to-orange-400 text-slate-950 shadow-amber-500/20'
              }`}
            >
              <Play className="w-4 h-4 fill-current" />
              <span>Submit Braket task</span>
            </button>
            {task && ['SUBMITTED', 'RUNNING'].includes(executionState) && (
              <button onClick={() => void cancelTask()} className="px-4 py-2 rounded-xl bg-rose-950 text-rose-300 font-mono text-xs">Cancel task</button>
            )}
            {!task && (
              <div className="flex flex-col items-end gap-1">
                <button
                  onClick={showDemo}
                  disabled={localSimAvailable !== true}
                  title={localSimAvailable === true
                    ? 'Run the Braket local statevector simulator (no AWS task is created)'
                    : 'Local simulator backend not connected'}
                  className="px-4 py-2 rounded-xl bg-slate-800 text-slate-300 font-mono text-xs disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Run local simulator
                </button>
                {localSimAvailable === false && (
                  <span className="text-[10px] font-mono text-slate-500">
                    Local simulator backend not connected
                  </span>
                )}
              </div>
            )}
            {executionState === 'COMPLETED' && <CheckCircle2 className="h-4 w-4 text-emerald-400" aria-label="Verified task completed" />}
          </div>
        </div>

      </div>
    </div>
  );
};
