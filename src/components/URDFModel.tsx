import { BASE_HEIGHT } from '@/components/constant';
import { createTween, isJoint, isMesh } from '@/components/shareds/helper';
import { useURDFLoader } from '@/components/shareds/hooks';
import { robotMaterial } from '@/components/shareds/material';
import { isRobotMaterialPartNames, type RobotInfo } from '@/components/shareds/robot';
import { computeScatterPositions, sampleRobotVertices } from '@/components/shareds/sampleVertices';
import { useFrame } from '@react-three/fiber';
import { produce } from 'immer';
import type { Object3D } from 'node_modules/@types/three';
import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import type { URDFRobot } from 'urdf-loader';
import RobotParticles from './RobotParticles';

// ---- 顶点查询辅助 ----

const findJointName = (child: Object3D) => {
    let curr: Object3D | null = child;
    while (curr) {
        if (curr.name && isJoint(curr)) {
            return curr;
        }
        curr = curr.parent as Object3D | null;
    }
    return curr;
};

const findMeshName = (child: Object3D) => {
    let curr: Object3D | null = child;
    while (curr) {
        if (isMesh(curr)) {
            curr = curr.parent as Object3D | null;
        }
        if (curr?.name) {
            return curr;
        }
        curr = curr?.parent as Object3D | null;
    }
    return curr;
};

// ---- 机器人加载配置 ----

const robotModifyEvent = (robot: URDFRobot, robotInfo: RobotInfo) => {
    const currentRobot = robotInfo;
    robot.rotation.set(-Math.PI / 2, 0, -Math.PI / 2);
    robot?.traverse((child) => {
        if (isMesh(child) && currentRobot) {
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
    robot.position.y -= boxContainer.min.y - BASE_HEIGHT;
    robot.position.x -= (boxContainer.min.x + boxContainer.max.x) / 2;
    robot.position.z -= (boxContainer.min.z + boxContainer.max.z) / 2;
    if (currentRobot?.rotateY) {
        robot.rotation.y = currentRobot.rotateY!;
    }
};

// ---- 过渡状态类型 ----

interface TransitionState {
    /** 过渡唯一标识 */
    id: number;
    /** 当前阶段 */
    phase: 'dissolve' | 'loading' | 'assemble';
    /** 当前机器人顶点（dissolve 起点） */
    dissolveStart: Float32Array;
    /** 散射位置（dissolve 终点 = assemble 起点） */
    scatterPositions: Float32Array;
    /** 新机器人顶点（assemble 终点），loading 阶段为 null */
    robotBTargets: Float32Array | null;
}

// ---- 组件 ----

export const URDFModel = memo(function URDFModel(props: {
    urdfUrl: string;
    robotInfo: RobotInfo;
    onAnimateComplete?: () => void;
}) {
    const { urdfUrl, robotInfo, onAnimateComplete } = props; // 机器人 URDF 文件路径
    const propsRef = useRef(props);
    propsRef.current = props;

    // ---- 过渡状态 ----
    const [transition, setTransition] = useState<TransitionState | null>(null);
    const transitionIdRef = useRef(0);
    const transitionRef = useRef(transition);
    transitionRef.current = transition;

    // ---- 机器人引用 ----
    const robotRef = useRef<URDFRobot | null>(null);

    // ---- 加载机器人 ----
    const { robot, initialized } = useURDFLoader(urdfUrl, (loadedRobot) =>
        robotModifyEvent(loadedRobot, robotInfo),
    );

    // 保持最新的机器人引用
    useEffect(() => {
        if (robot) robotRef.current = robot;
    }, [robot]);

    // ---- Tween 动画 ----
    const tween = useMemo(() => {
        return robot ? createTween(robotInfo?.animate ?? [])(robot) : null;
    }, [robotInfo, robot]);

    // 动画帧：仅在非过渡期间更新 tween
    useFrame(() => {
        if (initialized && tween && !transitionRef.current) {
            tween.update();
        }
    });

    // Tween 完成 → 启动溶解过渡
    useEffect(() => {
        tween?.onComplete(() => {
            if (transitionRef.current) return; // 已在过渡中
            if (!robotRef.current) return;

            const sourcePositions = sampleRobotVertices(robotRef.current);
            if (sourcePositions.length === 0) {
                // 无顶点可采样，直接切换
                onAnimateComplete?.();
                return;
            }

            const scatterPositions = computeScatterPositions(sourcePositions);

            transitionIdRef.current += 1;
            setTransition({
                id: transitionIdRef.current,
                phase: 'dissolve',
                dissolveStart: sourcePositions,
                scatterPositions,
                robotBTargets: null,
            });
        });
        return () => {
            tween?.dispose();
        };
    }, [tween, onAnimateComplete]);

    // ---- 过渡阶段回调 ----

    // 溶解完成 → 进入 loading 阶段，切换机器人
    const handleDissolveComplete = useCallback(() => {
        setTransition((prev) => {
            if (!prev) return null;
            return { ...prev, phase: 'loading' };
        });
        // 切换索引，触发 useURDFLoader 加载新机器人
        propsRef.current.onAnimateComplete?.();
    }, []);

    // 新机器人加载完毕 → 采样顶点并进入 assemble 阶段
    useEffect(() => {
        if (transition?.phase !== 'loading') return;
        if (!initialized || !robot) return;

        const robotBTargets = sampleRobotVertices(robot);
        if (robotBTargets.length === 0) {
            // 采样失败，直接结束过渡
            setTransition(null);
            return;
        }

        setTransition((prev) => {
            if (!prev) return null;
            return { ...prev, phase: 'assemble', robotBTargets };
        });
    }, [transition?.phase, initialized, robot]);

    // assemble 完成 → 结束过渡
    const handleAssembleComplete = useCallback(() => {
        setTransition(null);
    }, []);

    // ---- 点击事件 ----
    const handleRobotClick = useCallback((e: { stopPropagation: () => void; object: Object3D }) => {
        e.stopPropagation();
        const jointName = findJointName(e.object)?.name;
        const meshName = findMeshName(e.object)?.name;
        console.log('关节Name:', jointName);
        console.log('MeshName:', meshName);
    }, []);

    // ---- 渲染逻辑 ----

    // 是否显示机器人实体（idle 或 dissolve 阶段显示）
    const showRobot = initialized && robot && (!transition || transition.phase === 'dissolve');

    // 当前过渡的唯一 key（用于粒子组件）
    const transitionParticleKey = transition ? `${transition.id}-${transition.phase}` : null;

    if (!initialized && !transition) return null;

    return (
        <>
            {/* 机器人实体 */}
            {showRobot && <primitive object={robot} onClick={handleRobotClick} />}

            {/* 粒子过渡效果 */}
            {transition && transitionParticleKey && (
                <>
                    {transition.phase === 'dissolve' && (
                        <RobotParticles
                            key={`${transition.id}-dissolve`}
                            sourcePositions={transition.dissolveStart}
                            targetPositions={transition.scatterPositions}
                            duration={1.0}
                            phase="dissolve"
                            onComplete={handleDissolveComplete}
                        />
                    )}
                    {transition.phase === 'loading' && (
                        <RobotParticles
                            key={`${transition.id}-loading`}
                            sourcePositions={transition.scatterPositions}
                            targetPositions={transition.scatterPositions}
                            duration={0}
                            phase="loading"
                        />
                    )}
                    {transition.phase === 'assemble' && transition.robotBTargets && (
                        <RobotParticles
                            key={`${transition.id}-assemble`}
                            sourcePositions={transition.scatterPositions}
                            targetPositions={transition.robotBTargets}
                            duration={1.5}
                            phase="assemble"
                            onComplete={handleAssembleComplete}
                        />
                    )}
                </>
            )}
        </>
    );
});
export default URDFModel;
