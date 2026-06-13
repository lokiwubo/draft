import React, { useRef, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import type { Group, Object3DEventMap } from 'three';

const defaultCenter = [0, 0, 0] 
const FloatingLights  = ({  center = defaultCenter }) => {
  const groupRef = useRef<Group<Object3DEventMap>>(null);
  
  // 1. 初始化光点数据：引入随机相位和独立的运动参数
  const lightsData = useMemo(() => {
    const count = 6;
    const data = [];
    
    for (let i = 0; i < count; i++) {
      // 基础随机位置
      const angle = Math.random() * Math.PI * 2;
      const radius = 1 + Math.random() * 2;
      const baseY = Math.random() * 5;
      
      // 核心：为每个光点分配独立的随机相位（防止运动轨迹同步）
      const phaseX = Math.random() * Math.PI * 2;
      const phaseY = Math.random() * Math.PI * 2;
      const phaseZ = Math.random() * Math.PI * 2;
      
      // 为每个光点分配独立的漂浮幅度
      const ampX = 0.2 + Math.random() * 0.3; // X轴漂浮幅度
      const ampY = 0.3 + Math.random() * 0.4; // Y轴漂浮幅度
      const ampZ = 0.2 + Math.random() * 0.3; // Z轴漂浮幅度<websource>source_group_web_5</websource>

      data.push({
        basePosition: [
          Math.cos(angle) * radius, 
          baseY, 
          Math.sin(angle) * radius
        ],
        phase: [phaseX, phaseY, phaseZ],
        amplitude: [ampX, ampY, ampZ],
        // 依然保留高度与视觉属性的映射（越向上越小越透明）
        baseScale: 1 - (baseY / 5) * 0.8, 
        baseOpacity: 1 - (baseY / 5) * 0.8,
      });
    }
    return data;
  }, []);

  // 2. 动画循环：使用正弦波叠加实现平滑的不规则漂浮
  useFrame((state) => {
    const t = state.clock.getElapsedTime(); // 获取全局时间
    
    // 整个组可以保持极慢的旋转，增加空间感
    if (groupRef.current) {
      groupRef.current?.rotation.y = t * 0.05; 
    }

    // 遍历更新每个光点的位置
    groupRef.current?.children?.forEach((child, index) => {
      const light = lightsData[index];
      if(light){
          const [baseX, baseY, baseZ] = light.basePosition;
          const [phaseX, phaseY, phaseZ] = light?.phase;
          const [ampX, ampY, ampZ] = light?.amplitude;
    
          // 使用不同频率的正弦波组合，模拟真实的空气浮力
          // 0.5, 0.7, 0.9 等为非整数频率，防止周期性对齐
          child.position.x = baseX + Math.sin(t * 0.7 + phaseX) * ampX;
          child.position.y = baseY + Math.sin(t * 0.5 + phaseY) * ampY;
          child.position.z = baseZ + Math.cos(t * 0.9 + phaseZ) * ampZ;

      }
    });
  });

  return (
    <group ref={groupRef} position={center}>
      {lightsData.map((light, index) => (
        <mesh key={index} scale={light.baseScale}>
          <sphereGeometry args={[0.1, 16, 16]} />
          <meshBasicMaterial 
            color="#aaccff" // 换成偏蓝的白色，更有仙气
            transparent={true} 
            opacity={light.baseOpacity} 
          />
        </mesh>
      ))}
    </group>
  );
};

export default FloatingLights ;