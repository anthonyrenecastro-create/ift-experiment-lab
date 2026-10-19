"""GET /api/braket/status — AWS + Braket device readiness check.

Mirrors backend/app.py::braket_status. Returns {state: READY|NOT_CONFIGURED, ...}.
"""
from http.server import BaseHTTPRequestHandler
import os
import sys

sys.path.insert(0, os.path.dirname(__file__))
from _lib import _send, check_token, get_config, aws_session


class handler(BaseHTTPRequestHandler):
    def do_GET(self):
        if not check_token(self):
            return
        cfg = get_config()
        if not cfg:
            _send(self, 200, {"state": "NOT_CONFIGURED",
                              "reason": "Braket backend configuration is incomplete"})
            return
        region, device_arn, _ = cfg
        try:
            from botocore.exceptions import BotoCoreError, ClientError, NoCredentialsError
            session = aws_session(region)
            if session.get_credentials() is None:
                raise NoCredentialsError()
            session.client("sts").get_caller_identity()
            device = session.client("braket").get_device(deviceArn=device_arn)
        except Exception:
            _send(self, 200, {"state": "NOT_CONFIGURED",
                              "reason": "AWS credentials or Braket device are unavailable"})
            return
        if device.get("deviceStatus") != "ONLINE":
            _send(self, 200, {"state": "NOT_CONFIGURED",
                              "reason": "Configured Braket device is not online"})
            return
        _send(self, 200, {
            "state": "READY",
            "region": region,
            "deviceArn": device_arn,
            "deviceName": device.get("deviceName"),
            "deviceType": device.get("deviceType"),
        })

    def log_message(self, *args):
        pass
