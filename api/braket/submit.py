"""POST /api/braket/submit — submit a Hadamard test task to Braket.

Mirrors backend/app.py::submit_task. Body: {"shots": int (1..100000)}.
Returns 202 with the task record.
"""
from http.server import BaseHTTPRequestHandler
import json
import os
import sys
import uuid
from datetime import datetime, timezone

sys.path.insert(0, os.path.dirname(__file__))
from _lib import _send, _read_json, check_token, get_config, aws_session, save_task_record


class handler(BaseHTTPRequestHandler):
    def do_POST(self):
        if not check_token(self):
            return
        cfg = get_config()
        if not cfg:
            _send(self, 503, {"detail": "Set AWS_REGION, BRAKET_DEVICE_ARN, and BRAKET_S3_BUCKET on the backend"})
            return
        region, device_arn, bucket = cfg
        body = _read_json(self)
        try:
            shots = int(body.get("shots", 100))
        except (TypeError, ValueError):
            shots = 100
        if not 1 <= shots <= 100_000:
            _send(self, 400, {"detail": "shots must be between 1 and 100000"})
            return
        try:
            from botocore.exceptions import BotoCoreError, ClientError, NoCredentialsError
            session = aws_session(region)
            if session.get_credentials() is None:
                raise NoCredentialsError()
            session.client("sts").get_caller_identity()
            client = session.client("braket")
            device = client.get_device(deviceArn=device_arn)
            if device.get("deviceStatus") != "ONLINE":
                _send(self, 409, {"detail": "Configured Braket device is not online"})
                return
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
                shots=shots,
                outputS3Bucket=bucket,
                outputS3KeyPrefix="ift-experiment-lab",
            )
            task_arn = response.get("quantumTaskArn")
            if not task_arn:
                _send(self, 502, {"detail": "Braket did not return a task ARN"})
                return
        except (NoCredentialsError, BotoCoreError, ClientError):
            _send(self, 502, {"detail": "Braket task submission failed"})
            return
        record = {
            "taskArn": task_arn,
            "region": region,
            "deviceArn": device_arn,
            "executionStatus": "CREATED",
            "submittedAt": datetime.now(timezone.utc).isoformat(),
            "completedAt": None,
            "shots": shots,
            "s3OutputLocation": None,
            "measurementResults": None,
            "executionError": None,
        }
        # Persist the backend task record (best-effort; the Braket task exists regardless)
        try:
            save_task_record(record)
        except Exception:
            pass
        _send(self, 202, record)

    def log_message(self, *args):
        pass
