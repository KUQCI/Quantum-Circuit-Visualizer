import { describe, it, expect } from "vitest";
import { simulateCircuit, type QuantumStateResult } from "@/lib/quantum-state";
import { createEmptyCircuit, type Circuit, type Operation } from "@/lib/circuit-schema";
import { generateQiskitCode } from "@/lib/qiskit-generator";
import { parseQiskitCode } from "@/lib/qiskit-parser";
import { generateOpenQasm } from "@/lib/openqasm-generator";
import { parseOpenQasm } from "@/lib/openqasm-parser";

const PI = Math.PI;

type Spec = {
  type: string;
  targets: number[];
  controls?: number[];
  params?: number[];
};

/** Build a circuit from a compact spec; each op gets its own column. */
function build(numQubits: number, specs: Spec[]): Circuit {
  const circuit = createEmptyCircuit("logic", numQubits, 0);
  circuit.operations = specs.map(
    (s, i): Operation => ({
      id: `op${i}`,
      type: s.type,
      label: s.type.toUpperCase(),
      targets: s.targets.map((t) => `q${t}`),
      controls: (s.controls ?? []).map((c) => `q${c}`),
      classicalTargets: [],
      column: i,
      ...(s.params
        ? { parameters: s.params.map((value) => ({ value })) }
        : {}),
    })
  );
  return circuit;
}

function run(numQubits: number, specs: Spec[]): QuantumStateResult {
  const result = simulateCircuit(build(numQubits, specs));
  expect(result.error).toBeNull();
  return result;
}

function bloch(specs: Spec[]) {
  const v = run(1, specs).blochVector!;
  return [v.x, v.y, v.z].map((n) => Math.round(n * 1e6) / 1e6 + 0);
}

/** Probability of a basis label such as "|01⟩" (q0 is the rightmost bit). */
function prob(result: QuantumStateResult, label: string) {
  return result.probabilities.find((p) => p.label === label)?.probability ?? 0;
}

describe("single-qubit gates move the Bloch vector correctly", () => {
  const cases: [string, Spec[], number[]][] = [
    ["|0⟩ is +z", [], [0, 0, 1]],
    ["X flips to -z", [{ type: "x", targets: [0] }], [0, 0, -1]],
    ["Y flips to -z", [{ type: "y", targets: [0] }], [0, 0, -1]],
    ["Z leaves |0⟩", [{ type: "z", targets: [0] }], [0, 0, 1]],
    ["H gives +x", [{ type: "h", targets: [0] }], [1, 0, 0]],
    ["H,Z gives -x", [{ type: "h", targets: [0] }, { type: "z", targets: [0] }], [-1, 0, 0]],
    ["H,S gives +y", [{ type: "h", targets: [0] }, { type: "s", targets: [0] }], [0, 1, 0]],
    ["H,Sdg gives -y", [{ type: "h", targets: [0] }, { type: "sdg", targets: [0] }], [0, -1, 0]],
    [
      "H,T gives 45° between +x and +y",
      [{ type: "h", targets: [0] }, { type: "t", targets: [0] }],
      [Math.SQRT1_2, Math.SQRT1_2, 0],
    ],
    [
      "H,Tdg gives 45° between +x and -y",
      [{ type: "h", targets: [0] }, { type: "tdg", targets: [0] }],
      [Math.SQRT1_2, -Math.SQRT1_2, 0],
    ],
    ["RX(π) flips to -z", [{ type: "rx", targets: [0], params: [PI] }], [0, 0, -1]],
    ["RX(π/2) gives -y", [{ type: "rx", targets: [0], params: [PI / 2] }], [0, -1, 0]],
    ["RY(π/2) gives +x", [{ type: "ry", targets: [0], params: [PI / 2] }], [1, 0, 0]],
    [
      "RZ(π/2) turns +x into +y",
      [{ type: "h", targets: [0] }, { type: "rz", targets: [0], params: [PI / 2] }],
      [0, 1, 0],
    ],
    [
      "P(π) on |+⟩ gives -x",
      [{ type: "h", targets: [0] }, { type: "p", targets: [0], params: [PI] }],
      [-1, 0, 0],
    ],
    ["SX then SX is X", [{ type: "sx", targets: [0] }, { type: "sx", targets: [0] }], [0, 0, -1]],
  ];

  it.each(cases)("%s", (_name, specs, expected) => {
    const v = bloch(specs);
    expected.forEach((e, i) => expect(v[i]).toBeCloseTo(e, 5));
  });

  it("U(π/2, 0, π) acts as Hadamard", () => {
    const v = bloch([{ type: "u", targets: [0], params: [PI / 2, 0, PI] }]);
    expect(v[0]).toBeCloseTo(1, 5);
    expect(v[1]).toBeCloseTo(0, 5);
    expect(v[2]).toBeCloseTo(0, 5);
  });

  it("keeps the Bloch vector on the unit sphere for a pure single-qubit state", () => {
    const v = bloch([
      { type: "ry", targets: [0], params: [0.7] },
      { type: "rz", targets: [0], params: [1.9] },
      { type: "rx", targets: [0], params: [2.4] },
    ]);
    expect(Math.hypot(v[0], v[1], v[2])).toBeCloseTo(1, 5);
  });
});

describe("gate identities", () => {
  const identities: [string, Spec[]][] = [
    ["H·H = I", [{ type: "h", targets: [0] }, { type: "h", targets: [0] }]],
    ["X·X = I", [{ type: "x", targets: [0] }, { type: "x", targets: [0] }]],
    ["Y·Y = I", [{ type: "y", targets: [0] }, { type: "y", targets: [0] }]],
    ["Z·Z = I", [{ type: "z", targets: [0] }, { type: "z", targets: [0] }]],
    ["S·Sdg = I", [{ type: "s", targets: [0] }, { type: "sdg", targets: [0] }]],
    ["T·Tdg = I", [{ type: "t", targets: [0] }, { type: "tdg", targets: [0] }]],
    ["H·X·H = Z", [{ type: "h", targets: [0] }, { type: "x", targets: [0] }, { type: "h", targets: [0] }]],
  ];

  it.each(identities)("%s leaves |0⟩ on +z (up to the identity)", (name, specs) => {
    const v = bloch(specs);
    // H·X·H = Z, which also leaves |0⟩ unchanged
    expect(v[2]).toBeCloseTo(1, 5);
    expect(name).toBeTruthy();
  });

  it("S·S = Z and T·T = S, checked from |+⟩", () => {
    const h = { type: "h", targets: [0] };
    const ss = bloch([h, { type: "s", targets: [0] }, { type: "s", targets: [0] }]);
    const z = bloch([h, { type: "z", targets: [0] }]);
    ss.forEach((n, i) => expect(n).toBeCloseTo(z[i], 5));

    const tt = bloch([h, { type: "t", targets: [0] }, { type: "t", targets: [0] }]);
    const s = bloch([h, { type: "s", targets: [0] }]);
    tt.forEach((n, i) => expect(n).toBeCloseTo(s[i], 5));
  });
});

describe("multi-qubit gates", () => {
  // q0 is the rightmost bit of the label.
  const label = (q1: number, q0: number) => `|${q1}${q0}⟩`;
  const prep = (q1: number, q0: number): Spec[] => [
    ...(q0 ? [{ type: "x", targets: [0] }] : []),
    ...(q1 ? [{ type: "x", targets: [1] }] : []),
  ];

  it.each([
    [0, 0, 0, 0],
    [0, 1, 1, 1],
    [1, 0, 1, 0],
    [1, 1, 0, 1],
  ])("CX(control q0 → target q1) maps q1=%i q0=%i to q1=%i q0=%i", (q1, q0, o1, o0) => {
    const r = run(2, [...prep(q1, q0), { type: "cx", targets: [1], controls: [0] }]);
    expect(prob(r, label(o1, o0))).toBeCloseTo(1, 6);
  });

  it.each([
    [0, 0, 0, 0],
    [0, 1, 0, 1],
    [1, 0, 1, 1],
    [1, 1, 1, 0],
  ])("CX(control q1 → target q0) maps q1=%i q0=%i to q1=%i q0=%i", (q1, q0, o1, o0) => {
    const r = run(2, [...prep(q1, q0), { type: "cx", targets: [0], controls: [1] }]);
    expect(prob(r, label(o1, o0))).toBeCloseTo(1, 6);
  });

  it("CZ flips the sign of |11⟩ only", () => {
    const r = run(2, [
      { type: "h", targets: [0] },
      { type: "h", targets: [1] },
      { type: "cz", targets: [1], controls: [0] },
    ]);
    expect(r.amplitudes.map((a) => Math.round(a.re * 1000) / 1000)).toEqual([0.5, 0.5, 0.5, -0.5]);
  });

  it.each([
    [0, 1, 1, 0],
    [1, 0, 0, 1],
    [1, 1, 1, 1],
  ])("SWAP exchanges q1=%i q0=%i into q1=%i q0=%i", (q1, q0, o1, o0) => {
    const r = run(2, [...prep(q1, q0), { type: "swap", targets: [0, 1] }]);
    expect(prob(r, label(o1, o0))).toBeCloseTo(1, 6);
  });

  it("Toffoli flips the target only when both controls are 1 (all 8 inputs)", () => {
    for (let input = 0; input < 8; input++) {
      const bits = [input & 1, (input >> 1) & 1, (input >> 2) & 1]; // q0,q1,q2
      const specs: Spec[] = [
        ...bits.flatMap((b, q) => (b ? [{ type: "x", targets: [q] }] : [])),
        { type: "ccx", targets: [2], controls: [0, 1] },
      ];
      const expected = [bits[0], bits[1], bits[2] ^ (bits[0] & bits[1])];
      const r = run(3, specs);
      expect(prob(r, `|${expected[2]}${expected[1]}${expected[0]}⟩`)).toBeCloseTo(1, 6);
    }
  });

  it("RXX(π) takes |00⟩ to |11⟩", () => {
    const r = run(2, [{ type: "rxx", targets: [0, 1], params: [PI] }]);
    expect(prob(r, "|11⟩")).toBeCloseTo(1, 6);
  });

  it("RZZ only adds phases: probabilities of a superposition stay equal", () => {
    const r = run(2, [
      { type: "h", targets: [0] },
      { type: "h", targets: [1] },
      { type: "rzz", targets: [0, 1], params: [1.3] },
    ]);
    r.probabilities.forEach((p) => expect(p.probability).toBeCloseTo(0.25, 6));
  });

  it("builds a 4-qubit GHZ state: only |0000⟩ and |1111⟩ at 50%", () => {
    const r = run(4, [
      { type: "h", targets: [0] },
      { type: "cx", targets: [1], controls: [0] },
      { type: "cx", targets: [2], controls: [1] },
      { type: "cx", targets: [3], controls: [2] },
    ]);
    expect(prob(r, "|0000⟩")).toBeCloseTo(0.5, 6);
    expect(prob(r, "|1111⟩")).toBeCloseTo(0.5, 6);
  });

  it("leaves a Bell-pair qubit with no single-qubit Bloch arrow (not a pure local state)", () => {
    // blochVector is only produced for 1-qubit circuits.
    const r = run(2, [
      { type: "h", targets: [0] },
      { type: "cx", targets: [1], controls: [0] },
    ]);
    expect(r.blochVector).toBeNull();
  });
});

describe("simulator invariants", () => {
  it("keeps the state normalised through a long mixed circuit", () => {
    const r = run(3, [
      { type: "h", targets: [0] },
      { type: "ry", targets: [1], params: [0.8] },
      { type: "cx", targets: [2], controls: [0] },
      { type: "rz", targets: [2], params: [2.1] },
      { type: "ccx", targets: [1], controls: [0, 2] },
      { type: "swap", targets: [0, 2] },
      { type: "t", targets: [1] },
      { type: "rx", targets: [0], params: [1.1] },
    ]);
    const total = r.probabilities.reduce((s, p) => s + p.probability, 0);
    expect(total).toBeCloseTo(1, 9);
  });
});

describe("code round trips keep circuit behaviour", () => {
  const circuits: [string, number, Spec[]][] = [
    ["Bell", 2, [{ type: "h", targets: [0] }, { type: "cx", targets: [1], controls: [0] }]],
    [
      "reversed CX",
      2,
      [{ type: "h", targets: [1] }, { type: "cx", targets: [0], controls: [1] }],
    ],
    [
      "rotations and phases",
      2,
      [
        { type: "ry", targets: [0], params: [0.7] },
        { type: "rz", targets: [1], params: [1.3] },
        { type: "s", targets: [0] },
        { type: "t", targets: [1] },
        { type: "cz", targets: [1], controls: [0] },
        { type: "rx", targets: [1], params: [0.9] },
      ],
    ],
    [
      "swap and Toffoli",
      3,
      [
        { type: "x", targets: [0] },
        { type: "h", targets: [1] },
        { type: "swap", targets: [0, 2] },
        { type: "ccx", targets: [1], controls: [0, 2] },
      ],
    ],
  ];

  const probs = (c: Circuit) => simulateCircuit(c).probabilities.map((p) => p.probability);

  it.each(circuits)("%s survives Qiskit export → import", (_n, nq, specs) => {
    const original = build(nq, specs);
    const gen = generateQiskitCode(original);
    expect(gen.success).toBe(true);
    if (!gen.success) return;
    const parsed = parseQiskitCode(gen.code, "rt");
    expect(parsed.success).toBe(true);
    if (!parsed.success) return;
    probs(parsed.circuit).forEach((p, i) => expect(p).toBeCloseTo(probs(original)[i], 6));
  });

  it.each(circuits)("%s survives OpenQASM export → import", (_n, nq, specs) => {
    const original = build(nq, specs);
    const gen = generateOpenQasm(original);
    expect(gen.success).toBe(true);
    if (!gen.success) return;
    const parsed = parseOpenQasm(gen.code, "rt");
    expect(parsed.success).toBe(true);
    if (!parsed.success) return;
    probs(parsed.circuit).forEach((p, i) => expect(p).toBeCloseTo(probs(original)[i], 6));
  });
});
