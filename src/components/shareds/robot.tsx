import { isJoint } from '@/components/shareds/helper';
import { robotMaterial } from '@/components/shareds/material';
import type { Exclusive, Merge } from '@/components/shareds/types';
import type { URDFRobot } from 'urdf-loader';

const URDF_BASE =
    'https://openloong-apps-dev-public.obs.cn-east-3.myhuaweicloud.com/data-collector-web-assets/robot/urdfs';

type RobotMaterialMap = typeof robotMaterial;
export type PartNamesType<K extends keyof RobotMaterialMap = keyof RobotMaterialMap> = {
    partNames: (
        | string
        | {
              partName: string; // 部件名称
              transform: (material: RobotMaterialMap[K]) => RobotMaterialMap[K]; //材质修改
          }
    )[];
};

type BaseMaterial = Partial<{
    [K in keyof RobotMaterialMap]: PartNamesType;
}> & {
    default: RobotMaterialMap[keyof RobotMaterialMap]; // 默认材质
};

/**
 * @description 用来判断是否是PartNamesType类型
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const isRobotMaterialPartNames = (value: any): value is PartNamesType => {
    if (typeof value !== 'object' || !('partNames' in value)) {
        return false;
    }
    return true;
};

/**
 * @description 用来创建机器人不同部位的材质配置
 * @param material
 * @returns
 */
const createRobotMaterialConfig = <T extends BaseMaterial>(material: T): T => {
    return material;
};

type BaseRobotAnimateConfig = {
    findPart: (robot: URDFRobot) => unknown;
    getInitValue: (value: unknown) => unknown; // findPart返回对象字段key
    onUpdate?: (partData: unknown, value: unknown, robot: URDFRobot) => void; // 更新回调
    timeLine: {
        start: {
            time: number;
            value: number | 'INIT_VALUE'; // INIT_VALUE 表示初始值
        };
        end: {
            time?: number; // 没有值代表持续到结束
            value: number | 'INIT_VALUE'; // INIT_VALUE 表示初始值;
        };
    }[];
};
export interface RobotInfo {
    id: string;
    name: string;
    urdfUrl: string;
    material: BaseMaterial;
    rotateY?: number;
    animate?: BaseRobotAnimateConfig[];
}

const defineAnimateConfig = function <
    TConfig extends BaseRobotAnimateConfig,
    const U,
    const D extends string | number | undefined | null,
>(
    config:Merge<
       TConfig,
        {
            findPart: (robot: URDFRobot) => U | undefined | null;
            getInitValue: (part: U) => D, 
            onUpdate?: (partData: U, value: D, robot: URDFRobot) => void; // 更新回调
        }
    > ,
) {
    return config as BaseRobotAnimateConfig
};

// 创建旋转动画
export const createRotateYAnimation = (time = 2) => {
    return defineAnimateConfig({
        findPart: (robot: URDFRobot) => robot,
        getInitValue: (robot)=>robot.rotation.y,
        onUpdate: (partData, value) => {
            partData.rotation.z =Number( value ?? partData.rotation.z)
        },
        timeLine: [
            {
                start: {
                    time: 0,
                    value: 'INIT_VALUE',
                },
                end: {
                    time: time,
                    value: Math.PI*2,
                },
            },
        ],
    });
};
// 创建关节动画
export const createJointAnimate = (name: string) => {
    return defineAnimateConfig({
        findPart: (robot: URDFRobot) => {
            const nameObject = robot.getObjectByName(name);
            if (isJoint(nameObject)) {
                return nameObject; // 返回关节对象
            }
            return null;
        },
        getInitValue: (join)=>join.jointValue[0],
        onUpdate: (partData, value) => {
            partData.setJointValue(Number(value!));
        },
        timeLine: [
            {
                start: {
                    time: 0,
                    value: 0,
                },
                end: {
                    time: 0.2,
                    value: 1,
                },
            },
        ],
    });
};

export const DEFAULT_ROBOTS: RobotInfo[] = [
    {
        id: 'g1',
        name: 'G1 机器人',
        urdfUrl: `${URDF_BASE}/R1/urdf/r1_v2_1_0.urdf`,
        material: createRobotMaterialConfig({
            default: robotMaterial['grayMetalPlastic'],
            blackPlastic: {
                partNames: ['base_link', 'base_link'],
            },
        }),
        animate: [createRotateYAnimation()],
    },
    {
        id: 'a2d',
        name: 'A2D 机器人',
        urdfUrl:  `${URDF_BASE}/A2D/A2D.urdf`,
        material: createRobotMaterialConfig({
            default: robotMaterial['grayMetalPlastic'],
            blackPlastic: {
                partNames: ['link-pitch_head', 'link-up-down_body'],
            },
        }),
        animate: [createRotateYAnimation()],
    },
    {
        id: 'GR2',
        name: 'GR2',
        urdfUrl:  `${URDF_BASE}/GR2/GR2.urdf`,
        material: createRobotMaterialConfig({
            default: robotMaterial['grayMetalPlastic'],
            blackPlastic: {
                partNames: [
                    'left_thigh_pitch_link',
                    'right_thigh_pitch_link',
                    'left_wrist_pitch_joint',
                    'right_wrist_roll_joint',
                    'head_pitch_joint',
                    'left_ankle_pitch_joint',
                    'right_ankle_pitch_joint',
                    'left_upper_arm_pitch_link',
                    'right_upper_arm_pitch_link',
                    'left_end_effector_link',
                    'right_end_effector_link',
                ],
            },
        }),
        animate: [createRotateYAnimation()],
    },

    {
        id: 'x1',
        name: 'X1 机器人',
        urdfUrl: `${URDF_BASE}/K4Pro/biped_s49.urdf`,
        material: createRobotMaterialConfig({
            default: robotMaterial['blackPlastic'],
            metal: {
                partNames: [],
            },
        }),
        animate: [createRotateYAnimation()],
    },
];
