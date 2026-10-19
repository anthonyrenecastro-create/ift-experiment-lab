import io
import json
import os
import unittest
from datetime import datetime, timezone
from unittest.mock import patch

from fastapi.testclient import TestClient

from backend import app as api


class FakeSession:
    def __init__(self, braket_response=None, measurements=None):
        self.braket_response = braket_response or {}
        self.measurements = measurements or {"measurements": [[0], [1]]}

    def get_credentials(self):
        return object()

    def client(self, name):
        if name == "sts":
            return FakeSts()
        if name == "braket":
            return FakeBraket(self.braket_response)
        if name == "s3":
            return FakeS3(self.measurements)
        raise AssertionError(f"Unexpected AWS client: {name}")


class FakeSts:
    def get_caller_identity(self):
        return {"Account": "000000000000"}


class FakeBraket:
    def __init__(self, response):
        self.response = response

    def get_device(self, **_kwargs):
        return {"deviceStatus": "ONLINE", "deviceName": "Mock simulator", "deviceType": "SIMULATOR"}

    def create_quantum_task(self, **_kwargs):
        return {"quantumTaskArn": "arn:aws:braket:us-east-1:000000000000:quantum-task/mock"}

    def get_quantum_task(self, **_kwargs):
        return self.response

    def cancel_quantum_task(self, **_kwargs):
        return {}


class FakeS3:
    def __init__(self, result):
        self.result = result

    def get_object(self, **_kwargs):
        return {"Body": io.BytesIO(json.dumps(self.result).encode())}


class BraketApiTests(unittest.TestCase):
    def setUp(self):
        self.client = TestClient(api.app)
        self.env = patch.dict(os.environ, {
            "IFT_API_TOKEN": "test-token",
            "AWS_REGION": "us-east-1",
            "BRAKET_DEVICE_ARN": "arn:aws:braket:us-east-1::device/quantum-simulator/amazon/sv1",
            "BRAKET_S3_BUCKET": "mock-output",
        })
        self.env.start()
        self.addCleanup(self.env.stop)

    def headers(self):
        return {"X-IFT-API-Token": "test-token"}

    def test_requires_api_token_before_exposing_readiness(self):
        response = self.client.get("/api/braket/status")
        self.assertEqual(response.status_code, 401)

    def test_readiness_requires_live_device_lookup(self):
        session = FakeSession()
        with patch.object(api, "aws_session", return_value=session):
            response = self.client.get("/api/braket/status", headers=self.headers())
        self.assertEqual(response.json()["state"], "READY")
        self.assertEqual(response.json()["deviceType"], "SIMULATOR")

    def test_submission_returns_backend_task_record(self):
        with patch.object(api, "aws_session", return_value=FakeSession()):
            response = self.client.post("/api/braket/tasks", headers=self.headers(), json={"shots": 100})
        self.assertEqual(response.status_code, 202)
        self.assertEqual(response.json()["executionStatus"], "CREATED")
        self.assertTrue(response.json()["taskArn"].startswith("arn:"))

    def test_completed_task_requires_retrieved_measurements(self):
        task = {
            "status": "COMPLETED",
            "createdAt": datetime.now(timezone.utc),
            "endedAt": datetime.now(timezone.utc),
            "shots": 2,
            "deviceArn": os.environ["BRAKET_DEVICE_ARN"],
            "outputS3Bucket": "mock-output",
            "outputS3Directory": "ift-experiment-lab/mock-task",
        }
        with patch.object(api, "aws_session", return_value=FakeSession(task)):
            response = self.client.get(
                "/api/braket/tasks/arn:aws:braket:us-east-1:000000000000:quantum-task/mock",
                headers=self.headers(),
            )
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json()["measurementResults"]["measurements"], [[0], [1]])
        self.assertEqual(response.json()["executionStatus"], "COMPLETED")

    def test_local_simulator_returns_measurements_without_aws_task(self):
        response = self.client.post(
            "/api/braket/simulate/local",
            headers=self.headers(),
            json={"shots": 64},
        )
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json()["state"], "SIMULATION_ONLY")
        self.assertFalse(response.json()["awsTaskExecuted"])
        self.assertEqual(sum(response.json()["measurementCounts"].values()), 64)

    def test_scientific_endpoint_marks_numerical_output_and_unverified_physics(self):
        response = self.client.post(
            "/api/scientific/ten-pde",
            headers=self.headers(),
            json={"grid_points": 16, "dx": 0.4, "final_time": 0.001},
        )
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json()["provenance"], "NUMERICAL_SIMULATION")
        self.assertFalse(response.json()["physicalInterpretationValidated"])
        self.assertEqual(len(response.json()["fields"]), 10)


if __name__ == "__main__":
    unittest.main()