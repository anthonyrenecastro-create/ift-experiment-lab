"""POST /api/braket/cancel — cancel a Braket task.

Mirrors backend/app.py::cancel_task. Body: {"taskArn": "arn:aws:braket:..."}.
"""
from http.server import BaseHTTPRequestHandler
import os
import sys

sys.path.insert(0, os.path.dirname(__file__))
from _lib import _send, _read_json, check_token, aws_session, task_record


class handler(BaseHTTPRequestHandler):
    def do_POST(self):
        if not check_token(self):
            return
        body = _read_json(self)
        task_arn = body.get("taskArn", "")
        region = os.getenv("AWS_REGION", "")
        configured_device = os.getenv("BRAKET_DEVICE_ARN", "")
        if not region or not configured_device or not task_arn.startswith("arn:"):
            _send(self, 400, {"detail": "Invalid or unconfigured Braket task"})
            return
        task_region = task_arn.split(":")[3] if len(task_arn.split(":")) > 3 else ""
        if task_region != region:
            _send(self, 400, {"detail": "Task region does not match backend configuration"})
            return
        try:
            from botocore.exceptions import BotoCoreError, ClientError
            aws_session(region).client("braket").cancel_quantum_task(quantumTaskArn=task_arn)
        except (BotoCoreError, ClientError):
            _send(self, 502, {"detail": "Braket task cancellation failed"})
            return
        try:
            _send(self, 200, task_record(task_arn, region))
        except Exception as e:
            _send(self, 502, {"detail": str(e) if isinstance(e, ValueError) else "Unable to retrieve the Braket task record"})

    def log_message(self, *args):
        pass
