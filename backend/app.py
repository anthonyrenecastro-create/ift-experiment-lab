from __future__ import annotations

import json
import os
import secrets
import uuid
from datetime import datetime, timezone
from typing import Any

import boto3
from braket.circuits import Circuit
from braket.devices import LocalSimulator
from botocore.exceptions import BotoCoreError, ClientError, NoCredentialsError
from fastapi import Depends, FastAPI, Header, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

from backend.scientific import run_ten_field_simulation


app = FastAPI(title="IFT Experiment Lab API", version="1.0.0")
allowed_origins = [
    origin.strip()
    for origin in os.getenv("IFT_ALLOWED_ORIGINS", "http://localhost:3000").split(",")
    if origin.strip()
]
app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins,
    allow_credentials=True,
    allow_methods=["GET", "POST"],
    allow_headers=["content-type", "x-ift-api-token"],
)


class SubmitRequest(BaseModel):
    shots: int = Field(default=100, ge=1, le=100_000)


class ScientificRunRequest(BaseModel):
    grid_points: int = Field(default=32, ge=16, le=256)
    dx: float = Field(default=0.2, gt=0, le=2)
    final_time: float = Field(default=0.01, gt=0, le=0.25)
    coupling_mode: str = Field(default="none", pattern="^(none|uniform_linear|random_matched|frequency_resonant|ift_sinusoidal|adaptive_tensor)$")
    epsilon: float = Field(default=0, ge=0, le=1)


def require_api_token(x_ift_api_token: str | None = Header(default=None)) -> None:
    expected = os.getenv("IFT_API_TOKEN")
    if not expected:
        raise HTTPException(status_code=503, detail="Backend API authentication is not configured")
    if not x_ift_api_token or not secrets.compare_digest(x_ift_api_token, expected):
        raise HTTPException(status_code=401, detail="Unauthorized")


def configuration() -> tuple[str, str, str]:
    region = os.getenv("AWS_REGION", "")
    device_arn = os.getenv("BRAKET_DEVICE_ARN", "")
    bucket = os.getenv("BRAKET_S3_BUCKET", "")
    if not region or not device_arn or not bucket:
        raise HTTPException(
            status_code=503,
            detail="Set AWS_REGION, BRAKET_DEVICE_ARN, and BRAKET_S3_BUCKET on the backend",
        )
    arn_parts = device_arn.split(":", 5)
    if len(arn_parts) != 6 or arn_parts[2] != "braket" or arn_parts[3] != region:
        raise HTTPException(status_code=503, detail="Configured Braket device ARN does not match AWS_REGION")
    return region, device_arn, bucket


def aws_session(region: str) -> boto3.Session:
    return boto3.Session(region_name=region)


def as_iso(value: Any) -> str | None:
    if value is None:
        return None
    if isinstance(value, datetime):
        if value.tzinfo is None:
            value = value.replace(tzinfo=timezone.utc)
        return value.isoformat()
    return str(value)


def read_measurements(s3_client: Any, bucket: str, directory: str) -> dict[str, Any]:
    key = f"{directory.rstrip('/')}/results.json"
    try:
        response = s3_client.get_object(Bucket=bucket, Key=key)
        result = json.loads(response["Body"].read())
    except (ClientError, KeyError, json.JSONDecodeError) as exc:
        raise HTTPException(status_code=503, detail="Task completed; Braket results are not yet available") from exc

    return {
        "measurements": result.get("measurements"),
        "measurementCounts": result.get("measurementCounts"),
        "measurementProbabilities": result.get("measurementProbabilities"),
    }


def task_record(task_arn: str, region: str) -> dict[str, Any]:
    try:
        task = aws_session(region).client("braket").get_quantum_task(taskArn=task_arn)
    except (BotoCoreError, ClientError) as exc:
        raise HTTPException(status_code=502, detail="Unable to retrieve the Braket task record") from exc

    status = task.get("status")
    submitted_at = as_iso(task.get("createdAt"))
    shots = task.get("shots")
    device_arn = task.get("deviceArn")
    task_region = task_arn.split(":")[3] if len(task_arn.split(":")) > 3 else region
    output_bucket = task.get("outputS3Bucket")
    output_directory = task.get("outputS3Directory")
    if not status or not submitted_at or not shots or not device_arn or task_region != region:
        raise HTTPException(status_code=502, detail="Braket returned an incomplete task record")
    if device_arn != os.getenv("BRAKET_DEVICE_ARN"):
        raise HTTPException(status_code=403, detail="Braket task does not belong to the configured device")

    measurements = None
    if status == "COMPLETED":
        if not output_bucket or not output_directory:
            raise HTTPException(status_code=502, detail="Completed Braket task has no S3 result location")
        try:
            measurements = read_measurements(
                aws_session(region).client("s3"), output_bucket, output_directory
            )
        except HTTPException:
            raise
        if measurements["measurements"] is None and measurements["measurementCounts"] is None:
            raise HTTPException(status_code=503, detail="Braket results contain no retrieved measurements")

    return {
        "taskArn": task_arn,
        "region": task_region,
        "deviceArn": device_arn,
        "executionStatus": status,
        "submittedAt": submitted_at,
        "completedAt": as_iso(task.get("endedAt")),
        "shots": shots,
        "s3OutputLocation": (
            f"s3://{output_bucket}/{output_directory}" if output_bucket and output_directory else None
        ),
        "measurementResults": measurements,
        "executionError": task.get("failureReason"),
    }


@app.get("/api/braket/status", dependencies=[Depends(require_api_token)])
def braket_status() -> dict[str, Any]:
    try:
        region, device_arn, _ = configuration()
        session = aws_session(region)
        if session.get_credentials() is None:
            raise NoCredentialsError()
        session.client("sts").get_caller_identity()
        device = session.client("braket").get_device(deviceArn=device_arn)
    except HTTPException:
        return {"state": "NOT_CONFIGURED", "reason": "Braket backend configuration is incomplete"}
    except (NoCredentialsError, BotoCoreError, ClientError):
        return {"state": "NOT_CONFIGURED", "reason": "AWS credentials or Braket device are unavailable"}

    if device.get("deviceStatus") != "ONLINE":
        return {"state": "NOT_CONFIGURED", "reason": "Configured Braket device is not online"}
    return {
        "state": "READY",
        "region": region,
        "deviceArn": device_arn,
        "deviceName": device.get("deviceName"),
        "deviceType": device.get("deviceType"),
    }


@app.post("/api/braket/tasks", status_code=202, dependencies=[Depends(require_api_token)])
def submit_task(request: SubmitRequest) -> dict[str, Any]:
    region, device_arn, bucket = configuration()
    session = aws_session(region)
    try:
        if session.get_credentials() is None:
            raise NoCredentialsError()
        session.client("sts").get_caller_identity()
        client = session.client("braket")
        device = client.get_device(deviceArn=device_arn)
        if device.get("deviceStatus") != "ONLINE":
            raise HTTPException(status_code=409, detail="Configured Braket device is not online")
        action = {
            "braketSchemaHeader": {"name": "braket.ir.openqasm.program", "version": "1"},
            "source": (
                "OPENQASM 3.0;\n"
                "qubit[1] q;\n"
                "bit[1] b;\n"
                "h q[0];\n"
                "b[0] = measure q[0];\n"
            ),
        }
        response = client.create_quantum_task(
            action=json.dumps(action),
            clientToken=str(uuid.uuid4()),
            deviceArn=device_arn,
            shots=request.shots,
            outputS3Bucket=bucket,
            outputS3KeyPrefix="ift-experiment-lab",
        )
        task_arn = response.get("quantumTaskArn")
        if not task_arn:
            raise HTTPException(status_code=502, detail="Braket did not return a task ARN")
    except HTTPException:
        raise
    except (NoCredentialsError, BotoCoreError, ClientError) as exc:
        raise HTTPException(status_code=502, detail="Braket task submission failed") from exc
    return {
        "taskArn": task_arn,
        "region": region,
        "deviceArn": device_arn,
        "executionStatus": "CREATED",
        "submittedAt": datetime.now(timezone.utc).isoformat(),
        "completedAt": None,
        "shots": request.shots,
        "s3OutputLocation": None,
        "measurementResults": None,
        "executionError": None,
    }


@app.get("/api/braket/tasks/{task_arn:path}", dependencies=[Depends(require_api_token)])
def get_task(task_arn: str) -> dict[str, Any]:
    region = os.getenv("AWS_REGION", "")
    configured_device = os.getenv("BRAKET_DEVICE_ARN", "")
    if not region or not configured_device or not task_arn.startswith("arn:"):
        raise HTTPException(status_code=400, detail="Invalid or unconfigured Braket task")
    task_region = task_arn.split(":")[3] if len(task_arn.split(":")) > 3 else ""
    if task_region != region:
        raise HTTPException(status_code=400, detail="Task region does not match backend configuration")
    return task_record(task_arn, region)


@app.post("/api/braket/tasks/{task_arn:path}/cancel", dependencies=[Depends(require_api_token)])
def cancel_task(task_arn: str) -> dict[str, Any]:
    region = os.getenv("AWS_REGION", "")
    configured_device = os.getenv("BRAKET_DEVICE_ARN", "")
    if not region or not configured_device or not task_arn.startswith("arn:"):
        raise HTTPException(status_code=400, detail="Invalid or unconfigured Braket task")
    task_region = task_arn.split(":")[3] if len(task_arn.split(":")) > 3 else ""
    if task_region != region:
        raise HTTPException(status_code=400, detail="Task region does not match backend configuration")
    try:
        aws_session(region).client("braket").cancel_quantum_task(taskArn=task_arn)
    except (BotoCoreError, ClientError) as exc:
        raise HTTPException(status_code=502, detail="Braket task cancellation failed") from exc
    return task_record(task_arn, region)


@app.post("/api/scientific/ten-pde", dependencies=[Depends(require_api_token)])
def run_scientific_model(request: ScientificRunRequest) -> dict[str, Any]:
    try:
        return run_ten_field_simulation(
            grid_points=request.grid_points,
            dx=request.dx,
            final_time=request.final_time,
            coupling_mode=request.coupling_mode,
            epsilon=request.epsilon,
        )
    except (ValueError, FloatingPointError) as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc


@app.post("/api/braket/simulate/local", dependencies=[Depends(require_api_token)])
def run_local_quantum_simulation(request: SubmitRequest) -> dict[str, Any]:
    circuit = Circuit().h(0).measure(0)
    result = LocalSimulator("braket_sv").run(circuit, shots=request.shots).result()
    return {
        "state": "SIMULATION_ONLY",
        "provenance": "LOCAL_QUANTUM_SIMULATOR",
        "awsTaskExecuted": False,
        "device": "Braket local statevector simulator (braket_sv)",
        "shots": request.shots,
        "measurementCounts": result.measurement_counts,
    }