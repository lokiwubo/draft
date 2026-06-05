import { Suspense } from 'react'
import { Canvas } from '@react-three/fiber'
import { OrbitControls } from '@react-three/drei'
import { EffectComposer, Bloom } from '@react-three/postprocessing'
import { BlendFunction } from 'postprocessing'
import EnvironmentSetup from './EnvironmentSetup'
import DynamicLighting from './DynamicLighting'
import RobotModel from './RobotModel'
import GlowHalo from './GlowHalo'

/** 加载时的占位 */
function SceneFallback() {
  return (
    <mesh>
      <sphereGeometry args={[0.5, 32, 32]} />
      <meshStandardMaterial
        color="#1a3a5c"
        wireframe
        transparent
        opacity={0.4}
      />
    </mesh>
  )
}

export default function Scene3D() {
  return (
    <Canvas
      camera={{ position: [3, 1.5, 5], fov: 45, near: 0.1, far: 50 }}
      gl={{
        antialias: true,
        alpha: false,
        powerPreference: 'high-performance',
        toneMapping: 3, // ACESFilmicToneMapping
        toneMappingExposure: 1.2,
      }}
      style={{ width: '100%', height: '100%' }}
    >
      {/* 场景环境 */}
      <EnvironmentSetup />

      {/* 动态灯光 */}
      <DynamicLighting />

      {/* 机器人模型 (Suspense 处理加载) */}
      <Suspense fallback={<SceneFallback />}>
        <RobotModel />
      </Suspense>

      {/* 底部流动光环 */}
      <GlowHalo radius={1.2} tubeRadius={0.04} y={-1.5} />

      {/* 相机控制 */}
      <OrbitControls
        enableDamping
        dampingFactor={0.08}
        minDistance={2}
        maxDistance={10}
        maxPolarAngle={Math.PI * 0.7}
        minPolarAngle={0.2}
        target={[0, 0, 0]}
      />

      {/* 后处理 - Bloom 辉光 */}
      <EffectComposer>
        <Bloom
          blendFunction={BlendFunction.ADD}
          intensity={1.0}
          luminanceThreshold={0.2}
          luminanceSmoothing={0.9}
          mipmapBlur
        />
      </EffectComposer>
    </Canvas>
  )
}
