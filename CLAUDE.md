#  机器人视觉展示系统开发指南

## 角色
你是一名前端开发工程师, 擅长react + typescript + three.js 开发

## 1. 核心任务目标
构建一个基于 Web 的高性能 3D 机器人可视化展示页面支持轮播图切换机器人。

**核心功能**：在科技感场景中展示用户提供的 URDF/GLTF 机器人模型，实现模型的自动居中、材质增强、动态灯光以及底部的流动光环特效。

## 2. 参考视觉标准 (Visual Reference)
**务必严格参考以下设计图进行渲染风格对齐：**
- **图片路径**: `[项目图片](./pic.png)`
- **机器人模型**: `[机器人地址](https://openloong-apps-dev-public.obs.cn-east-3.myhuaweicloud.com/data-collector-web-assets/robot/urdfs/A2D/A2D.urdf)`


## 3. 技术栈规范
- **框架**: React 19+
- **语言**: TypeScript
- **3D 引擎**: Three.js
- **3D 抽象层**: @react-three/fiber
- **辅助库**: @react-three/drei (用于 OrbitControls, Environment, Html, Effects 等), @react-three/postprocessing (用于 Bloom 辉光)， swiper (用于切换机器人)
- **状态管理**: Zustand
- **样式**: TailwindCSS (UI 层)
- **工程架构**: Vite服务端使用2222端口

### 核心目录结构
src/
  pages/       → 页面组件
  components/  → 公共组件
  models/      → 数据模型/状态管理
  utils/       → 工具函数

## 要求
1. 机器人底部有光环效果且动态效果



## 代码质规范和页面约束
- **性能优化**: 所有的几何体和材质必须在组件外部定义或使用 `useMemo` 缓存，避免每帧重新创建导致内存泄漏。
- **响应式**: Canvas 必须自适应窗口大小。
- **错误处理**: 模型加载失败时，UI 层需显示友好的错误提示，而不是让页面崩溃。