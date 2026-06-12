import {
    DoubleSide,
    FrontSide,
    MeshBasicMaterial,
    MeshPhongMaterial,
    MeshPhysicalMaterial,
    MeshStandardMaterial,
    TextureLoader,
} from 'three';

//环境光贴图材质
const textureLoader = new TextureLoader();
export const robotMaterial = {
    // 黑色塑料反光材质
    blackPlastic: new MeshStandardMaterial({
        color: 0x000000,
        emissive: 0xffffff,
        emissiveIntensity: 0.05,
        normalMap: textureLoader.load(`@/asserts/texture/carbon/carbon-fiber_normal-dx.png`), // 法线贴图：增加编织纹理的凹凸感
        roughnessMap: textureLoader.load(`@/asserts/texture/carbon/carbon-fiber_roughness.png`), // 粗糙度贴图：让高光分布更自然
        aoMap: textureLoader.load(`@/asserts/texture/carbon/carbon-fiber_ao.png`),
    }),
    // 金属材质
    metal: new MeshPhysicalMaterial({
        transmission: 1.0,
        thickness: 2.0,
    }),
    // 灰白色金属质感的塑料材质
    grayMetalPlastic: new MeshStandardMaterial({
        color: 0xafafaf, // 金属的颜色，可以调整
        metalness: 0.4,
        roughness: 0.3,
        emissive: 0xffffff,
        emissiveIntensity: 0.05,
        side: FrontSide,
        transparent: false,
        opacity: 1.0,
    }),
    // 蓝色底座材质
    blueBaseMaterial: new MeshStandardMaterial({
        color: 0x11468d,
        side: DoubleSide, // 两面展示
    }),
    blueCircleSideBaseMaterial: new MeshPhongMaterial({
        specular: 0x6ddefd, //高光颜色
        shininess: 30,
        color: 0x11468d,
    }),
    // 黄色材质
    yellowMaterial: new MeshBasicMaterial({
        color: 0x6a5f00,
        reflectivity: 0.5,
    }),
};
