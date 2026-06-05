import { useRef } from 'react'
import * as THREE from 'three'
import { useFrame } from '@react-three/fiber'

export default function DynamicLighting() {
  const keyLightRef = useRef<THREE.DirectionalLight>(null)
  const fillLightRef = useRef<THREE.PointLight>(null)
  const rimLightRef = useRef<THREE.PointLight>(null)
  const accentLightRef = useRef<THREE.PointLight>(null)

  useFrame((_, delta) => {
    const speed = delta * 0.25

    if (keyLightRef.current) {
      keyLightRef.current.position.x = Math.sin(speed) * 3
      keyLightRef.current.position.z = Math.cos(speed) * 4
    }
    if (fillLightRef.current) {
      fillLightRef.current.position.x = Math.cos(speed * 1.3) * 2.5
      fillLightRef.current.position.z = Math.sin(speed * 1.3) * 3
    }
    if (rimLightRef.current) {
      rimLightRef.current.position.x = Math.sin(speed * 0.7 + Math.PI) * 4
      rimLightRef.current.position.z = Math.cos(speed * 0.7 + Math.PI) * 4
    }
    if (accentLightRef.current) {
      accentLightRef.current.position.y = 1.5 + Math.sin(speed * 2) * 0.8
      accentLightRef.current.intensity = 2 + Math.sin(speed * 2.5) * 0.8
    }
  })

  return (
    <>
      {/* 环境光 - 基础照明 */}
      <ambientLight intensity={0.4} color="#1a2a4a" />

      {/* 主方向光 - 暖白 */}
      <directionalLight
        ref={keyLightRef}
        position={[3, 4, 5]}
        intensity={5}
        color="#fff5e8"
        castShadow
        shadow-mapSize-width={1024}
        shadow-mapSize-height={1024}
        shadow-camera-far={20}
        shadow-camera-near={0.5}
        shadow-camera-left={-5}
        shadow-camera-right={5}
        shadow-camera-top={5}
        shadow-camera-bottom={-5}
      />

      {/* 辅助点光源 - 冷蓝 */}
      <pointLight
        ref={fillLightRef}
        position={[-3, 2, -2]}
        intensity={3}
        color="#3366cc"
      />

      {/* 背光 - 紫蓝 */}
      <pointLight
        ref={rimLightRef}
        position={[0, 2, -4]}
        intensity={4}
        color="#6633cc"
      />

      {/* 底部强调光 - 青色，用于光环反射 */}
      <pointLight
        ref={accentLightRef}
        position={[0, -1, 0]}
        intensity={2}
        color="#00aaff"
        distance={4}
      />
    </>
  )
}
