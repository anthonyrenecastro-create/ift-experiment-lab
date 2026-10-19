export type ExecutionState =
  | 'NOT_CONFIGURED'
  | 'AUTHENTICATING'
  | 'READY'
  | 'SUBMITTED'
  | 'RUNNING'
  | 'COMPLETED'
  | 'FAILED'
  | 'CANCELLED'
  | 'SIMULATION_ONLY';

export interface BraketCapabilities {
  state: 'READY' | 'NOT_CONFIGURED';
  reason?: string;
  region?: string;
  deviceArn?: string;
  deviceName?: string;
  deviceType?: 'SIMULATOR' | 'QPU';
}

export interface BraketTaskRecord {
  taskArn: string;
  region: string;
  deviceArn: string;
  executionStatus: string;
  submittedAt: string;
  completedAt: string | null;
  shots: number;
  s3OutputLocation: string | null;
  measurementResults: {
    measurements: number[][] | null;
    measurementCounts: Record<string, number> | null;
    measurementProbabilities: Record<string, number> | null;
  } | null;
  executionError: string | null;
}

export interface LocalSimulationResult {
  state: 'SIMULATION_ONLY';
  provenance: 'LOCAL_QUANTUM_SIMULATOR';
  awsTaskExecuted: false;
  device: string;
  shots: number;
  measurementCounts: Record<string, number>;
}

const API_TOKEN = (import.meta as any).env?.VITE_IFT_API_TOKEN as string | undefined;

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(path, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      ...(API_TOKEN ? { 'X-IFT-API-Token': API_TOKEN } : {}),
      ...init?.headers,
    },
  });
  if (!response.ok) {
    const body = await response.json().catch(() => null);
    throw new Error(body?.detail ?? `Backend request failed (${response.status})`);
  }
  return response.json() as Promise<T>;
}

export function getBraketCapabilities(): Promise<BraketCapabilities> {
  return request('/api/braket/status');
}

export function runLocalQuantumSimulation(shots: number): Promise<LocalSimulationResult> {
  return request('/api/braket/simulate/local', {
    method: 'POST',
    body: JSON.stringify({ shots }),
  });
}

export async function submitBraketTask(shots: number): Promise<BraketTaskRecord> {
  return validateBraketTask(await request<unknown>('/api/braket/submit', {
    method: 'POST',
    body: JSON.stringify({ shots }),
  }));
}

export async function getBraketTask(taskArn: string): Promise<BraketTaskRecord> {
  return validateBraketTask(await request<unknown>(`/api/braket/task?taskArn=${encodeURIComponent(taskArn)}`));
}

export interface BraketTaskList {
  tasks: BraketTaskRecord[];
  count: number;
}

export async function listBraketTasks(limit = 50): Promise<BraketTaskList> {
  const data = await request<{ tasks: unknown[]; count: number }>(`/api/braket/tasks?limit=${limit}`);
  return {
    tasks: (data.tasks || []).map(validateBraketTask),
    count: data.count || 0,
  };
}

export interface FieldExperimentProvenance {
  fields: number[];
  gridPoints: number;
  dx: number;
  dt: number;
  steps: number;
  evolvedTime: number;
  l2Norms: number[];
  encoding: string;
}

export async function submitFieldExperiment(
  angles: number[],
  shots: number,
  label: string,
  fieldProvenance: FieldExperimentProvenance,
): Promise<BraketTaskRecord> {
  return validateBraketTask(await request<unknown>('/api/braket/submit-field', {
    method: 'POST',
    body: JSON.stringify({ angles, shots, label, fieldProvenance }),
  }));
}

export async function cancelBraketTask(taskArn: string): Promise<BraketTaskRecord> {
  return validateBraketTask(await request<unknown>('/api/braket/cancel', {
    method: 'POST',
    body: JSON.stringify({ taskArn }),
  }));
}

export function validateBraketTask(value: unknown): BraketTaskRecord {
  if (!value || typeof value !== 'object') throw new Error('Backend returned no Braket task record');
  const task = value as Partial<BraketTaskRecord>;
  const validStatuses = ['CREATED', 'QUEUED', 'RUNNING', 'CANCELLING', 'COMPLETED', 'FAILED', 'CANCELLED'];
  if (
    typeof task.taskArn !== 'string' || !task.taskArn.startsWith('arn:') ||
    typeof task.region !== 'string' || !task.region ||
    typeof task.deviceArn !== 'string' || !task.deviceArn.startsWith('arn:') ||
    typeof task.executionStatus !== 'string' || !validStatuses.includes(task.executionStatus) ||
    typeof task.submittedAt !== 'string' || !Number.isFinite(Date.parse(task.submittedAt)) ||
    typeof task.shots !== 'number' || !Number.isInteger(task.shots) || task.shots < 1
  ) {
    throw new Error('Backend returned an incomplete Braket task record');
  }
  if (task.executionStatus === 'COMPLETED') {
    if (!task.completedAt || !Number.isFinite(Date.parse(task.completedAt)) || !task.measurementResults) {
      throw new Error('Braket task is completed but its verified measurements are unavailable');
    }
    if (!task.measurementResults.measurements && !task.measurementResults.measurementCounts) {
      throw new Error('Braket task is completed but its measurement data is missing');
    }
  }
  if (task.executionStatus === 'FAILED' && !task.executionError) {
    throw new Error('Braket task failed without a backend execution error');
  }
  return task as BraketTaskRecord;
}

export function toExecutionState(status: string): ExecutionState {
  switch (status) {
    case 'CREATED':
    case 'QUEUED':
      return 'SUBMITTED';
    case 'RUNNING':
    case 'CANCELLING':
      return 'RUNNING';
    case 'COMPLETED':
      return 'COMPLETED';
    case 'FAILED':
      return 'FAILED';
    case 'CANCELLED':
      return 'CANCELLED';
    default:
      return 'NOT_CONFIGURED';
  }
}