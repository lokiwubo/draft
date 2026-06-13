import {
    DoubleSide,
    FrontSide,
    MeshBasicMaterial,
    MeshPhongMaterial,
    MeshPhysicalMaterial,
    MeshStandardMaterial,
    RepeatWrapping,
    SRGBColorSpace,
    TextureLoader,
    Vector2,
} from 'three';

//环境光贴图材质
const textureLoader = new TextureLoader();
const clearcoatNormalMap = textureLoader.load( 'textures/normal/Scratched_gold_01_1K_Normal.png' );
const blackMap = textureLoader.load( 'textures/carbon/Carbon.png' );
        blackMap.colorSpace = SRGBColorSpace;
        blackMap.wrapS = RepeatWrapping;
        blackMap.wrapT = RepeatWrapping;
        blackMap.repeat.x = 0.1;
        blackMap.repeat.y = 0.1;

const blackNormalMap = textureLoader.load( 'textures/carbon/Carbon_Normal.png' );
        blackNormalMap.wrapS = RepeatWrapping;
        blackNormalMap.wrapT = RepeatWrapping;
        blackNormalMap.repeat.x = 0.1;
        blackNormalMap.repeat.y = 0.1;

export const robotMaterial = {
    // 黑色塑料反光材质
    blackPlastic: new MeshPhysicalMaterial({
        roughness: 0.01,
        map:blackMap,
    }),
    // 金属材质
    metal: new MeshPhysicalMaterial({
        transmission: 1.0,
        thickness: 2.0,
        normalMap: textureLoader.load(`@/asserts/texture/carbon/carbon-fiber_normal-dx.png`), 
    }),
    // 灰白色金属质感的塑料材质
    grayMetalPlastic: new MeshPhysicalMaterial({
        color: 0xcccccc, // 金属的颜色，可以调整
        roughness: 0.01,
        // metalness: 0.4,
        // emissive: 0xffffff,
        // emissiveIntensity: 0.05,
        side: FrontSide,
        normalMap: blackNormalMap,
	    clearcoatNormalMap: clearcoatNormalMap,
        clearcoatNormalScale: new Vector2( 2.0, - 2.0 )

    }),
    // 蓝色底座材质
    blueBaseMaterial: new MeshPhongMaterial({
        color: 0x11468d,
        side: DoubleSide, // 两面展示
    }),
    blueCircleSideBaseMaterial: new MeshPhongMaterial({
        specular: 0x6ddefd, //高光颜色
        shininess: 10,
        color: 0x11468d,
    }),
    // 黄色材质
    yellowMaterial: new MeshBasicMaterial({
        color: 0x6a5f00,
        reflectivity: 0.5,
    }),
};
