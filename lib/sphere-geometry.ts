export interface Vec3 {
  x: number;
  y: number;
  z: number;
}

/**
 * Map quantum-state coordinates (z = |0⟩/|1⟩ polar axis, as used by the Bloch
 * vector and Q-sphere points) to three.js scene coordinates (Y up), so that
 * |0⟩ sits at the top of the sphere. This is a proper rotation, so
 * handedness is preserved: X → X, Z → Y, Y → -Z.
 */
export function stateToScene(v: Vec3): [number, number, number] {
  return [v.x, v.z, -v.y];
}

export const BLOCH_ARROW_MIN_LENGTH = 0.02;

/**
 * Geometry for a Bloch arrow: a shaft from the origin and a cone head whose
 * base sits at the end of the shaft. Returns null for a (near-)zero vector,
 * e.g. a maximally mixed qubit that is entangled with another.
 */
export function blochArrow(
  vector: Vec3,
  scale = 0.95,
  headLength = 0.26
): {
  tip: [number, number, number];
  shaftEnd: [number, number, number];
  headCenter: [number, number, number];
  direction: [number, number, number];
  headLength: number;
} | null {
  const [sx, sy, sz] = stateToScene(vector);
  const length = Math.hypot(sx, sy, sz);
  if (length < BLOCH_ARROW_MIN_LENGTH) return null;
  const direction: [number, number, number] = [
    sx / length,
    sy / length,
    sz / length,
  ];
  const total = length * scale;
  const head = Math.min(headLength, total * 0.6);
  const at = (d: number): [number, number, number] => [
    direction[0] * d,
    direction[1] * d,
    direction[2] * d,
  ];
  return {
    tip: at(total),
    shaftEnd: at(total - head),
    headCenter: at(total - head / 2),
    direction,
    headLength: head,
  };
}
