export interface TenPdeRunRequest {
  grid_points: number;
  dx: number;
  final_time: number;
  coupling_mode: string;
  epsilon: number;
}

export interface TenPdeRunResult {
  provenance: 'NUMERICAL_SIMULATION';
  physicalInterpretationValidated: false;
  solver: string;
  relativeTolerance: number;
  absoluteTolerance: number;
  spatialBoundary: string;
  gridPoints: number;
  dx: number;
  time: number;
  acceptedSteps: number;
  couplingMode: string;
  epsilon: number;
  fieldL2Norms: number[];
  sineGordonVelocityL2Norm: number;
  fields: { real: number[]; imag: number[] | null }[];
}

export async function runTenPdeBackend(request: TenPdeRunRequest): Promise<TenPdeRunResult> {
  const response = await fetch('/api/scientific/ten-pde', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(request),
  });
  if (!response.ok) {
    const body = await response.json().catch(() => null);
    throw new Error(body?.detail ?? `Python backend request failed (${response.status})`);
  }
  const result = await response.json() as TenPdeRunResult;
  if (
    result.provenance !== 'NUMERICAL_SIMULATION' ||
    result.physicalInterpretationValidated !== false ||
    result.fields?.length !== 10 ||
    result.fieldL2Norms?.length !== 10
  ) {
    throw new Error('Python backend returned incomplete or invalid scientific-run metadata');
  }
  return result;
}