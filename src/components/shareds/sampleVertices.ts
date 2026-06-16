import { isMesh } from '@/components/shareds/helper';
import * as THREE from 'three';
import type { URDFRobot } from 'urdf-loader';

const PARTICLE_COUNT = 8000;

/**
 * 从机器人模型的所有 mesh 上采样顶点（世界坐标）
 */
export function sampleRobotVertices(
  robot: URDFRobot,
  targetCount: number = PARTICLE_COUNT,
): Float32Array {
  robot.updateMatrixWorld(true);

  // 收集所有 mesh 信息
  const meshInfo: { mesh: THREE.Mesh; vertexCount: number }[] = [];
  let totalVertices = 0;

  robot.traverse((child) => {
    if (isMesh(child) && child.geometry && child.geometry.getAttribute('position')) {
      const count = child.geometry.getAttribute('position').count;
      if (count > 0) {
        meshInfo.push({ mesh: child, vertexCount: count });
        totalVertices += count;
      }
    }
  });

  if (totalVertices === 0) return new Float32Array(0);

  const result = new Float32Array(targetCount * 3);
  const tempV = new THREE.Vector3();

  for (let i = 0; i < targetCount; i++) {
    // 按顶点数加权随机选择 mesh
    const rand = Math.random() * totalVertices;
    let meshIdx = 0;
    let cumulative = 0;
    for (let m = 0; m < meshInfo.length; m++) {
      cumulative += meshInfo[m]!.vertexCount;
      if (rand < cumulative) {
        meshIdx = m;
        break;
      }
    }

    const info = meshInfo[meshIdx]!;
    const { mesh, vertexCount } = info;
    const posAttr = mesh.geometry.getAttribute('position');
    const vertexIdx = Math.floor(Math.random() * vertexCount);

    tempV.set(posAttr.getX(vertexIdx), posAttr.getY(vertexIdx), posAttr.getZ(vertexIdx));
    tempV.applyMatrix4(mesh.matrixWorld);

    // 微小随机偏移增加视觉丰富度
    result[i * 3] = tempV.x + (Math.random() - 0.5) * 0.003;
    result[i * 3 + 1] = tempV.y + (Math.random() - 0.5) * 0.003;
    result[i * 3 + 2] = tempV.z + (Math.random() - 0.5) * 0.003;
  }

  return result;
}

/**
 * 根据源顶点位置计算散射后的目标位置
 * 粒子从质心向外扩散，带有随机偏移
 */
export function computeScatterPositions(
  sourcePositions: Float32Array,
  scatterDistance: number = 2.5,
): Float32Array {
  const count = sourcePositions.length / 3;

  // 计算质心
  let cx = 0,
    cy = 0,
    cz = 0;
  for (let i = 0; i < count; i++) {
    cx += sourcePositions[i * 3]!;
    cy += sourcePositions[i * 3 + 1]!;
    cz += sourcePositions[i * 3 + 2]!;
  }
  cx /= count;
  cy /= count;
  cz /= count;

  const result = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    const px = sourcePositions[i * 3]!;
    const py = sourcePositions[i * 3 + 1]!;
    const pz = sourcePositions[i * 3 + 2]!;

    // 从质心到顶点的方向
    let dx = px - cx;
    let dy = py - cy;
    let dz = pz - cz;
    const len = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1;

    // 添加随机噪声使扩散更自然
    const noiseX = (Math.random() - 0.5) * 1.0;
    const noiseY = (Math.random() - 0.5) * 1.0;
    const noiseZ = (Math.random() - 0.5) * 1.0;

    dx = dx / len + noiseX;
    dy = dy / len + noiseY;
    dz = dz / len + noiseZ;
    const newLen = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1;

    // 随机散射距离
    const dist = scatterDistance * (0.5 + Math.random() * 0.5);

    result[i * 3] = px + (dx / newLen) * dist;
    result[i * 3 + 1] = py + (dy / newLen) * dist;
    result[i * 3 + 2] = pz + (dz / newLen) * dist;
  }

  return result;
}
