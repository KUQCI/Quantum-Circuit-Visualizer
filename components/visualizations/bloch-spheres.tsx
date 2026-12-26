"use client";

import dynamic from "next/dynamic";
import type { BlochVector } from "@/lib/quantum-state";

const BlochSpheres3D = dynamic(
  () =>
    import("./bloch-spheres-3d").then((mod) => ({
      default: mod.BlochSpheres3D,
    })),
  {
    ssr: false,
    loading: () => (
      <div
        aria-busy="true"
        className="flex h-full items-center justify-center text-xs text-[var(--color-muted-foreground)]"
      >
        Loading 3D view…
      </div>
    ),
  }
);

/** One Bloch sphere per qubit, drawn from each qubit's reduced state. */
export function sphereLabel(numQubits: number): "Bloch sphere" | "Bloch spheres" {
  return numQubits === 1 ? "Bloch sphere" : "Bloch spheres";
}

interface BlochSpheresProps {
  vectors: BlochVector[];
  numQubits: number;
  error?: string | null;
  showHint?: boolean;
  /** Label the ±X and ±Y states (|+⟩, |−⟩, |+i⟩, |−i⟩) on every sphere. */
  detailed?: boolean;
}

export function BlochSpheres({
  vectors,
  numQubits,
  error,
  showHint = true,
  detailed,
}: BlochSpheresProps) {
  if (error) {
    return (
      <div className="flex h-full items-center justify-center px-4 text-center text-xs text-[var(--color-muted-foreground)]">
        {error}
      </div>
    );
  }

  if (numQubits === 0 || vectors.length === 0) {
    return (
      <div className="flex h-full items-center justify-center text-xs text-[var(--color-muted-foreground)]">
        Add qubits to see the Bloch spheres
      </div>
    );
  }

  return (
    <div className="flex h-full w-full min-h-0 flex-col">
      <div className="relative min-h-0 flex-1">
        <BlochSpheres3D vectors={vectors} detailed={detailed} />
      </div>
      {showHint && numQubits > 1 && (
        <p className="mt-1 shrink-0 px-2 text-center text-[11px] text-[var(--color-muted-foreground)]">
          Drag to rotate. A shorter vector means the qubit is entangled.
        </p>
      )}
    </div>
  );
}
