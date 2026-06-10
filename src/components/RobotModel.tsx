import { isJointList, robotMaterial } from '@/components/_shareds';
import { BASE_HEIGHT } from '@/components/constant';
import { useRobotStore } from '@/models/useRobotStore';
import { useFrame } from '@react-three/fiber';
import isObject from 'lodash-es/isObject';
import { useCallback, useLayoutEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { LoadingManager } from 'three';
import URDFLoader, { type URDFRobot } from 'urdf-loader';

export const isMesh = (obj: unknown): obj is THREE.Mesh => {
    return isObject(obj) && 'type' in obj && obj['type'] === 'Mesh';
};
/**
 * 加载 URDF 模型并自动对齐底部到光环位置
 * - 每次切换机器人时完全重新加载和对齐
 */
export default function RobotModel() {
    const [robot, setRobot] = useState<THREE.Object3D | null>(null);
    const groupRef = useRef<THREE.Group>(null);
    const alignRafRef = useRef(0);
    const { currentIndex, robots, setLoadingState, setError } = useRobotStore();
    const currentRobot = robots[currentIndex];
    const robotRef = useRef<URDFRobot>(null);

    const handleLoaded = useCallback(() => {
        if (robotRef.current) {
            const newObject = new THREE.Object3D();
            robotRef.current.rotation.set(-Math.PI / 2, 0, Math.PI / 2);
            robotRef.current?.traverse((child) => {
                if (isMesh(child) && currentRobot) {
                    // 赋予通用材质
                    child.material = currentRobot.material.other!;
                }
            });
            Object.entries(currentRobot?.material ?? {}).forEach(
                ([materialName, materialValue]) => {
                    const material = robotMaterial[materialName as keyof typeof robotMaterial];
                    if (isJointList(materialValue)) {
                        materialValue['jointNames'].forEach((jointName) => {
                            robotRef.current?.getObjectByName(jointName)?.traverse((child) => {
                                if (isMesh(child)) {
                                    child.material = material;
                                }
                            });
                        });
                    }
                },
            );
            robotRef.current.updateMatrixWorld(true);
            newObject.add(robotRef.current);
            const boxContainer = new THREE.Box3();
            boxContainer.setFromObject(newObject);
            //居中展示
            newObject.position.y -= boxContainer.min.y - BASE_HEIGHT;
            newObject.position.x -= (boxContainer.min.x + boxContainer.max.x) / 2;
            newObject.position.z -= (boxContainer.min.z + boxContainer.max.z) / 2;

            setRobot(newObject);
            setLoadingState('success');
        }
    }, [currentRobot, setLoadingState]);

    const loaderRef = useRef(new URDFLoader(new LoadingManager(handleLoaded))); // 用于存储 URDFLoader 实例

    useLayoutEffect(() => {
        if (!currentRobot) return;
        // 取消上一次加载
        cancelAnimationFrame(alignRafRef.current);
        // 启动新一轮加载
        setLoadingState('loading');
        setRobot(null);
        loaderRef.current.load(
            currentRobot.urdfUrl,
            (loaded) => {
                robotRef.current = loaded;
            },
            undefined,
            (err) => {
                setError(`模型加载失败: ${err instanceof Error ? err.message : String(err)}`);
            },
        );
        return () => {
            cancelAnimationFrame(alignRafRef.current);
        };
    }, [currentRobot, currentIndex, setLoadingState, setError]);

    // 整体缓慢旋转展示
    useFrame((_, delta) => {
        if (groupRef.current && robot) {
            groupRef.current.rotation.y += delta * 0.15;
        }
    });

    if (!robot) return null;
    return (
        <group ref={groupRef}>
            <primitive object={robot} />
        </group>
    );
}
