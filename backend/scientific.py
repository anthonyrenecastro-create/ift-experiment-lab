"""Reference numerical model for the proposed Draft-C ten-field system.

The fields are periodic one-dimensional grids. Field 2 stores its velocity as
an additional state variable; Field 3 is complex-valued. Coefficients are the
defaults stated in the source equations and are model parameters, not fitted
physical constants. DOP853 controls local ODE integration error, but does not
validate the physical interpretation or guarantee spatial convergence.
"""

from __future__ import annotations

from typing import Any

import numpy as np
from numpy.typing import NDArray
from scipy.integrate import solve_ivp

Array = NDArray[np.complex128]
COUPLING_MODES = {
    "none",
    "uniform_linear",
    "random_matched",
    "frequency_resonant",
    "ift_sinusoidal",
    "adaptive_tensor",
}


def laplacian(values: Array, dx: float) -> Array:
    return (np.roll(values, 1) - 2 * values + np.roll(values, -1)) / dx**2


def gradient(values: Array, dx: float) -> Array:
    return (np.roll(values, -1) - np.roll(values, 1)) / (2 * dx)


def biharmonic(values: Array, dx: float) -> Array:
    return laplacian(laplacian(values, dx), dx)


def evaluate_operator(field_index: int, phi: Array, dx: float, velocity: Array | None = None) -> Array:
    """Evaluate the uncoupled RHS; field_index is one-based."""
    if not 1 <= field_index <= 10:
        raise ValueError("field_index must be in [1, 10]")
    lap = laplacian(phi, dx)
    if field_index == 1:
        return 0.3 * phi - (phi + 2 * lap + biharmonic(phi, dx)) - phi**3
    if field_index == 2:
        if velocity is None:
            raise ValueError("Sine-Gordon requires a velocity state")
        return lap - np.sin(phi) - 0.15 * velocity
    if field_index == 3:
        c1, c3 = 1.0, 1.0
        return phi + (1 + 1j * c1) * lap - (1 - 1j * c3) * np.abs(phi) ** 2 * phi
    if field_index == 4:
        grad = gradient(phi, dx)
        return -0.5 * biharmonic(phi, dx) + gradient(grad**3, dx)
    if field_index == 5:
        return 0.8 * lap + 0.4 * phi * np.log(np.abs(phi) ** 2 + 1e-6)
    if field_index == 6:
        grad = gradient(phi, dx)
        flux = 0.5 * (1 + 0.2 * phi**2) * grad
        return gradient(flux, dx) - 0.25 * grad
    if field_index == 7:
        chemical_potential = phi**3 - phi - 0.2 * lap
        return laplacian(chemical_potential, dx)
    if field_index == 8:
        # Saturating sinh argument is an explicit overflow-control approximation.
        return lap - 0.5 * np.sinh(np.clip(0.8 * phi.real, -10, 10))
    if field_index == 9:
        return -phi * gradient(phi, dx) + 0.1 * lap - 0.05 * gradient(lap, dx)
    return -lap - biharmonic(phi, dx) - 0.5 * gradient(phi, dx) ** 2


def _tensor(mode: str, n: int, m: int, p: int, x: Array, time: float) -> Array:
    if mode == "none":
        return np.zeros_like(x)
    if mode == "uniform_linear":
        return np.full_like(x, 0.01)
    if mode == "random_matched":
        value = np.sin(n * 12.9898 + m * 78.233 + p * 37.719) * 43758.5453
        return np.full_like(x, (value - np.floor(value) - 0.5) * 0.02)
    if mode == "frequency_resonant":
        delta = (1 + 0.3 * (n + 1)) - (1 + 0.3 * (m + 1)) - (1 + 0.3 * (p + 1))
        return np.cos(delta * time) / (1 + 5 * abs(delta)) * np.ones_like(x)
    if mode == "ift_sinusoidal":
        kn, km, kp = 0.5 * (n + 1), 0.5 * (m + 1), 0.5 * (p + 1)
        return 0.04 * np.sin(kn * x) * np.cos(km * x) * np.sin(kp * x)
    phase = np.cos((n - m) * 0.6) * np.sin((m - p) * 0.6)
    return 0.015 * phase / (1 + 0.1 * x**2) * np.ones_like(x)


def coupling_contractions(fields: Array, dx: float, mode: str, time: float) -> Array:
    if mode not in COUPLING_MODES:
        raise ValueError(f"Unsupported coupling mode: {mode}")
    if mode == "none":
        return np.zeros_like(fields)
    points = fields.shape[1]
    x = (np.arange(points) - points / 2) * dx
    contractions = np.zeros_like(fields)
    for n in range(10):
        for m in range(10):
            for p in range(10):
                contractions[n] += _tensor(mode, n, m, p, x, time) * fields[m] * fields[p]
    return contractions


def initial_fields(grid_points: int, dx: float) -> tuple[Array, Array]:
    x = (np.arange(grid_points) - grid_points / 2) * dx
    fields = np.zeros((10, grid_points), dtype=np.complex128)
    fields[0] = 0.4 * np.cos(x) + 0.1 * np.sin(3 * x)
    fields[1] = 4 * np.arctan(np.exp(np.clip(0.8 * x, -30, 30)))
    fields[2] = np.exp(-0.2 * x**2) * np.exp(2j * x)
    fields[3] = 0.8 * np.exp(-0.5 * x**2)
    fields[4] = 0.5 * np.exp(-0.3 * x**2)
    fields[5] = 0.5 * (1 + np.tanh(x))
    fields[6] = 0.1 * np.sin(np.arange(grid_points) * 1.7) * np.cos(np.arange(grid_points) * 0.9)
    fields[7] = 0.6 * (np.exp(-0.5 * (x - 2) ** 2) - np.exp(-0.5 * (x + 2) ** 2))
    fields[8] = 1.2 / np.cosh(np.clip(0.8 * x, -30, 30)) ** 2
    fields[9] = 0.2 * np.sin(0.5 * x) + 0.05 * np.cos(2 * x)
    velocity = np.zeros(grid_points, dtype=np.complex128)
    return fields, velocity


def _rhs(time: float, state: Array, grid_points: int, dx: float, mode: str, epsilon: float) -> Array:
    fields = state[: 10 * grid_points].reshape(10, grid_points)
    velocity = state[10 * grid_points :]
    coupling = coupling_contractions(fields, dx, mode, time)
    derivatives = np.empty_like(fields)
    for index in range(10):
        if index == 1:
            derivatives[index] = velocity
            continue
        derivatives[index] = evaluate_operator(index + 1, fields[index], dx)
    derivatives[1] = velocity
    velocity_rate = evaluate_operator(2, fields[1], dx, velocity) + epsilon * coupling[1]
    for index in range(10):
        if index != 1:
            derivatives[index] += epsilon * coupling[index]
    return np.concatenate((derivatives.ravel(), velocity_rate))


def run_ten_field_simulation(
    grid_points: int = 32,
    dx: float = 0.2,
    final_time: float = 0.01,
    coupling_mode: str = "none",
    epsilon: float = 0.0,
) -> dict[str, Any]:
    if not 16 <= grid_points <= 256:
        raise ValueError("grid_points must be in [16, 256]")
    if not 0 < dx <= 2 or not 0 < final_time <= 0.25 or not 0 <= epsilon <= 1:
        raise ValueError("dx, final_time, or epsilon is outside the supported range")
    if coupling_mode not in COUPLING_MODES:
        raise ValueError(f"Unsupported coupling mode: {coupling_mode}")

    fields, velocity = initial_fields(grid_points, dx)
    initial = np.concatenate((fields.ravel(), velocity))
    solution = solve_ivp(
        _rhs,
        (0.0, final_time),
        initial,
        args=(grid_points, dx, coupling_mode, epsilon),
        method="DOP853",
        rtol=1e-7,
        atol=1e-9,
    )
    if not solution.success:
        raise FloatingPointError(f"Integration failed: {solution.message}")
    result = solution.y[:, -1]
    final_fields = result[: 10 * grid_points].reshape(10, grid_points)
    if not np.all(np.isfinite(final_fields)):
        raise FloatingPointError("Integration produced non-finite field values")

    field_results: list[dict[str, Any]] = []
    norms = []
    for field in final_fields:
        norms.append(float(np.sqrt(np.sum(np.abs(field) ** 2) * dx)))
        if np.any(field.imag != 0):
            field_results.append({"real": field.real.tolist(), "imag": field.imag.tolist()})
        else:
            field_results.append({"real": field.real.tolist(), "imag": None})
    return {
        "provenance": "NUMERICAL_SIMULATION",
        "physicalInterpretationValidated": False,
        "solver": "scipy.solve_ivp(DOP853)",
        "relativeTolerance": 1e-7,
        "absoluteTolerance": 1e-9,
        "spatialBoundary": "periodic",
        "gridPoints": grid_points,
        "dx": dx,
        "time": float(solution.t[-1]),
        "acceptedSteps": int(solution.t.size - 1),
        "couplingMode": coupling_mode,
        "epsilon": epsilon,
        "fieldL2Norms": norms,
        "sineGordonVelocityL2Norm": float(np.sqrt(np.sum(np.abs(result[10 * grid_points :]) ** 2) * dx)),
        "fields": field_results,
    }