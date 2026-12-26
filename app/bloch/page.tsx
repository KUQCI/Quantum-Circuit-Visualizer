"use client";

import { useMemo, useState } from "react";
import { BlochSpheres } from "@/components/visualizations/bloch-spheres";
import { simulateCircuit } from "@/lib/quantum-state";
import type { Circuit, Operation } from "@/lib/circuit-schema";
import { Button } from "@/components/ui/button";
import { RotateCcw, Undo2 } from "lucide-react";

const GATES: { type: string; label: string; hint: string }[] = [
  { type: "h", label: "H", hint: "Hadamard: |0⟩ → |+⟩" },
  { type: "x", label: "X", hint: "Flip about the X axis" },
  { type: "y", label: "Y", hint: "Flip about the Y axis" },
  { type: "z", label: "Z", hint: "Flip about the Z axis" },
  { type: "s", label: "S", hint: "Quarter turn about Z" },
  { type: "sdg", label: "S†", hint: "Quarter turn back about Z" },
  { type: "t", label: "T", hint: "Eighth turn about Z" },
  { type: "tdg", label: "T†", hint: "Eighth turn back about Z" },
];

/** Gate sequences that prepare the six named states from |0⟩. */
const PRESETS: { label: string; gates: string[] }[] = [
  { label: "|0⟩", gates: [] },
  { label: "|1⟩", gates: ["x"] },
  { label: "|+⟩", gates: ["h"] },
  { label: "|−⟩", gates: ["x", "h"] },
  { label: "|+i⟩", gates: ["h", "s"] },
  { label: "|−i⟩", gates: ["h", "sdg"] },
];

function buildCircuit(gates: string[]): Circuit {
  const operations: Operation[] = gates.map((type, column) => ({
    id: `g${column}`,
    type,
    label: type.toUpperCase(),
    targets: ["q0"],
    controls: [],
    classicalTargets: [],
    column,
  }));
  return {
    name: "Bloch sphere",
    qubits: [{ id: "q0", label: "q[0]" }],
    classicalBits: [],
    operations,
  } as Circuit;
}

export default function BlochPage() {
  const [gates, setGates] = useState<string[]>([]);
  const result = useMemo(() => simulateCircuit(buildCircuit(gates)), [gates]);
  const v = result.blochVectors[0] ?? { x: 0, y: 0, z: 1 };

  return (
    <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-6 px-4 py-8 sm:px-6">
      <header>
        <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
          Bloch sphere
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-[var(--color-muted-foreground)]">
          One qubit is a point on a sphere. |0⟩ is the top, |1⟩ the bottom,
          |+⟩ and |−⟩ sit on the X axis, and |+i⟩ and |−i⟩ on the Y axis. Apply
          gates and watch the arrow move. Drag the sphere to rotate it.
        </p>
      </header>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="h-[420px] rounded-lg border border-[var(--color-border)] bg-[var(--color-card)]">
          <BlochSpheres
            vectors={result.blochVectors}
            numQubits={1}
            error={result.error}
            showHint={false}
            detailed
          />
        </div>

        <div className="flex flex-col gap-5">
          <section aria-labelledby="bloch-gates">
            <h2 id="bloch-gates" className="mb-2 text-sm font-semibold">
              Apply a gate
            </h2>
            <div className="grid grid-cols-4 gap-2">
              {GATES.map((g) => (
                <Button
                  key={g.type}
                  variant="outline"
                  className="h-10 font-mono"
                  title={g.hint}
                  onClick={() => setGates((cur) => [...cur, g.type])}
                >
                  {g.label}
                </Button>
              ))}
            </div>
            <div className="mt-2 flex gap-2">
              <Button
                variant="ghost"
                size="sm"
                disabled={gates.length === 0}
                onClick={() => setGates((cur) => cur.slice(0, -1))}
              >
                <Undo2 className="mr-1 h-3.5 w-3.5" aria-hidden /> Undo
              </Button>
              <Button
                variant="ghost"
                size="sm"
                disabled={gates.length === 0}
                onClick={() => setGates([])}
              >
                <RotateCcw className="mr-1 h-3.5 w-3.5" aria-hidden /> Reset
              </Button>
            </div>
            <p className="mt-2 font-mono text-xs text-[var(--color-muted-foreground)]">
              |0⟩{gates.length ? " → " : ""}
              {gates.map((g) => g.toUpperCase().replace("DG", "†")).join(" → ")}
            </p>
          </section>

          <section aria-labelledby="bloch-presets">
            <h2 id="bloch-presets" className="mb-2 text-sm font-semibold">
              Jump to a state
            </h2>
            <div className="grid grid-cols-3 gap-2">
              {PRESETS.map((p) => (
                <Button
                  key={p.label}
                  variant="outline"
                  className="h-9 font-mono"
                  onClick={() => setGates(p.gates)}
                >
                  {p.label}
                </Button>
              ))}
            </div>
          </section>

          <section aria-labelledby="bloch-readout">
            <h2 id="bloch-readout" className="mb-2 text-sm font-semibold">
              Coordinates
            </h2>
            <dl className="grid grid-cols-3 gap-2 font-mono text-xs">
              {(["x", "y", "z"] as const).map((axis) => (
                <div
                  key={axis}
                  className="rounded border border-[var(--color-border)] px-2 py-1.5"
                >
                  <dt className="text-[var(--color-muted-foreground)]">{axis}</dt>
                  <dd>{v[axis].toFixed(3)}</dd>
                </div>
              ))}
            </dl>
          </section>
        </div>
      </div>
    </main>
  );
}
