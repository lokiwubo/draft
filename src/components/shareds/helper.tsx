import type { RobotInfo, TimeLineValue } from '@/components/shareds/robot';
import { Group, Tween } from '@tweenjs/tween.js';
import { isObject } from 'lodash-es';
import type { Mesh } from 'three';
import type { URDFJoint } from 'urdf-loader';

export const isMesh = (obj: unknown): obj is Mesh => {
    return isObject(obj) && 'type' in obj && obj['type'] === 'Mesh';
};

export const isJoint = (obj: unknown): obj is URDFJoint => {
    return isObject(obj) && 'isURDFJoint' in obj && Boolean(obj.isURDFJoint);
};

/**
 * @description 过滤数组里的空值
 * @param {any[]} arr
 * @returns
 */
export function filterNonNullish<T>(arr: (T | null | undefined)[]): T[] {
    return arr.filter((e) => e != null) as T[];
}

/**
 * 根据配置创建动画
 * @param config
 */
export const createTween = (animateUnion: NonNullable<RobotInfo['animate']>) => {
    /**
     * @param {object}
     */
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    return (robot: any) => {
        const group = new Group();
        /** 记录每条动画链的最后一个 tween，用于 onComplete 回调 */
        const tweensList: Tween<{ value: number }>[] = [];
        /** 保存每个 config 的 onComplete 回调，避免被外层 onComplete 覆盖 */
        const configCompleteCallbacks = new Map<Tween<{ value: number }>, () => void>();
        const animates = typeof animateUnion === 'function' ? animateUnion(robot) : animateUnion; // 动画配置数组
        const groups = filterNonNullish(
            animates.map((config) => {
                const { findPartNode, getInitValue, timeLine, onUpdate, onComplete } = config;
                const partNode = findPartNode(robot);
                if (!partNode || typeof partNode !== 'object') {
                    console.warn('findPartNode 没有正确返回');
                    return;
                }
                /**开始时候的值 */
                const _startValue = getInitValue(partNode) as number;
                /**结束时候的时间 */
                const maxTime = timeLine.reduce(
                    (max, item) => Math.max(max, item.end.time ?? 0),
                    0,
                );
                // 一个任务时间线数组
                const taskTimeLine = timeLine.reduce(
                    (acc, item) => {
                        const lastElement = acc.at(-1);
                        const presetValue = {
                            INIT_VALUE: _startValue,
                            PRE_END_VALUE: lastElement?.end?.value ?? _startValue,
                        } as const;
                        const getValue = (value: TimeLineValue, defaultStartValue: number) => {
                            if (typeof value === 'number') {
                                return value;
                            }
                            if (typeof value === 'function') {
                                return value({
                                    startValue: defaultStartValue,
                                    initValue: presetValue['INIT_VALUE'],
                                }); // 动画函数
                            }
                            return presetValue[value];
                        };
                        const start = {
                            time: item.start?.time ?? lastElement?.end.time ?? 0,
                            value: getValue(
                                item.start?.value ?? presetValue['PRE_END_VALUE'],
                                presetValue['PRE_END_VALUE'],
                            ),
                        };
                        const end = {
                            time: item.end.time ?? maxTime,
                            value: getValue(item.end.value, start.value),
                        };
                        const timeItem = {
                            start,
                            end,
                        };

                        return acc.concat(timeItem);
                    },
                    [] as {
                        start: {
                            time: number;
                            value: number;
                        };
                        end: {
                            time: number;
                            value: number;
                        };
                    }[],
                );
                const _endValue = taskTimeLine.at(-1)?.end.value;
                /**创建动画 */
                const animateFrames = filterNonNullish(
                    timeLine.map((item, index) => {
                        const curTimeLine = taskTimeLine[index]!;
                        const preTimeLine = taskTimeLine[index - 1];
                        const start = curTimeLine.start; // 开始时间
                        const startValue = start?.value;
                        const endValue = curTimeLine.end.value; // 结束值
                        const createCureTween = () => {
                            const duration = (item.end.time - start.time) * 1000; // 动画持续时间
                            const commonValue = { value: startValue }; // 通用结构数据
                            // 直接执行动画
                            const draft = new Tween(commonValue, group);
                            draft
                                .to({ value: endValue }, duration)
                                .easing()
                                .onUpdate((data) => {
                                    onUpdate?.(partNode, data.value, robot); // 更新动画值
                                });
                            return draft;
                        };
                        // 动画执行耗时（delay 单位统一用毫秒）
                        if (index == 0) {
                            return createCureTween().delay(start?.time * 1000);
                        } else {
                            if (preTimeLine) {
                                return createCureTween().delay(
                                    (preTimeLine.end.time - start?.time) * 1000,
                                );
                            }
                        }
                    }),
                );
                // 将所有需要 update 的 tween 加入 group 统一管理
                const firstKeyframe = new Tween({ value: _startValue }, group).start();
                // 串行 chain：firstKeyframe → animateFrames[0] → animateFrames[1] → ...
                if (animateFrames.length > 0) {
                    for (let i = 0; i < animateFrames.length - 1; i++) {
                        animateFrames[i]!.chain(animateFrames[i + 1]!);
                    }
                    firstKeyframe.chain(animateFrames[0]!);
                    // 记录链尾 —— 最后一个 animateFrame 才是真正执行完毕的 tween
                    tweensList.push(animateFrames[animateFrames.length - 1]!);
                } else {
                    // 没有动画帧，firstKeyframe 本身就是唯一的 tween
                    tweensList.push(firstKeyframe);
                }
                const last = tweensList.at(-1)!; // 最后一个 tween
                // 保存 config 回调到 Map，避免被外层 onComplete 覆盖
                configCompleteCallbacks.set(last, () => {
                    if (onComplete) {
                        onComplete(
                            partNode,
                            {
                                initValue: _startValue,
                                value: _endValue!, // 最后一个 tween 的值
                            },
                            robot,
                        ); // 更新动画值
                    }
                });
                // 设置初始 onComplete
                last.onComplete(() => {
                    configCompleteCallbacks.get(last)?.();
                });
                return firstKeyframe;
            }),
        ).flat();

        return {
            update: () => group.update(),
            start: () => groups.forEach((group) => group.start()),
            stop: () => groups.forEach((group) => group.stop()),
            pause: () => groups.forEach((group) => group.pause()),
            resume: () => groups.forEach((group) => group.resume()),
            dispose: () => {
                groups.forEach((group) => {
                    group.stop(); // 停止动画
                    group.remove(); // 移除所有动画
                });
            },
            onComplete: async (callback: () => void) => {
                const totalTasks = tweensList.length;
                if (totalTasks === 0) {
                    callback();
                    return;
                }
                let completedTasks = 0;
                tweensList.forEach((tween) => {
                    const configCb = configCompleteCallbacks.get(tween);
                    tween.onComplete(() => {
                        configCb?.(); // 先触发 config 级别的 onComplete
                        completedTasks++;
                        if (completedTasks === totalTasks) {
                            callback();
                        }
                    });
                });
            }, // 动画完成回调
        };
    };
};
