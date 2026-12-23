import type { Circuit } from "@/lib/circuit-schema";
import { generateOpenQasm } from "@/lib/openqasm-generator";

/** IBM Quantum Platform's Composer (new circuit). Opened in a new tab. */
export const IBM_COMPOSER_URL = "https://quantum.cloud.ibm.com/composer/files/new";

export type IbmComposerPayload =
  | { ok: true; url: string; qasm: string; warnings: string[] }
  | { ok: false; error: string };

/**
 * Prepare a hand-off to IBM Composer. Composer has no URL parameter for
 * circuits, so the app copies OpenQASM 2.0 to the clipboard for the user to
 * paste via Composer's "Import code" / OpenQASM option. No IBM credentials or
 * network calls are involved.
 */
export function buildIbmComposerPayload(circuit: Circuit): IbmComposerPayload {
  const result = generateOpenQasm(circuit);
  if (!result.success) return { ok: false, error: result.error };
  return {
    ok: true,
    url: IBM_COMPOSER_URL,
    qasm: result.code,
    warnings: result.warnings ?? [],
  };
}
