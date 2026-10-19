"""GET /api/braket/tasks — list backend task records (newest first).

Returns the backend's own S3-backed task history, including retrieved
measurements for completed tasks. Query: ?limit=N (default 50, max 100).
"""
from http.server import BaseHTTPRequestHandler
import os
import sys
from urllib.parse import urlparse, parse_qs

sys.path.insert(0, os.path.dirname(__file__))
from _lib import _send, check_token, list_task_records


class handler(BaseHTTPRequestHandler):
    def do_GET(self):
        if not check_token(self):
            return
        qs = parse_qs(urlparse(self.path).query)
        try:
            limit = int((qs.get("limit") or ["50"])[0])
        except (TypeError, ValueError):
            limit = 50
        limit = max(1, min(limit, 100))
        try:
            records = list_task_records(limit)
        except Exception as e:
            _send(self, 502, {"detail": f"Unable to list task records: {type(e).__name__}: {str(e)[:200]}"})
            return
        _send(self, 200, {"tasks": records, "count": len(records)})

    def log_message(self, *args):
        pass
