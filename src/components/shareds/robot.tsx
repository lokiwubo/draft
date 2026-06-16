import { isJoint } from '@/components/shareds/helper';
import { robotMaterial } from '@/components/shareds/material';
import type { Exclusive, Merge } from '@/components/shareds/types';
import type { URDFRobot } from 'urdf-loader';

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
/**
 * @typedef {number | 'INIT_VALUE' | "PRE_END_VALUE" | ((params: { startValue: number; initValue: number }) => number)} TimeLineValue
 * @description 动画值 联合类型
 * @property {number} - 直接的数字值。
 * @property {'INIT_VALUE'} - 表示使用初始值。
 * @property {"PRE_END_VALUE"} - 表示前一个结束的值。
 * @property {function} - 一个函数，接收包含 startValue 和 initValue 的对象作为参数，并返回一个数字作为计算结果。
 */
export type TimeLineValue =
    | number
    | 'INIT_VALUE'
    | 'PRE_END_VALUE'
    | ((params: { startValue: number; initValue: number }) => number);

type BaseRobotAnimateConfig = {
    findPartNode: (robot: URDFRobot) => unknown;
    getInitValue: (value: unknown) => unknown; // findPartNode返回对象字段key
    onUpdate?: (partNode: unknown, value: unknown, robot: URDFRobot) => void; // 更新回调
    onComplete?: (
        partNode: unknown,
        params: {
            initValue: number; //initValue是初始值
            value: number; // 当前值
        },
        robot: URDFRobot,
    ) => void; // 完成后回调
    timeLine: {
        start?: {
            time: number;
            value: TimeLineValue;
        }; // 没有值这使用前一个结束时候的值
        end: {
            time: number; // 没有值代表持续到结束
            /**
             * @typedef {Object} EndObject
             *  @property {number} value - 时间
             *  @property {'INIT_VALUE'} value - 表示初始值
             *  @property {Function}  value 函数方法取值;
             */
            value: TimeLineValue;
        };
    }[];
};

type BaseRobotInfo = {
    id: string;
    name: string;
    rotateY?: number;
    material: BaseMaterial;
    /**
     * @description 动画配置
     * @property {BaseRobotAnimateConfig[]}固定动画的节点
     * @property {(object: any) => BaseRobotAnimateConfig[]} 可动态创建动画配置
     */
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    animate?: BaseRobotAnimateConfig[] | ((object: any) => BaseRobotAnimateConfig[]);
};

export type UrdfRobot = BaseRobotInfo & {
    urdfUrl: string;
};

export type ImageRobot = BaseRobotInfo & {
    imageUrl: string;
};
export type RobotInfo = Exclusive<UrdfRobot | ImageRobot>;

/**
 * @description 用来判断是否是UrdfRobot类型
 */
export const isUrdfRobot = (obj: RobotInfo): obj is UrdfRobot => 'urdfUrl' in obj;

export const isImageRobot = (obj: RobotInfo): obj is ImageRobot => 'imageUrl' in obj;

const defineAnimateConfig = function <
    TConfig extends BaseRobotAnimateConfig,
    const U,
    const D extends string | number | undefined | null,
>(
    config: Merge<
        TConfig,
        {
            findPartNode: (robot: URDFRobot) => U | undefined | null;
            getInitValue: (part: U) => D;
            onUpdate?: (partNode: U, value: D, robot: URDFRobot) => void; // 更新回调
            onComplete?: (
                partNode: U,
                params: {
                    initValue: D; //initValue是初始值
                    value: D; // 当前值
                },
                robot: URDFRobot,
            ) => void; // 更新回调
        }
    >,
) {
    return config as BaseRobotAnimateConfig;
};

// 创建旋转动画
export const createRotateYAnimation = (time = 2) => {
    return defineAnimateConfig({
        findPartNode: (robot: URDFRobot) => robot,
        getInitValue: (robot) => robot.rotation.z,
        onUpdate: (partNode, value) => {
            partNode.rotation.z = Number(value ?? partNode.rotation.z);
        },
        onComplete: (partNode, params) => {
            partNode.rotation.z = Number(params.initValue); // 更新旋转角度
        },
        timeLine: [
            {
                start: {
                    time: 0,
                    value: 'INIT_VALUE',
                },
                end: {
                    time: time,
                    value: Math.PI * 1.5,
                },
            },
        ],
    });
};
// 创建关节动画
export const createJointAnimate = (name: string, timeLine: BaseRobotAnimateConfig['timeLine']) => {
    return defineAnimateConfig({
        findPartNode: (robot: URDFRobot) => {
            const nameObject = robot.getObjectByName(name);
            if (isJoint(nameObject)) {
                return nameObject; // 返回关节对象
            }
            return null;
        },
        getInitValue: (join) => join.jointValue?.[0] ?? 0,
        onUpdate: (partNode, value) => {
            partNode.setJointValue(Number(value!));
        },
        timeLine: timeLine,
    });
};

// 创建图片动画
export const createImageAnimation = (time = 2) => {
    return defineAnimateConfig({
        findPartNode: (robot) => robot,
        getInitValue: () => 0,
        timeLine: [
            {
                start: {
                    time: 0,
                    value: 'INIT_VALUE',
                },
                end: {
                    time: time,
                    value: 'INIT_VALUE',
                },
            },
        ],
    });
};
export const DEFAULT_ROBOTS: RobotInfo[] = [
    {
        id: 'PIKA',
        name: 'PIKA',
        imageUrl: `/OPENLOONG-DWheel.png`,
        material: createRobotMaterialConfig({
            default: robotMaterial['imageMaterial'],
        }),
        animate: [createImageAnimation()],
    },
    {
        id: 'g1',
        name: 'G1 机器人',
        urdfUrl: `/urdf/R1/R1.urdf`,
        material: createRobotMaterialConfig({
            default: robotMaterial['grayMetalPlastic'],
            blackPlastic: {
                partNames: ['base_link', 'base_link', 'torso_link3', 'zed_head_link'],
            },
        }),
        animate: [
            createRotateYAnimation(),
            createJointAnimate('torso_joint1', [
                {
                    start: {
                        time: 2,
                        value: 'INIT_VALUE',
                    },
                    end: {
                        time: 2.5,
                        value: 0.7,
                    },
                },
                {
                    end: {
                        time: 3,
                        value: 'INIT_VALUE',
                    },
                },
            ]),
            createJointAnimate('torso_joint2', [
                {
                    start: {
                        time: 2,
                        value: 'INIT_VALUE',
                    },
                    end: {
                        time: 2.5,
                        value: -0.7,
                    },
                },
                {
                    end: {
                        time: 3,
                        value: 'INIT_VALUE',
                    },
                },
            ]),
        ],
    },
    {
        id: 'a2d',
        name: 'A2D 机器人',
        urdfUrl: `/urdf/A2D/A2D.urdf`,
        material: createRobotMaterialConfig({
            default: robotMaterial['grayMetalPlastic'],
            blackPlastic: {
                partNames: ['link-pitch_head', 'link-up-down_body'],
            },
        }),
        animate: [
            createRotateYAnimation(),
            createJointAnimate('joint_lift_body', [
                {
                    start: {
                        time: 2,
                        value: 'INIT_VALUE',
                    },
                    end: {
                        time: 2.5,
                        value: 0.34,
                    },
                },
                {
                    end: {
                        time: 3,
                        value: 'INIT_VALUE',
                    },
                },
            ]),
        ],
    },
    {
        id: 'GR2',
        name: 'GR2',
        urdfUrl: `/urdf/GR2/GR2.urdf`,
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
];
