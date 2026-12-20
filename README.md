# Quantum Circuit Visualizer

A full-stack quantum circuit editor and converter that bidirectionally transforms between visual circuit diagrams and Qiskit Python code. Built on a unified JSON intermediate representation (IR) that serves as the single source of truth for all circuit state.

## Features

- **Visual Circuit Editor** — Drag-and-drop gate placement with column-snapping grid, inspired by IBM Quantum Composer workflow
- **Qiskit Import** — Parse Qiskit Python code (text-only, no execution) into visual circuits
- **Qiskit Export** — Generate Qiskit Python code from visual circuits in real time
- **JSON Sync Layer** — Unified circuit schema connects editor, import, and export
- **Project Management** — Save, rename, duplicate, and delete circuits via localStorage
- **Measurement Histograms** — Shot-based local simulator with configurable backends
- **Statevector Table** — Real, imaginary, phase, and probability amplitudes
- **Multi-Language Export** — Qiskit, OpenQASM 2.0, Cirq, quantum-learn (PennyLane ansatz), Runtime JSON
- **Quantum Academy** — Guided lessons, quizzes, challenges, and a Quantum Machine Learning module

## quantum-learn integration

The quantum-learn export produces a PennyLane ansatz with the signature
`ansatz(features, params, n_qubits)`, plus an ordered `PARAM_NAMES` list for
symbolic circuit parameters. Install the optional PennyLane backend:

```bash
pip install "quantum-learn[pennylane]"
```

```python
from math import pi
import numpy as np
import pandas as pd
from qlearn import VariationalQuantumClassifier

X_train = pd.DataFrame(...)
y_train = pd.Series(...)
params = np.random.uniform(0, 2 * pi, N_PARAMS)
clf = VariationalQuantumClassifier(fit_kwargs={"n_qubits": N_QUBITS, "ansatz": ansatz})
clf.fit(X_train, y_train, params=params)
```

See the [quantum-learn documentation](https://quantum-learn.readthedocs.io/en/latest/)
for the classifier and regressor APIs. The Quantum Academy includes a
**Quantum Machine Learning** module that walks through exporting and training
parameterised circuits.

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Framework | Next.js 15 (App Router) |
| Language | TypeScript |
| UI | React, Tailwind CSS, shadcn/ui-style components |
| State | Zustand with localStorage persistence |
| Code Editor | Monaco Editor |
| Validation | Zod |
| Testing | Vitest |
| Translator | TypeScript port of `translator.py` (OpenQASM 2.0 parser) |

## Supported Gates (v1)

**Single-qubit:** H, X, Y, Z, I, √X, S, T, P, RX, RY, RZ, U  
**Two-qubit:** CX, CZ, SWAP, RXX, RZZ  
**Three-qubit:** CCX, RCCX, RC3X  
**Special:** Measure, Reset, Barrier

## Local Setup

### Prerequisites

- Node.js 18+
- npm 9+

### Install and Run

```bash
git clone https://github.com/kuqci/quantum-circuit-visualizer.git
cd quantum-circuit-visualizer
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

### Available Scripts

| Command | Description |
|---------|-------------|
| `npm run dev` | Start development server |
| `npm run build` | Production build (SSR, for Vercel) |
| `npm run build:pages` | Static export for GitHub Pages |
| `npm start` | Start production server |
| `npm run test` | Run Vitest unit tests |
| `npm run lint` | Run ESLint |

## Project Structure

```
/app
  /page.tsx              Home dashboard
  /editor/page.tsx       Main circuit editor (three-panel layout)
  /import/page.tsx       Qiskit code import
  /export/page.tsx       Circuit export
  /projects/page.tsx     Project management
  /roadmap/page.tsx      Development roadmap
  /api/                    Optional API routes (Vercel/SSR builds only)

/components
  /layout                App header and navigation
  /circuit               Circuit canvas and editor layout
  /code                  Monaco editor and code panel
  /gates                 Gate library and definitions
  /ui                    shadcn/ui-style components

/lib
  /circuit-schema.ts     TypeScript types + Zod validation
  /translator-core.ts    Ported QASM tokenizer, ExprParser, formatParam
  /qiskit-parser.ts      Qiskit Python → JSON adapter
  /qiskit-generator.ts   JSON → Qiskit Python adapter
  /sample-circuits.ts    Built-in example circuits

/store
  /circuit-store.ts      Zustand global state + localStorage

/tests
  /parser.test.ts        Parser and schema tests
  /generator.test.ts     Generator and round-trip tests

translator.py            Original Python QASM 2.0 ↔ Qiskit translator
```

## Architecture

```
Qiskit / OpenQASM / JSON text
       ↕  (safe text parsers & generators — no Python execution)
  JSON Circuit IR  ← single source of truth (`lib/circuit-schema.ts`)
       ↕
  Visual Canvas / Learn / Projects  ← Zustand + localStorage
```

Audit notes and known limitations: [`docs/translator-audit.md`](docs/translator-audit.md)  
Live IR debugger: `/docs/debug` (after deploy)

### Supported Qiskit syntax (v1)

```python
from qiskit import QuantumCircuit

qc = QuantumCircuit(2, 2)   # or QuantumCircuit(2); also `circuit = ...`
qc.h(0)
qc.x(0); qc.y(0); qc.z(0)
qc.s(0); qc.sdg(0); qc.t(0); qc.tdg(0)
qc.rx(1.57, 0); qc.ry(theta, 0); qc.rz(pi/2, 0)
qc.cx(0, 1); qc.cz(0, 1); qc.swap(0, 1)
qc.measure(0, 0); qc.measure([0, 1], [0, 1])
qc.barrier(); qc.barrier(0); qc.barrier([0, 1])
```

**Unsupported (warnings, not crashes):** unknown methods, QuantumRegister constructors, `measure_all`, control-flow, arbitrary Python.

### Deployment URLs

- GitHub Pages: `https://kuqci.github.io/Quantum-Circuit-Visualizer/`
- QCI host: `https://qcinit.tech/Quantum-Circuit-Visualizer/`

The original Python translator (`translator.py`) provides OpenQASM 2.0 parsing with a `GATE_LIBRARY`, `ExprParser` for mathematical expressions (e.g. `pi/2`, `3*theta`), and `formatParam` using fraction approximation. This logic is ported to TypeScript in `lib/translator-core.ts`. Import and export run entirely in the browser — no server required.

## GitHub Pages Deployment (Recommended)

The app is configured for **fully client-side** operation on GitHub Pages. All parsing and code generation runs in the browser.

### One-time setup

1. Push the repository to GitHub
2. Go to **Settings → Pages** in your repo
3. Under **Build and deployment**, set **Source** to **GitHub Actions**
4. Push to `main` — the workflow in `.github/workflows/deploy-pages.yml` builds and deploys automatically

### Live URL

After deployment, the site is available at:

**https://kuqci.github.io/Quantum-Circuit-Visualizer/**

### Install & offline

The GitHub Pages build is installable as a web app and works offline after the
first visit. The Monaco code editor needs one online load before it is available
offline.

### Local static preview

```bash
npm run build:pages
npx serve out
```

Then open the URL shown (note: use the `/Quantum-Circuit-Visualizer/` path prefix when testing locally).

## GitHub Workflow

1. Fork or clone the repository
2. Create a feature branch: `git checkout -b feature/my-feature`
3. Make changes and run tests: `npm run test && npm run lint`
4. Commit: `git commit -m "Description of changes"`
5. Push: `git push origin feature/my-feature`
6. Open a Pull Request on GitHub

## Vercel Deployment (Optional)

Vercel is supported as an alternative. Use the standard `npm run build` (without `GITHUB_PAGES`) for SSR mode with API routes.

1. Push your repository to GitHub
2. Go to [vercel.com](https://vercel.com) and sign in
3. Click **Import Project** and select your GitHub repository
4. Vercel auto-detects Next.js — accept the default settings
5. Click **Deploy**

No environment variables are required for v1.

## Feature Roadmap

| Phase | Status | Description |
|-------|--------|-------------|
| Phase 1 | ✅ Complete | Qiskit code → visual circuit (import) |
| Phase 2 | ✅ Complete | Visual circuit → Qiskit code (editor + export) |
| Phase 3 | ✅ Complete | Local simulator, measurement histograms, backend selection |

## Testing

```bash
npm run test
```

Tests cover:
- Bell State Qiskit code parsing → JSON
- JSON circuit → Qiskit code generation
- Round-trip consistency (import → export → reimport)
- Unsupported syntax error handling
- Zod schema validation
- Translator core (expression parsing, pi fraction formatting)

## Security Notes

- User-submitted Qiskit code is **never executed** — it is parsed as plain text only
- Local shot-based simulation runs entirely in the browser (no server execution)
- No authentication or payment processing
- IBM cloud/hardware execution requires exporting code and your own IBM Quantum API token

## License

MIT
