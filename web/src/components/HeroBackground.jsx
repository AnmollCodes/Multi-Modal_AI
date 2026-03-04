import React, { useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { Stars, Float } from '@react-three/drei';

function FloatingGrid() {
  return (
    <group rotation={[-Math.PI / 2, 0, 0]} position={[0, -4, 0]}>
      <gridHelper args={[60, 60, 0x2e1065, 0x1e1b4b]} position={[0, 0, 0]} />
    </group>
  );
}

function FloatingOrb({ position, color }) {
  const mesh = useRef();
  useFrame((state) => {
    const time = state.clock.getElapsedTime();
    mesh.current.position.y += Math.sin(time + position[0]) * 0.002;
  });

  return (
    <Float speed={1.5} rotationIntensity={0.2} floatIntensity={0.5}>
      <mesh ref={mesh} position={position}>
        <sphereGeometry args={[0.5, 32, 32]} />
        <meshStandardMaterial
          color={color}
          emissive={color}
          emissiveIntensity={0.5}
          roughness={0.2}
          metalness={0.8}
        />
      </mesh>
    </Float>
  );
}

export const HeroBackground = () => {
  return (
    <div className="fixed inset-0 -z-10 h-full w-full pointer-events-none">
      <Canvas camera={{ position: [0, 0, 8], fov: 60 }}>
        <fog attach="fog" args={['#030014', 5, 20]} />
        <ambientLight intensity={0.5} />
        <pointLight position={[10, 10, 10]} intensity={1} />
        <Stars radius={50} depth={50} count={2000} factor={4} saturation={0} fade speed={0.5} />
        <FloatingGrid />
        <FloatingOrb position={[-4, 1, -2]} color="#8b5cf6" />
        <FloatingOrb position={[4, -1, -3]} color="#6366f1" />
        <FloatingOrb position={[0, 3, -5]} color="#ec4899" />
      </Canvas>
    </div>
  );
};
