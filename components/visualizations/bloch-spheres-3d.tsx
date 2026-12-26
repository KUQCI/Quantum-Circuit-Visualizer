"use client";

import { useEffect, useMemo, useRef } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Html, Line, Sphere } from "@react-three/drei";
import { Quaternion, Vector3, type Group } from "three";
import type { BlochVector } from "@/lib/quantum-state";
import { useThemeStore } from "@/store/theme-store";
import { blochArrow } from "@/lib/sphere-geometry";

const FOV = 40;
const CELL_W = 2.6;
const CELL_H = 3.9;

interface Spin {
  yaw: number;
  pitch: number;
  dragging: boolean;
}

function useVizColors() {
  const theme = useThemeStore((s) => s.theme);
  return useMemo(
    () => ({
      wire: theme === "dark" ? "#484f58" : "#64748b",
      accent: theme === "dark" ? "#58a6ff" : "#1d4ed8",
      axis: theme === "dark" ? "#6b7280" : "#64748b",
    }),
    [theme]
  );
}

function Equator({ color }: { color: string }) {
  const pts = useMemo(() => {
    const out: [number, number, number][] = [];
    for (let i = 0; i <= 64; i++) {
      const a = (i / 64) * Math.PI * 2;
      out.push([Math.cos(a), 0, Math.sin(a)]);
    }
    return out;
  }, []);
  return <Line points={pts} color={color} lineWidth={1} />;
}

function PoleLabel({
  y = 0,
  position,
  text,
}: {
  y?: number;
  position?: [number, number, number];
  text: string;
}) {
  return (
    <Html
      position={position ?? [0, y, 0]}
      center
      style={{ pointerEvents: "none" }}
    >
      <span
        style={{
          fontSize: 11,
          whiteSpace: "nowrap",
          color: "var(--color-muted-foreground)",
        }}
      >
        {text}
      </span>
    </Html>
  );
}

function SphereCell({
  vector,
  label,
  position,
  spin,
  colors,
  detailed,
}: {
  vector: BlochVector;
  label: string;
  detailed: boolean;
  position: [number, number, number];
  spin: React.MutableRefObject<Spin>;
  colors: ReturnType<typeof useVizColors>;
}) {
  const group = useRef<Group>(null);
  useFrame(() => {
    if (!group.current) return;
    group.current.rotation.y = spin.current.yaw;
    group.current.rotation.x = spin.current.pitch;
  });

  const arrow = useMemo(
    () => blochArrow({ x: vector.x, y: vector.y, z: vector.z }),
    [vector.x, vector.y, vector.z]
  );
  const headRotation = useMemo(() => {
    if (!arrow) return new Quaternion();
    return new Quaternion().setFromUnitVectors(
      new Vector3(0, 1, 0),
      new Vector3(...arrow.direction)
    );
  }, [arrow]);

  return (
    <group position={position}>
      <group ref={group}>
        <Sphere args={[1, 16, 16]}>
          <meshBasicMaterial
            color={colors.wire}
            wireframe
            transparent
            opacity={0.25}
          />
        </Sphere>
        <Equator color={colors.wire} />
        <Line
          points={[
            [0, -1.15, 0],
            [0, 1.15, 0],
          ]}
          color={colors.axis}
          lineWidth={1}
        />
        <Line
          points={[
            [-1.15, 0, 0],
            [1.15, 0, 0],
          ]}
          color={colors.axis}
          lineWidth={1}
          transparent
          opacity={0.5}
        />
        <Line
          points={[
            [0, 0, -1.15],
            [0, 0, 1.15],
          ]}
          color={colors.axis}
          lineWidth={1}
          transparent
          opacity={0.5}
        />
        <PoleLabel y={1.3} text="|0⟩" />
        <PoleLabel y={-1.3} text="|1⟩" />
        {detailed && (
          <>
            {/* Bloch +x/-x are scene +x/-x; Bloch +y/-y are scene -z/+z. */}
            <PoleLabel position={[1.32, 0, 0]} text="|+⟩" />
            <PoleLabel position={[-1.32, 0, 0]} text="|−⟩" />
            <PoleLabel position={[0, 0, -1.32]} text="|+i⟩" />
            <PoleLabel position={[0, 0, 1.32]} text="|−i⟩" />
          </>
        )}
        {arrow && (
          <>
            <Line
              points={[[0, 0, 0], arrow.shaftEnd]}
              color={colors.accent}
              lineWidth={2.5}
            />
            <mesh position={arrow.headCenter} quaternion={headRotation}>
              <coneGeometry args={[0.09, arrow.headLength, 24]} />
              <meshBasicMaterial color={colors.accent} />
            </mesh>
          </>
        )}
      </group>
      <Html position={[0, -1.7, 0]} center style={{ pointerEvents: "none" }}>
        <span
          style={{
            fontSize: 11,
            whiteSpace: "nowrap",
            fontFamily: "var(--font-mono)",
            color: "var(--color-foreground)",
          }}
        >
          {label}
        </span>
      </Html>
    </group>
  );
}

function layout(count: number) {
  const cols = count <= 3 ? count : Math.ceil(count / 2);
  const rows = Math.ceil(count / cols);
  return { cols, rows };
}

function Scene({
  vectors,
  spin,
  detailed,
}: {
  vectors: BlochVector[];
  spin: React.MutableRefObject<Spin>;
  detailed: boolean;
}) {
  const colors = useVizColors();
  const camera = useThree((s) => s.camera);
  const size = useThree((s) => s.size);
  const { cols, rows } = layout(vectors.length);

  useEffect(() => {
    const aspect = size.width / Math.max(size.height, 1);
    const tan = Math.tan((FOV * Math.PI) / 360);
    const fitH = (rows * CELL_H) / 2 / tan;
    const fitW = (cols * CELL_W) / 2 / (tan * aspect);
    camera.position.set(0, 0, Math.max(fitH, fitW) * 1.05);
    camera.lookAt(0, 0, 0);
    camera.updateProjectionMatrix();
  }, [camera, size.width, size.height, cols, rows]);

  useFrame((_, delta) => {
    if (spin.current.dragging) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    spin.current.yaw += delta * 0.25;
  });

  return (
    <>
      {vectors.map((v, i) => {
        const row = Math.floor(i / cols);
        const col = i % cols;
        const inRow = Math.min(cols, vectors.length - row * cols);
        const x = (col - (inRow - 1) / 2) * CELL_W;
        const y = ((rows - 1) / 2 - row) * CELL_H;
        return (
          <SphereCell
            key={i}
            vector={v}
            label={`q${i}`}
            position={[x, y + 0.18, 0]}
            spin={spin}
            colors={colors}
            detailed={detailed}
          />
        );
      })}
    </>
  );
}

export function BlochSpheres3D({
  vectors,
  detailed,
}: {
  vectors: BlochVector[];
  /** Label the ±X (|+⟩, |−⟩) and ±Y (|+i⟩, |−i⟩) states too. Defaults on for a single qubit. */
  detailed?: boolean;
}) {
  const showDetail = detailed ?? vectors.length === 1;
  const spin = useRef<Spin>({ yaw: 0.5, pitch: 0.35, dragging: false });
  const last = useRef<{ x: number; y: number } | null>(null);

  return (
    <div
      style={{ width: "100%", height: "100%", touchAction: "none", cursor: "grab" }}
      onPointerDown={(e) => {
        e.currentTarget.setPointerCapture(e.pointerId);
        spin.current.dragging = true;
        last.current = { x: e.clientX, y: e.clientY };
      }}
      onPointerMove={(e) => {
        if (!last.current) return;
        spin.current.yaw += (e.clientX - last.current.x) * 0.01;
        spin.current.pitch = Math.max(
          -1.2,
          Math.min(1.2, spin.current.pitch + (e.clientY - last.current.y) * 0.01)
        );
        last.current = { x: e.clientX, y: e.clientY };
      }}
      onPointerUp={() => {
        spin.current.dragging = false;
        last.current = null;
      }}
      onPointerCancel={() => {
        spin.current.dragging = false;
        last.current = null;
      }}
    >
      <Canvas
        camera={{ position: [0, 0, 8], fov: FOV }}
        style={{ width: "100%", height: "100%", background: "transparent" }}
        gl={{ antialias: true, alpha: true }}
      >
        <Scene vectors={vectors} spin={spin} detailed={showDetail} />
      </Canvas>
    </div>
  );
}
