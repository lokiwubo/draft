import * as THREE from 'three';
export const robotMaterial = {
    // 黑色塑料反光材质
    blackPlastic: new THREE.MeshLambertMaterial({
        color: 0x000000,
        emissive: 0x000000,
        reflectivity: 0.5,
    }),
    // 金属材质
    metal: new THREE.MeshStandardMaterial({
        color: 0x8a8a8a,
        metalness: 1.0,
        roughness: 0.2,
    }),
    // 玻璃材质
    glass: new THREE.MeshPhongMaterial({
        color: 0xffffff,
        specular: 0xffffff,
        shininess: 100,
        transparent: true,
        opacity: 0.5,
    }),
    // 灰白色金属质感的塑料材质
    grayMetalPlastic: new THREE.MeshPhysicalMaterial({
        color: 0xe3e3e3,
        metalness: 1.0,
        roughness: 0.5,
        clearcoat: 1.0,
        clearcoatRoughness: 0.03,
    }),
    // 蓝色底座材质
    blueBaseMaterial: new THREE.MeshLambertMaterial({
        color: 0x0000ff,
        emissive: 0x0000ff,
        reflectivity: 0.5,
    }),
    // 黄色材质
    yellowMaterial: new THREE.MeshLambertMaterial({
        color: 0xffff00,
        emissive: 0xffff00,
        reflectivity: 0.5,
    }),
};

export const isJointList = <T extends NonNullable<BaseMaterial[keyof BaseMaterial]>>(
    value: T,
): value is T extends {
    jointNames: string[];
}
    ? T
    : never => {
    return 'jointNames' in value;
};

type RobotMaterialMap = typeof robotMaterial;
type BaseMaterial = Partial<{
    [K in keyof RobotMaterialMap]: {
        jointNames: string[];
    };
}> & {
    other: RobotMaterialMap[keyof RobotMaterialMap];
};
export interface RobotInfo {
    id: string;
    name: string;
    urdfUrl: string;
    material: BaseMaterial;
}

const URDF_BASE =
    'https://openloong-apps-dev-public.obs.cn-east-3.myhuaweicloud.com/data-collector-web-assets/robot/urdfs';

const createMaterial = <T extends BaseMaterial>(material: T): T => {
    return material;
};

export const DEFAULT_ROBOTS: RobotInfo[] = [
    {
        id: 'h1',
        name: 'H1 机器人',
        urdfUrl: `${URDF_BASE}/GR2/GR2v2.1.1.urdf`,
        material: createMaterial({
            other: robotMaterial['grayMetalPlastic'],
            blackPlastic: {
                jointNames: [
                    'left_wrist_pitch_joint',
                    'right_wrist_roll_joint',
                    'head_pitch_joint',
                    'right_ankle_pitch_joint',
                    'left_ankle_pitch_joint',
                ],
            },
        }),
    },
    {
        id: 'a2d',
        name: 'A2D 机器人',
        urdfUrl: `${URDF_BASE}/A2D/A2D.urdf`,
        material: createMaterial({
            other: robotMaterial['blackPlastic'],
            metal: {
                jointNames: [],
            },
        }),
    },

    {
        id: 'g1',
        name: 'G1 机器人',
        urdfUrl: `${URDF_BASE}/R1/urdf/r1_v2_1_0.urdf`,
        material: createMaterial({
            other: robotMaterial['blackPlastic'],
            metal: {
                jointNames: [],
            },
        }),
    },
    {
        id: 'x1',
        name: 'X1 机器人',
        urdfUrl: `${URDF_BASE}/K4Pro/biped_s49.urdf`,
        material: createMaterial({
            other: robotMaterial['blackPlastic'],
            metal: {
                jointNames: [],
            },
        }),
    },
    // {
    //   id: 't1',
    //   name: 'T1 机器人',
    //   urdfUrl: `${URDF_BASE}/K4ProLB/urdf_arm.urdf`,
    // },
];
