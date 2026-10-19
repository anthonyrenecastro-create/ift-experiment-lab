"""GET /api/debug/aws — diagnostic probe (temporary)."""
from http.server import BaseHTTPRequestHandler
import os
import sys

sys.path.insert(0, os.path.dirname(__file__))


class handler(BaseHTTPRequestHandler):
    def do_GET(self):
        import json
        info = {
            "has_key_id": bool(os.getenv("AWS_ACCESS_KEY_ID")),
            "has_secret": bool(os.getenv("AWS_SECRET_ACCESS_KEY")),
            "region": os.getenv("AWS_REGION"),
            "device_arn_set": bool(os.getenv("BRAKET_DEVICE_ARN")),
            "bucket_set": bool(os.getenv("BRAKET_S3_BUCKET")),
        }
        try:
            import boto3
            info["boto3"] = boto3.__version__
            s = boto3.Session(region_name=os.getenv("AWS_REGION"))
            creds = s.get_credentials()
            info["creds_found"] = creds is not None
            if creds:
                try:
                    ident = s.client("sts").get_caller_identity()
                    info["sts"] = ident.get("Arn")
                except Exception as e:
                    info["sts_error"] = f"{type(e).__name__}: {str(e)[:200]}"
                try:
                    dev = s.client("braket").get_device(deviceArn=os.getenv("BRAKET_DEVICE_ARN"))
                    info["device_status"] = dev.get("deviceStatus")
                    info["device_name"] = dev.get("deviceName")
                except Exception as e:
                    info["device_error"] = f"{type(e).__name__}: {str(e)[:300]}"
        except Exception as e:
            info["boto3_error"] = f"{type(e).__name__}: {str(e)[:200]}"
        body = json.dumps(info).encode()
        self.send_response(200)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def log_message(self, *args):
        pass
