/**
 * @fileoverview 底座组件
 */
import { robotMaterial } from '@/components/_shareds';
import { BASE_HEIGHT, BASE_RADIUS } from '@/components/constant';
import { memo, useMemo } from 'react';
import { CylinderGeometry, TorusGeometry } from 'three';

/**
 * 底座组件
 */
export const CircleBase = memo(function CircleBase() {
    const cylinderGeo = useMemo(() => {
        const geometry = new CylinderGeometry(BASE_RADIUS, BASE_RADIUS, BASE_HEIGHT, 80, 1, false);
        geometry.rotateX(Math.PI / 2); //旋转90度
        geometry.translate(0, 0, -BASE_HEIGHT / 2); //向y轴移动0.5m
        return geometry;
    }, []);
    const topRingGeo = useMemo(() => {
        const geometry = new TorusGeometry(BASE_RADIUS, 0.005, 16, 100);
        //向y轴移动0.5m
        geometry.translate(0, 0, -BASE_HEIGHT);
        return geometry;
    }, []);
    // 圆柱中心在高度一半，上移到 y=height/2 使底部对齐光环
    return (
        <group position={[0, 0, 0]}>
            {/* 圆柱底座 */}
            <mesh
                geometry={cylinderGeo}
                material={robotMaterial.blueBaseMaterial}
                // 接收阴影
                receiveShadow={true}
                castShadow={true}
            />
            {/** 圆盖 */}
            <mesh
                geometry={cylinderGeo}
                material={robotMaterial.blueBaseMaterial}
                // 接收阴影
                receiveShadow={true}
                castShadow={true}
            />

            {/* 顶部描边 */}
            <mesh geometry={topRingGeo} material={robotMaterial.yellowMaterial} />
        </group>
    );
});

export default CircleBase;
