import { useMemo, useRef } from 'react'
import * as THREE from 'three'
import { useFrame } from '@react-three/fiber'
import { Environment, Grid } from '@react-three/drei'

/** 悬浮粒子系统 */
function Particles() {
  const count = 400
  const ref = useRef<THREE.Points>(null)

  const [positions] = useMemo(() => {
    const pos = new Float32Array(count * 3)
    for (let i = 0; i < count; i++) {
      pos[i * 3] = (Math.random() - 0.5) * 12
      pos[i * 3 + 1] = Math.random() * 6 - 1.5
      pos[i * 3 + 2] = (Math.random() - 0.5) * 12
    }
    return [pos]
  }, [])

  const geometry = useMemo(() => {
    const geo = new THREE.BufferGeometry()
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3))
    return geo
  }, [positions])

  const material = useMemo(
    () =>
      new THREE.PointsMaterial({
        color: '#4a90d9',
        size: 0.015,
        transparent: true,
        opacity: 0.6,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    [],
  )

  useFrame((_, delta) => {
    if (ref.current) {
      ref.current.rotation.y += delta * 0.03
    }
  })

  return <points ref={ref} geometry={geometry} material={material} />
}

/** 科技感网格地面 */
function TechGrid() {
  return (
    <Grid
      position={[0, -1.8, 0]}
      args={[20, 20]}
      cellSize={0.8}
      cellThickness={0.6}
      cellColor="#1a3a5c"
      sectionSize={4}
      sectionThickness={1.2}
      sectionColor="#2a5a8c"
      fadeDistance={25}
      fadeStrength={1.2}
      infiniteGrid
    />
  )
}

export default function EnvironmentSetup() {
  return (
    <>
      <color attach="background" args={['#0a0a0f']} />
      <fog attach="fog" args={['#0a0a0f', 5, 25]} />
      <Environment preset="night" environmentIntensity={0.5} />
      <TechGrid />
      <Particles />
    </>
  )
}
