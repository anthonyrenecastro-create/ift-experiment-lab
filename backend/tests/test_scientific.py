import unittest

import numpy as np

from backend.scientific import evaluate_operator, laplacian, run_ten_field_simulation


class ScientificModelTests(unittest.TestCase):
    def test_periodic_laplacian_matches_smooth_mode(self):
        count = 128
        dx = 2 * np.pi / count
        x = np.arange(count) * dx
        actual = laplacian(np.sin(x).astype(complex), dx)
        np.testing.assert_allclose(actual.real, -np.sin(x), atol=0.001)

    def test_sine_gordon_requires_second_order_velocity_state(self):
        values = np.zeros(32, dtype=complex)
        with self.assertRaisesRegex(ValueError, "velocity"):
            evaluate_operator(2, values, 0.2)
        actual = evaluate_operator(2, values, 0.2, np.ones(32, dtype=complex))
        np.testing.assert_allclose(actual, -0.15)

    def test_short_run_is_finite_and_marks_physical_interpretation_unverified(self):
        result = run_ten_field_simulation(grid_points=16, dx=0.4, final_time=0.001)
        self.assertEqual(result["provenance"], "NUMERICAL_SIMULATION")
        self.assertFalse(result["physicalInterpretationValidated"])
        self.assertEqual(len(result["fields"]), 10)
        self.assertTrue(all(np.isfinite(norm) for norm in result["fieldL2Norms"]))


if __name__ == "__main__":
    unittest.main()