"""POST /api/braket/submit-field — submit an IFT field-encoded experiment to Braket.

Unlike /api/braket/submit (fixed Hadamard smoke test), this endpoint accepts
four rotation angles derived from a real IFT field computation (e.g. L2 norms
of evolved Ten-PDE fields) and encodes them into a 4-qubit circuit:

    ry(a0) q[0]; ry(a1) q[1]; ry(a2) q[2]; ry(a3) q[3];
    cx q[0],q[1]; cx q[1],q[2]; cx q[2],q[3];
    measure all.

The measured distribution is a genuine quantum measurement of an
IFT-derived state — a hybrid classical-field / quantum-measurement data
point. It does not prove IFT; it records what the encoding produces.

Body: {
  "angles": [a0, a1, a2, a3]  (radians, finite),
  "shots": int 1..100000,
  "label": str <= 80,
  "fieldProvenance": { ... }  (opaque, stored with the record)
}
Returns 202 with the task record (experimentType: "field-encoded").
"""
from http.server import BaseHTTPRequestHandler
import json
import math
import os
import sys
import uuid
from datetime import datetime, timezone

sys.path.insert(0, os.path.dirname(__file__))
from _lib import _send, _read_json, check_token, get_config, aws_session, save_task_record


def build_field_qasm(angles: list[float]) -> str:
    lines = [
        "OPENQASM 3.0;",
        "qubit[4] q;",
        "bit[4] b;",
    ]
    for i, a in enumerate(angles):
        lines.append(f"ry({a:.6f}) q[{i}];")
    lines.append("cnot q[0], q[1];")
    lines.append("cnot q[1], q[2];")
    lines.append("cnot q[2], q[3];")
    for i in range(4):
        lines.append(f"b[{i}] = measure q[{i}];")
    return "\n".join(lines) + "\n"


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

        angles = body.get("angles")
        if (not isinstance(angles, list) or len(angles) != 4
                or not all(isinstance(a, (int, float)) and math.isfinite(a) for a in angles)):
            _send(self, 400, {"detail": "angles must be a list of 4 finite numbers (radians)"})
            return
        angles = [float(a) for a in angles]

        try:
            shots = int(body.get("shots", 500))
        except (TypeError, ValueError):
            shots = 500
        if not 1 <= shots <= 100_000:
            _send(self, 400, {"detail": "shots must be between 1 and 100000"})
            return

        label = str(body.get("label", ""))[:80]
        provenance = body.get("fieldProvenance")
        if not isinstance(provenance, dict):
            provenance = {}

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
                "source": build_field_qasm(angles),
            }
            response = client.create_quantum_task(
                action=json.dumps(action),
                clientToken=str(uuid.uuid4()),
                deviceArn=device_arn,
                shots=shots,
                outputS3Bucket=bucket,
                outputS3KeyPrefix="ift-experiment-lab/field",
            )
            task_arn = response.get("quantumTaskArn")
            if not task_arn:
                _send(self, 502, {"detail": "Braket did not return a task ARN"})
                return
        except (NoCredentialsError, BotoCoreError, ClientError) as e:
            _send(self, 502, {"detail": f"Braket field-experiment submission failed: {type(e).__name__}: {str(e)[:300]}"})
            return
        except Exception as e:
            _send(self, 502, {"detail": f"Braket field-experiment error: {type(e).__name__}: {str(e)[:300]}"})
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
            "experimentType": "field-encoded",
            "label": label,
            "encodingAngles": angles,
            "fieldProvenance": provenance,
        }
        try:
            save_task_record(record)
        except Exception:
            pass
        _send(self, 202, record)

    def log_message(self, *args):
        pass
