import * as THREE from 'three'

/**
 * 将基本材质增强为 PBR 金属质感材质
 * 遍历所有子节点，替换 MeshStandardMaterial / MeshPhongMaterial
 */
export function enhanceMaterials(object: THREE.Object3D): void {
  object.traverse((child) => {
    if (!(child instanceof THREE.Mesh)) return

    const mesh = child as THREE.Mesh
    const mat = mesh.material

    // 处理单一材质
    if (mat instanceof THREE.Material) {
      mesh.material = createPBRMaterial(mat)
    }
    // 处理多材质数组
    if (Array.isArray(mat)) {
      mesh.material = mat.map((m) => createPBRMaterial(m))
    }
  })
}

function createPBRMaterial(original: THREE.Material): THREE.MeshStandardMaterial {
  // 保留原始颜色
  const color = new THREE.Color('#888888')

  if (
    'color' in original &&
    original.color instanceof THREE.Color
  ) {
    color.copy(original.color)
  }

  const pbr = new THREE.MeshStandardMaterial({
    color,
    metalness: 0.75,
    roughness: 0.28,
    envMapIntensity: 1.2,
  })

  // 支持透明材质
  if (original.transparent) {
    pbr.transparent = true
    pbr.opacity = original.opacity
  }

  return pbr
}

/**
 * 计算模型的包围盒并返回中心偏移量
 */
export function getBoundingBoxCenter(object: THREE.Object3D): THREE.Vector3 {
  const box = new THREE.Box3().setFromObject(object)
  const center = new THREE.Vector3()
  box.getCenter(center)
  return center
}

/**
 * 计算模型的包围盒尺寸
 */
export function getBoundingBoxSize(object: THREE.Object3D): THREE.Vector3 {
  const box = new THREE.Box3().setFromObject(object)
  const size = new THREE.Vector3()
  box.getSize(size)
  return size
}
