<div align="center">
<img width="1200" height="475" alt="GHBanner" src="https://ai.google.dev/static/site-assets/images/share-ais-513315318.png" />
</div>

# IFT Quantum Experiment Lab

The existing React research interface includes classical simulations, theoretical
explorers, and a Braket task console. The Braket console submits work only through
the Python backend. Its simulation-only mode does not contact AWS.

View your app in AI Studio: https://ai.studio/apps/18d9b422-d360-444a-a1d6-f9bff1a03ad9

## Run Locally

**Prerequisites:** Node.js 24+, Python 3.11+

1. Install frontend dependencies with Bun (`bun install`, using `bun.lock`).
2. Copy `.env.example` to `.env.local` and set a random `IFT_API_TOKEN`.
3. Install and start the API: `python -m venv .venv`, `. .venv/bin/activate`,
   `pip install -r backend/requirements.txt`, copy `backend/.env.example` to
   `backend/.env`, and use the same API token in both files. Start with
   `uvicorn backend.app:app --env-file backend/.env --port 8000`.
4. Configure the backend from `backend/.env.example`. The AWS SDK credential
   chain should use a least-privilege IAM identity with Braket and configured S3
   output permissions. Never add AWS credentials to frontend variables.
5. Start the interface with `npm run dev`. The Vite development proxy injects
   the token server-side; the browser does not receive it.

The local simulator uses Amazon Braket's `braket_sv` CPU statevector simulator
and is labeled `DEMO — NO AWS TASK EXECUTED`. AWS cloud simulators and physical
QPU tasks are separate backend-submitted tasks and require an online configured
device. The ten-PDE service is independently runnable via
`run_ten_field_simulation`; its numerical outputs are not physical validation.

For deployments, place the API behind an authenticated HTTPS reverse proxy,
allow only trusted frontend origins, and rate-limit task submissions. The Vite
proxy is for local development and injects the API token server-side; it is not a
production authentication layer.

## Verification

Run the existing scientific regression suite with:
`node --experimental-strip-types --test src/simulation/simulation.test.ts`.

The original source bundle and test count are recorded in Git tag
`ift-lab-pre-remediation`; known mathematical, numerical, and provenance issues
are tracked in [REMEDIATION_MATRIX.md](REMEDIATION_MATRIX.md).
