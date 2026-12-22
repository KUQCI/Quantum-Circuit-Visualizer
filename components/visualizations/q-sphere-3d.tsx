"use client";

import { useMemo } from "react";
import { Quaternion, Vector3 } from "three";
import { Canvas } from "@react-three/fiber";
import { OrbitControls, Sphere, Line } from "@react-three/drei";
import type { QSpherePoint } from "@/lib/quantum-state";
import { phaseToColor } from "@/lib/quantum-state";
import { useThemeStore } from "@/store/theme-store";
import { blochArrow, stateToScene } from "@/lib/sphere-geometry";

interface QSphereSceneProps {
  points: QSpherePoint[];
  blochVector: { x: number; y: number; z: number } | null;
  numQubits: number;
}

function useVizColors() {
  const theme = useThemeStore((s) => s.theme);
  return useMemo(
    () => ({
      wire: theme === "dark" ? "#484f58" : "#64748b",
      accent: theme === "dark" ? "#58a6ff" : "#1d4ed8",
      axis: theme === "dark" ? "#388bfd" : "#1d4ed8",
    }),
    [theme]
  );
}

function WireframeSphere({ color }: { color: string }) {
  return (
    <Sphere args={[1, 36, 36]}>
      <meshBasicMaterial color={color} wireframe transparent opacity={0.4} />
    </Sphere>
  );
}

function EquatorRing({ color }: { color: string }) {
  const ringPoints = useMemo(() => {
    const pts: [number, number, number][] = [];
    for (let i = 0; i <= 64; i++) {
      const angle = (i / 64) * Math.PI * 2;
      pts.push([Math.cos(angle), 0, Math.sin(angle)]);
    }
    return pts;
  }, []);

  return <Line points={ringPoints} color={color} lineWidth={1} />;
}

function StatePoint({ point }: { point: QSpherePoint }) {
  const color = phaseToColor(point.phase);
  const size = Math.max(0.04, Math.sqrt(point.probability) * 0.22);

  return (
    <mesh position={stateToScene({ x: point.x * 0.95, y: point.y * 0.95, z: point.z * 0.95 })}>
      <sphereGeometry args={[size, 20, 20]} />
      <meshStandardMaterial
        color={color}
        emissive={color}
        emissiveIntensity={0.35}
        roughness={0.4}
      />
    </mesh>
  );
}

function BlochVector({
  vector,
  color,
}: {
  vector: { x: number; y: number; z: number };
  color: string;
}) {
  const arrow = useMemo(() => blochArrow(vector), [vector]);
  const quaternion = useMemo(() => {
    if (!arrow) return new Quaternion();
    return new Quaternion().setFromUnitVectors(
      new Vector3(0, 1, 0),
      new Vector3(...arrow.direction)
    );
  }, [arrow]);

  if (!arrow) return null;

  return (
    <group>
      <Line
        points={[[0, 0, 0], arrow.shaftEnd]}
        color={color}
        lineWidth={3}
      />
      <mesh position={arrow.headCenter} quaternion={quaternion}>
        <coneGeometry args={[0.09, arrow.headLength, 24]} />
        <meshStandardMaterial
          color={color}
          emissive={color}
          emissiveIntensity={0.5}
        />
      </mesh>
    </group>
  );
}

function Scene({ points, blochVector, numQubits }: QSphereSceneProps) {
  const colors = useVizColors();

  return (
    <>
      <ambientLight intensity={0.55} />
      <directionalLight position={[4, 4, 4]} intensity={0.9} />
      <directionalLight position={[-3, -2, -3]} intensity={0.25} />
      <WireframeSphere color={colors.wire} />
      <EquatorRing color={colors.wire} />
      <Line
        points={[
          [0, -1.15, 0],
          [0, 1.15, 0],
        ]}
        color={colors.axis}
        lineWidth={1}
        transparent
        opacity={0.45}
      />
      {numQubits === 1 && blochVector ? (
        <BlochVector vector={blochVector} color={colors.accent} />
      ) : (
        points.map((p) => <StatePoint key={p.label} point={p} />)
      )}
      <OrbitControls
        enablePan={false}
        minDistance={1.6}
        maxDistance={3.5}
        autoRotate={points.length > 0 || !!blochVector}
        autoRotateSpeed={0.8}
      />
    </>
  );
}

export function QSphere3D(props: QSphereSceneProps) {
  return (
    <Canvas
      camera={{ position: [1.8, 1.2, 2.2], fov: 42 }}
      style={{ width: "100%", height: "100%", background: "transparent" }}
      gl={{ antialias: true, alpha: true }}
    >
      <Scene {...props} />
    </Canvas>
  );
}
