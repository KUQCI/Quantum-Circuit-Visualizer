import { describe, it, expect } from "vitest";
import { buildIbmComposerPayload, IBM_COMPOSER_URL } from "@/lib/ibm-composer";
import { bellStateCircuit } from "@/lib/sample-circuits";
import { parseOpenQasm } from "@/lib/openqasm-parser";

describe("IBM Composer hand-off", () => {
  it("targets IBM Quantum Platform over https", () => {
    expect(IBM_COMPOSER_URL).toMatch(/^https:\/\/quantum\.cloud\.ibm\.com\/composer/);
  });

  it("prepares OpenQASM 2.0 that round-trips back to the same circuit", () => {
    const payload = buildIbmComposerPayload(bellStateCircuit);
    expect(payload.ok).toBe(true);
    if (!payload.ok) return;
    expect(payload.qasm.startsWith("OPENQASM 2.0;")).toBe(true);
    const parsed = parseOpenQasm(payload.qasm, "rt");
    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.circuit.operations.map((o) => o.type)).toEqual(
        bellStateCircuit.operations.map((o) => o.type)
      );
    }
  });
});
