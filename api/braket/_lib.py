"""Shared helpers for the IFT Experiment Lab serverless Braket API.

Mirrors backend/app.py: token auth, AWS session, configuration, task records.
"""
from __future__ import annotations

import json
import os
from datetime import datetime, timezone
from http.server import BaseHTTPRequestHandler
from typing import Any


def _send(handler: BaseHTTPRequestHandler, status: int, payload: Any) -> None:
    body = json.dumps(payload).encode("utf-8")
    handler.send_response(status)
    handler.send_header("Content-Type", "application/json")
    handler.send_header("Content-Length", str(len(body)))
    handler.end_headers()
    handler.wfile.write(body)


def _read_json(handler: BaseHTTPRequestHandler) -> dict:
    length = int(handler.headers.get("Content-Length") or 0)
    if not length:
        return {}
    try:
        return json.loads(handler.rfile.read(length).decode("utf-8"))
    except Exception:
        return {}


def check_token(handler: BaseHTTPRequestHandler) -> bool:
    """Returns True if authorized (or no token configured). Sends 401/503 otherwise."""
    expected = os.getenv("IFT_API_TOKEN")
    if not expected:
        _send(handler, 503, {"detail": "Backend API authentication is not configured"})
        return False
    provided = handler.headers.get("X-IFT-API-Token")
    # constant-time comparison
    import secrets
    if not provided or not secrets.compare_digest(provided, expected):
        _send(handler, 401, {"detail": "Unauthorized"})
        return False
    return True


def get_config() -> tuple[str, str, str] | None:
    region = os.getenv("AWS_REGION", "")
    device_arn = os.getenv("BRAKET_DEVICE_ARN", "")
    bucket = os.getenv("BRAKET_S3_BUCKET", "")
    if not region or not device_arn or not bucket:
        return None
    parts = device_arn.split(":", 5)
    # Managed Braket devices use an empty region segment:
    # arn:aws:braket:::device/quantum-simulator/amazon/sv1
    if len(parts) != 6 or parts[2] != "braket" or parts[3] not in ("", region):
        return None
    return region, device_arn, bucket


def aws_session(region: str):
    import boto3
    return boto3.Session(region_name=region)


def as_iso(value: Any) -> str | None:
    if value is None:
        return None
    if isinstance(value, datetime):
        dt = value if value.tzinfo else value.replace(tzinfo=timezone.utc)
        return dt.astimezone(timezone.utc).isoformat()
    return str(value)


def read_measurements(s3_client: Any, bucket: str, directory: str) -> dict[str, Any]:
    """Read Braket results.json from S3, mirroring backend/app.py."""
    import boto3
    from botocore.exceptions import ClientError
    key = f"{directory.rstrip('/')}/results.json"
    try:
        obj = s3_client.get_object(Bucket=bucket, Key=key)
        data = json.loads(obj["Body"].read().decode("utf-8"))
    except ClientError:
        return {"measurements": None, "measurementCounts": None, "measurementProbabilities": None}
    measurements = data.get("measurements")
    counts: dict[str, int] = {}
    if isinstance(measurements, list):
        for shot in measurements:
            bitstr = "".join(str(int(b)) for b in shot)
            counts[bitstr] = counts.get(bitstr, 0) + 1
    total = sum(counts.values())
    probs = {k: v / total for k, v in counts.items()} if total else None
    return {
        "measurements": measurements,
        "measurementCounts": counts or None,
        "measurementProbabilities": probs,
    }


def task_record(task_arn: str, region: str) -> dict[str, Any]:
    from botocore.exceptions import BotoCoreError, ClientError
    task = aws_session(region).client("braket").get_quantum_task(quantumTaskArn=task_arn)
    status = task.get("status")
    submitted_at = as_iso(task.get("createdAt"))
    shots = task.get("shots")
    device_arn = task.get("deviceArn")
    task_region = task_arn.split(":")[3] if len(task_arn.split(":")) > 3 else region
    output_bucket = task.get("outputS3Bucket")
    output_directory = task.get("outputS3Directory")
    if not status or not submitted_at or not shots or not device_arn or task_region != region:
        raise ValueError("Braket returned an incomplete task record")
    if device_arn != os.getenv("BRAKET_DEVICE_ARN"):
        raise PermissionError("Braket task does not belong to the configured device")
    measurements = None
    if status == "COMPLETED":
        if not output_bucket or not output_directory:
            raise ValueError("Completed Braket task has no S3 result location")
        measurements = read_measurements(
            aws_session(region).client("s3"), output_bucket, output_directory
        )
        if measurements["measurements"] is None and measurements["measurementCounts"] is None:
            raise ValueError("Braket results contain no retrieved measurements")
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
