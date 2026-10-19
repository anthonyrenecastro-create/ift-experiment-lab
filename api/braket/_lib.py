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
        # Normalize: Braket may echo the ARN with the region filled in
        def _norm(a: str) -> str:
            p = a.split(":", 5)
            return ":".join(p[:3] + ["", p[4], p[5]]) if len(p) == 6 else a
        if _norm(device_arn) != _norm(os.getenv("BRAKET_DEVICE_ARN", "")):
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


# ---------------------------------------------------------------------------
# Backend task-record store (S3-backed).
#
# Every submitted task gets a durable backend record at
#   s3://<bucket>/ift-experiment-lab/task-records/<taskId>.json
# independent of the live Braket API. When measurements are retrieved for a
# COMPLETED task, the stored record is updated in place. This is the
# backend's own task history — the foundation for the task console UI.
# ---------------------------------------------------------------------------

TASK_RECORDS_PREFIX = "ift-experiment-lab/task-records"


def task_id_from_arn(task_arn: str) -> str:
    return task_arn.rstrip("/").split("/")[-1]


def save_task_record(record: dict[str, Any]) -> None:
    """Persist a task record to S3 (create or overwrite)."""
    from botocore.exceptions import BotoCoreError, ClientError
    bucket = os.getenv("BRAKET_S3_BUCKET", "")
    region = os.getenv("AWS_REGION", "")
    if not bucket or not region:
        raise ValueError("S3 task-record store is not configured")
    task_id = task_id_from_arn(record["taskArn"])
    key = f"{TASK_RECORDS_PREFIX}/{task_id}.json"
    body = json.dumps({**record, "recordUpdatedAt": datetime.now(timezone.utc).isoformat()},
                      indent=2).encode("utf-8")
    aws_session(region).client("s3").put_object(
        Bucket=bucket, Key=key, Body=body, ContentType="application/json")


def get_stored_task_record(task_arn: str) -> dict[str, Any] | None:
    """Fetch a stored task record, or None if absent."""
    from botocore.exceptions import ClientError
    bucket = os.getenv("BRAKET_S3_BUCKET", "")
    region = os.getenv("AWS_REGION", "")
    if not bucket or not region:
        return None
    key = f"{TASK_RECORDS_PREFIX}/{task_id_from_arn(task_arn)}.json"
    try:
        obj = aws_session(region).client("s3").get_object(Bucket=bucket, Key=key)
        return json.loads(obj["Body"].read().decode("utf-8"))
    except ClientError as e:
        if e.response.get("Error", {}).get("Code") in ("NoSuchKey", "404"):
            return None
        raise


def list_task_records(limit: int = 50) -> list[dict[str, Any]]:
    """List stored task records, newest first (by S3 LastModified)."""
    bucket = os.getenv("BRAKET_S3_BUCKET", "")
    region = os.getenv("AWS_REGION", "")
    if not bucket or not region:
        return []
    s3 = aws_session(region).client("s3")
    records: list[dict[str, Any]] = []
    token: str | None = None
    while len(records) < limit:
        kwargs: dict[str, Any] = {"Bucket": bucket, "Prefix": TASK_RECORDS_PREFIX + "/",
                                  "MaxKeys": min(limit, 100)}
        if token:
            kwargs["ContinuationToken"] = token
        resp = s3.list_objects_v2(**kwargs)
        for obj in resp.get("Contents", []):
            if len(records) >= limit:
                break
            try:
                body = s3.get_object(Bucket=bucket, Key=obj["Key"])["Body"].read()
                rec = json.loads(body.decode("utf-8"))
                rec["_s3LastModified"] = as_iso(obj.get("LastModified"))
                records.append(rec)
            except Exception:
                continue
        token = resp.get("NextContinuationToken")
        if not token or not resp.get("IsTruncated"):
            break
    records.sort(key=lambda r: r.get("submittedAt") or "", reverse=True)
    return records
