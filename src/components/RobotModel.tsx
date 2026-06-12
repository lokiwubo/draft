import { BASE_HEIGHT } from '@/components/constant';
import { isMesh } from '@/components/shareds/helper';
import { useURDFLoader } from '@/components/shareds/hooks';
import { robotMaterial } from '@/components/shareds/material';
import { DEFAULT_ROBOTS, isRobotMaterialPartNames } from '@/components/shareds/robot';
import { useRobotStore } from '@/stores/useRobotStore';
import { produce } from 'immer';
import type { Object3D } from 'node_modules/@types/three';
import { useCallback } from 'react';
import * as THREE from 'three';
import type { URDFRobot } from 'urdf-loader';

const findName = (child: Object3D) => {
    let curr: Object3D | null = child;
    while (curr) {
        if (curr.name) {
            return curr;
        }
        curr = curr.parent as Object3D | null;
    }
    return curr;
};

const robotModifyEvent = (robot: URDFRobot, currentIndex: number) => {
    const currentRobot = DEFAULT_ROBOTS[currentIndex];
    // 由于软件不同导致 URDF 坐标系和three 不一致
    // const matrix = new THREE.Matrix4();
    // matrix.makeRotationX(-Math.PI / 2);
    // matrix.makeRotationZ(-Math.PI / 2);
    // robot.applyMatrix4(matrix);
    // robot.updateMatrixWorld(true);
    robot.rotation.set(-Math.PI / 2, 0, -Math.PI / 2);
    robot?.traverse((child) => {
        if (isMesh(child) && currentRobot) {
            // 赋予通用材质
            child.material = currentRobot.material.default;
        }
        child.castShadow = true;
        child.receiveShadow = true;
    });
    Object.entries(currentRobot?.material ?? {}).forEach(([materialName, materialValue]) => {
        const material = robotMaterial[materialName as keyof typeof robotMaterial];
        if (isRobotMaterialPartNames(materialValue)) {
            materialValue['partNames'].forEach((partItem) => {
                const partName = typeof partItem === 'string' ? partItem : partItem.partName;
                robot?.getObjectByName(partName)?.children[0]?.traverse((child) => {
                    if (isMesh(child)) {
                        child.material =
                            typeof partItem === 'string'
                                ? material
                                : produce(material.clone(), partItem.transform);
                    }
                });
            });
        }
    });
    robot.updateMatrixWorld(true);
    const boxContainer = new THREE.Box3();
    boxContainer.setFromObject(robot);
    /**
     * 初始化位置调整居中展示
     * */
    robot.position.y -= boxContainer.min.y - BASE_HEIGHT;
    robot.position.x -= (boxContainer.min.x + boxContainer.max.x) / 2;
    robot.position.z -= (boxContainer.min.z + boxContainer.max.z) / 2;
    /**
     * 根据配置调整位置
     */
    if (currentRobot?.rotateY) {
        robot.rotation.y = currentRobot.rotateY!; // 旋转 Y 轴
    }
};
/**
 * 加载 URDF 模型并自动对齐底部到光环位置
 * - 每次切换机器人时完全重新加载和对齐
 */
export default function RobotModel() {
    const { currentIndex, robots } = useRobotStore();
    const currentRobot = robots[currentIndex];

    const { r
        obot } = useURDFLoader(currentRobot?.urdfUrl, (robot) =>
        robotModifyEvent(robot, currentIndex),
    ); // 用于存储 URDFLoader 实例

    // 整体缓慢旋转展示
    // useFrame((_, delta) => {
    //     if (groupRef.current && robot) {
    //         groupRef.current.rotation.y += delta * 0.15;
    //     }
    // });

    const handleRobotClick = useCallback((e) => {
        // 阻止事件继续向外层传递
        e.stopPropagation();
        const partName = findName(e.object)?.name;
        console.log('点击了机器人的:', partName); // 方便获取关节名称
    }, []);

    if (!robot) return null;
    return <primitive object={robot} onClick={handleRobotClick} />;
}
