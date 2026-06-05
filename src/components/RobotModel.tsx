import { useEffect, useRef, useState } from 'react'
import * as THREE from 'three'
import { useFrame } from '@react-three/fiber'
import { useRobotStore } from '@/models/useRobotStore'
import { enhanceMaterials, getBoundingBoxCenter } from '@/utils/enhanceMaterial'

/**
 * URDF 模型加载器
 * 处理 URDF 文件的加载、解析、mesh 路径解析、材质增强、自动居中
 */
export default function RobotModel() {
  const [robot, setRobot] = useState<THREE.Object3D | null>(null)
  const [progress, setProgress] = useState(0)
  const groupRef = useRef<THREE.Group>(null)
  const { currentIndex, robots, setLoadingState, setError } = useRobotStore()
  const currentRobot = robots[currentIndex]

  useEffect(() => {
    if (!currentRobot) return

    let cancelled = false
    setLoadingState('loading')
    setProgress(0)
    setRobot(null)

    loadURDF(currentRobot.urdfUrl, setProgress)
      .then((loaded) => {
        if (cancelled) return

        // 材质增强
        enhanceMaterials(loaded)

        // 自动居中
        const center = getBoundingBoxCenter(loaded)
        loaded.position.set(-center.x, -center.y, -center.z)

        setRobot(loaded)
        setLoadingState('success')
      })
      .catch((err) => {
        if (cancelled) return
        console.error('URDF 加载失败:', err)
        setError(`模型加载失败: ${err instanceof Error ? err.message : '未知错误'}`)
      })

    return () => {
      cancelled = true
    }
  }, [currentRobot, currentIndex])

  // 整体缓慢旋转展示（非 OrbitControls 操作时）
  useFrame((_, delta) => {
    if (groupRef.current && robot) {
      groupRef.current.rotation.y += delta * 0.15
    }
  })

  if (!robot) {
    return <LoadingIndicator progress={progress} />
  }

  return (
    <group ref={groupRef}>
      <primitive object={robot} />
    </group>
  )
}

/** 加载进度指示器 */
function LoadingIndicator(_props: { progress: number }) {
  return (
    <mesh position={[0, 0, 0]}>
      <sphereGeometry args={[0.3, 32, 32]} />
      <meshStandardMaterial
        color="#1a3a5c"
        wireframe
        transparent
        opacity={0.5}
      />
    </mesh>
  )
}

// ====== URDF 加载逻辑 ======

interface URDFLink {
  name: string
  visual?: {
    geometry?: { filename?: string }
    material?: { name?: string; color?: string }
    origin?: { xyz: number[]; rpy: number[] }
  }
}

interface URDFJoint {
  name: string
  parent: string
  child: string
  origin?: { xyz: number[]; rpy: number[] }
}

interface URDFRobot {
  name: string
  links: Record<string, URDFLink>
  joints: URDFJoint[]
}

/**
 * 从 URL 加载 URDF 模型
 * 解析 URDF XML，加载 mesh 文件，组装 Three.js 对象
 */
async function loadURDF(
  url: string,
  onProgress: (p: number) => void,
): Promise<THREE.Group> {
  const baseUrl = url.substring(0, url.lastIndexOf('/') + 1)

  // 1. 获取并解析 URDF XML
  onProgress(10)
  const urdfText = await fetchWithCORS(url)
  onProgress(30)
  const robot = parseURDF(urdfText)

  // 2. 收集所有 mesh 路径
  const meshPaths: string[] = []
  for (const link of Object.values(robot.links)) {
    const filename = link.visual?.geometry?.filename
    if (filename && !filename.startsWith('package://')) {
      meshPaths.push(filename)
    }
  }

  onProgress(40)

  // 3. 加载所有 mesh 文件
  const meshCache = new Map<string, THREE.BufferGeometry>()
  const totalMeshes = meshPaths.length || 1

  await Promise.all(
    meshPaths.map(async (meshPath, i) => {
      const meshUrl = resolveRelativePath(baseUrl, meshPath)
      try {
        const geometry = await loadMeshFile(meshUrl)
        meshCache.set(meshPath, geometry)
        onProgress(40 + Math.round(((i + 1) / totalMeshes) * 50))
      } catch (err) {
        console.warn(`Mesh 加载失败: ${meshUrl}`, err)
      }
    }),
  )

  onProgress(90)

  // 4. 组装 Three.js 场景
  const group = new THREE.Group()
  group.name = robot.name

  // 创建 link 的 transform
  const linkMap = new Map<string, THREE.Group>()
  for (const [linkName, link] of Object.entries(robot.links)) {
    const linkGroup = new THREE.Group()
    linkGroup.name = linkName

    // 设置 visual origin
    if (link.visual?.origin) {
      const [x, y, z] = link.visual.origin.xyz
      const [r, p, yy] = link.visual.origin.rpy
      linkGroup.position.set(x, y, z)
      linkGroup.rotation.set(r, p, yy)
    }

    // 创建 mesh
    const filename = link.visual?.geometry?.filename
    if (filename && meshCache.has(filename)) {
      const geometry = meshCache.get(filename)!
      const color = link.visual?.material?.color
        ? parseColor(link.visual.material.color)
        : '#888888'

      const material = new THREE.MeshStandardMaterial({
        color: new THREE.Color(color),
        metalness: 0.75,
        roughness: 0.28,
      })
      const mesh = new THREE.Mesh(geometry, material)
      mesh.name = `${linkName}_mesh`
      linkGroup.add(mesh)
    }

    linkMap.set(linkName, linkGroup)
  }

  // 5. 构建 joint 层级
  // 找到 root link (没有作为 child 出现的 link)
  const childLinks = new Set(robot.joints.map((j) => j.child))
  const rootLinks = Object.keys(robot.links).filter((n) => !childLinks.has(n))
  const rootName = rootLinks.length > 0 ? rootLinks[0] : Object.keys(robot.links)[0]

  // 递归添加子节点
  function buildHierarchy(parentName: string) {
    const parentGroup = linkMap.get(parentName)
    if (!parentGroup) return

    for (const joint of robot.joints) {
      if (joint.parent !== parentName) continue

      const childGroup = linkMap.get(joint.child)
      if (!childGroup) continue

      // 应用 joint origin
      if (joint.origin) {
        const [x, y, z] = joint.origin.xyz
        const [r, p, yy] = joint.origin.rpy
        childGroup.position.set(x, y, z)
        childGroup.rotation.set(r, p, yy)
      }

      parentGroup.add(childGroup)
      buildHierarchy(joint.child)
    }
  }

  const rootGroup = linkMap.get(rootName)
  if (rootGroup) {
    group.add(rootGroup)
    buildHierarchy(rootName)
  }

  onProgress(100)
  return group
}

/**
 * 解析 URDF XML 为结构化对象
 */
function parseURDF(xml: string): URDFRobot {
  const parser = new DOMParser()
  const doc = parser.parseFromString(xml, 'text/xml')
  const robotEl = doc.querySelector('robot')
  if (!robotEl) throw new Error('无效的 URDF 文件: 未找到 <robot> 根元素')

  const name = robotEl.getAttribute('name') || 'robot'
  const links: Record<string, URDFLink> = {}
  const joints: URDFJoint[] = []

  // 解析 links
  robotEl.querySelectorAll(':scope > link').forEach((linkEl) => {
    const linkName = linkEl.getAttribute('name') || ''
    const visualEl = linkEl.querySelector('visual')
    const link: URDFLink = { name: linkName }

    if (visualEl) {
      const originEl = visualEl.querySelector('origin')
      const geometryEl = visualEl.querySelector('geometry > mesh')
      const materialEl = visualEl.querySelector('material')

      link.visual = {}

      if (originEl) {
        link.visual.origin = {
          xyz: parseNumbers(originEl.getAttribute('xyz') || '0 0 0'),
          rpy: parseNumbers(originEl.getAttribute('rpy') || '0 0 0'),
        }
      }

      if (geometryEl) {
        link.visual.geometry = {
          filename: geometryEl.getAttribute('filename') || undefined,
        }
      }

      if (materialEl) {
        link.visual.material = {
          name: materialEl.getAttribute('name') || undefined,
          color: materialEl.querySelector('color')?.getAttribute('rgba')
            || undefined,
        }
      }
    }

    links[linkName] = link
  })

  // 解析 joints
  robotEl.querySelectorAll(':scope > joint').forEach((jointEl) => {
    const jointName = jointEl.getAttribute('name') || ''
    const parentEl = jointEl.querySelector('parent')
    const childEl = jointEl.querySelector('child')
    const originEl = jointEl.querySelector('origin')

    joints.push({
      name: jointName,
      parent: parentEl?.getAttribute('link') || '',
      child: childEl?.getAttribute('link') || '',
      origin: originEl
        ? {
            xyz: parseNumbers(originEl.getAttribute('xyz') || '0 0 0'),
            rpy: parseNumbers(originEl.getAttribute('rpy') || '0 0 0'),
          }
        : undefined,
    })
  })

  return { name, links, joints }
}

/**
 * 解析以空格分隔的数字字符串
 */
function parseNumbers(str: string): number[] {
  return str
    .trim()
    .split(/\s+/)
    .map((s) => parseFloat(s) || 0)
}

/**
 * 解析颜色字符串 (支持 "0.8 0.2 0.3 1.0" 格式)
 */
function parseColor(str: string): string {
  const parts = str.trim().split(/\s+/).map(Number)
  if (parts.length >= 3) {
    const r = Math.round(parts[0] * 255)
    const g = Math.round(parts[1] * 255)
    const b = Math.round(parts[2] * 255)
    return `#${r.toString(16).padStart(2, '0')}${g.toString(16).padStart(2, '0')}${b.toString(16).padStart(2, '0')}`
  }
  return '#888888'
}

/**
 * 解析相对路径为绝对 URL
 */
function resolveRelativePath(baseUrl: string, relativePath: string): string {
  // 如果已经是绝对 URL
  if (relativePath.startsWith('http://') || relativePath.startsWith('https://')) {
    return relativePath
  }
  // package:// 前缀不支持，跳过
  if (relativePath.startsWith('package://')) {
    return relativePath
  }
  return baseUrl + relativePath
}

/**
 * 带超时的 fetch，支持 CORS
 */
async function fetchWithCORS(url: string, timeout = 30000): Promise<string> {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), timeout)

  try {
    const res = await fetch(url, {
      signal: controller.signal,
      mode: 'cors',
    })
    if (!res.ok) throw new Error(`HTTP ${res.status}: ${res.statusText}`)
    return await res.text()
  } finally {
    clearTimeout(timer)
  }
}

/**
 * 根据文件扩展名加载 3D mesh 文件
 * 支持 STL (binary/ascii), OBJ, DAE
 */
async function loadMeshFile(url: string): Promise<THREE.BufferGeometry> {
  const lowerUrl = url.toLowerCase()
  const ext = lowerUrl.split('.').pop()?.split('?')[0] || ''

  // 根据扩展名使用不同的加载策略
  switch (ext) {
    case 'stl':
      return loadSTL(url)
    case 'obj':
      return loadOBJ(url)
    case 'dae':
      return loadDAE(url)
    default:
      // 默认尝试 STL
      return loadSTL(url)
  }
}

/** 加载 STL 文件 */
async function loadSTL(url: string): Promise<THREE.BufferGeometry> {
  let STLLoader: any
  try {
    const mod = await import('three/examples/jsm/loaders/STLLoader.js')
    STLLoader = mod.STLLoader
  } catch {
    throw new Error('STLLoader 不可用')
  }

  const loader = new STLLoader()
  const buffer = await fetchWithCORS(url, 30000)
  // STLLoader 的 parse 方法可以从 ArrayBuffer 或 string 解析
  const arrayBuffer = new TextEncoder().encode(buffer).buffer
  try {
    // 尝试二进制解析
    return loader.parse(arrayBuffer)
  } catch {
    // 退回到 ASCII 解析
    return loader.parse(buffer)
  }
}

/** 加载 OBJ 文件 */
async function loadOBJ(url: string): Promise<THREE.BufferGeometry> {
  const text = await fetchWithCORS(url, 30000)
  // 简易 OBJ 解析 - 提取顶点
  const vertices: number[] = []
  const normals: number[] = []
  const indices: number[] = []

  for (const line of text.split('\n')) {
    const parts = line.trim().split(/\s+/)
    if (parts[0] === 'v') {
      vertices.push(+parts[1], +parts[2], +parts[3])
    } else if (parts[0] === 'vn') {
      normals.push(+parts[1], +parts[2], +parts[3])
    } else if (parts[0] === 'f') {
      // 面索引 (支持 v//vn 格式)
      const faceIndices: number[] = []
      for (let i = 1; i < parts.length; i++) {
        const idx = parseInt(parts[i].split('/')[0]) - 1
        if (!isNaN(idx) && idx >= 0) faceIndices.push(idx)
      }
      // 三角剖分
      for (let i = 1; i < faceIndices.length - 1; i++) {
        indices.push(faceIndices[0], faceIndices[i], faceIndices[i + 1])
      }
    }
  }

  const geo = new THREE.BufferGeometry()
  geo.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3))
  if (indices.length > 0) geo.setIndex(indices)
  if (normals.length > 0) {
    geo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3))
  }
  geo.computeVertexNormals()
  return geo
}

/** 加载 Collada (DAE) 文件 */
async function loadDAE(url: string): Promise<THREE.BufferGeometry> {
  let ColladaLoader: any
  try {
    const mod = await import('three/examples/jsm/loaders/ColladaLoader.js')
    ColladaLoader = mod.ColladaLoader
  } catch {
    throw new Error('ColladaLoader 不可用')
  }

  const loader = new ColladaLoader()
  const result = await new Promise<any>((resolve, reject) => {
    loader.load(url, resolve, undefined, reject)
  })

  // 从 Collada model 中提取第一个 geometry
  const geometries: THREE.BufferGeometry[] = []
  result.scene.traverse((child: THREE.Object3D) => {
    if (child instanceof THREE.Mesh && child.geometry) {
      geometries.push(child.geometry)
    }
  })

  if (geometries.length === 0) {
    throw new Error('DAE 文件中未找到几何体')
  }

  // 合并多个 geometry
  return mergeGeometries(geometries)
}

/** 合并多个 BufferGeometry (简化版) */
function mergeGeometries(geos: THREE.BufferGeometry[]): THREE.BufferGeometry {
  if (geos.length === 1) return geos[0]

  // 手动合并: 将所有顶点合入第一个 geometry
  const target = geos[0].clone()
  for (let i = 1; i < geos.length; i++) {
    const src = geos[i]
    const posAttr = src.getAttribute('position')
    const normalAttr = src.getAttribute('normal')
    if (!posAttr) continue

    const offset = target.getAttribute('position').count
    const mergedPos = new Float32Array(
      target.getAttribute('position').array.length + posAttr.array.length,
    )
    mergedPos.set(new Float32Array(target.getAttribute('position').array), 0)
    mergedPos.set(new Float32Array(posAttr.array as Float32Array), target.getAttribute('position').array.length)

    if (normalAttr && target.getAttribute('normal')) {
      const mergedNorm = new Float32Array(
        target.getAttribute('normal').array.length + normalAttr.array.length,
      )
      mergedNorm.set(
        new Float32Array(target.getAttribute('normal').array),
        0,
      )
      mergedNorm.set(
        new Float32Array(normalAttr.array as Float32Array),
        target.getAttribute('normal').array.length,
      )
      target.setAttribute('normal', new THREE.BufferAttribute(mergedNorm, 3))
    }

    if (src.index) {
      const mergedIdx = new Uint32Array(
        (target.index ? target.index.array.length : 0) + src.index.array.length,
      )
      if (target.index) {
        mergedIdx.set(new Uint32Array(target.index.array), 0)
      }
      const srcIdx = new Uint32Array(src.index.array as Uint32Array)
      for (let j = 0; j < srcIdx.length; j++) {
        srcIdx[j] += offset
      }
      mergedIdx.set(srcIdx, target.index ? target.index.array.length : 0)
      target.setIndex(new THREE.BufferAttribute(mergedIdx, 1))
    }

    target.setAttribute('position', new THREE.BufferAttribute(mergedPos, 3))
  }

  target.computeVertexNormals()
  return target
}
