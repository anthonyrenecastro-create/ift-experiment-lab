"""GET /api/braket/task?taskArn=... — fetch a Braket task record.

Mirrors backend/app.py::get_task (query param replaces the path param).
"""
from http.server import BaseHTTPRequestHandler
import os
import sys
from urllib.parse import urlparse, parse_qs

sys.path.insert(0, os.path.dirname(__file__))
from _lib import _send, check_token, task_record, save_task_record, get_stored_task_record


class handler(BaseHTTPRequestHandler):
    def do_GET(self):
        if not check_token(self):
            return
        qs = parse_qs(urlparse(self.path).query)
        task_arn = (qs.get("taskArn") or [""])[0]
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
            record = task_record(task_arn, region)
            # Refresh the stored backend record; once measurements are
            # retrieved for a COMPLETED task they persist with the record.
            # Merge: preserve enrichment fields (experimentType, label,
            # encodingAngles, fieldProvenance) that the live Braket API
            # does not return.
            try:
                stored = get_stored_task_record(task_arn) or {}
                for key in ("experimentType", "label", "encodingAngles", "fieldProvenance"):
                    if key in stored and key not in record:
                        record[key] = stored[key]
                save_task_record(record)
            except Exception:
                pass
            _send(self, 200, record)
        except PermissionError as e:
            _send(self, 403, {"detail": str(e)})
        except ValueError as e:
            _send(self, 502, {"detail": str(e)})
        except Exception as e:
            _send(self, 502, {"detail": f"Unable to retrieve the Braket task record: {type(e).__name__}: {str(e)[:300]}"})

    def log_message(self, *args):
        pass
