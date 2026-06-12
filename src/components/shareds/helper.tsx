import type { RobotInfo } from '@/components/shareds/robot';
import { Group, Tween } from '@tweenjs/tween.js';
import { isObject } from 'lodash-es';
import type { Mesh } from 'three';
import type { URDFJoint, URDFRobot } from 'urdf-loader';

export const isMesh = (obj: unknown): obj is Mesh => {
    return isObject(obj) && 'type' in obj && obj['type'] === 'Mesh';
};

export const isJoint = (obj: unknown): obj is URDFJoint => {
    return isObject(obj) && 'type' in obj && obj['type'] === 'joint';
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
export const createTween = (animates: NonNullable<RobotInfo['animate']>) => {
    /**
     * @param {object}
     */
    return (robot: URDFRobot) => {
        const group = new Group();
        return filterNonNullish(
            animates.map((config) => {
                const { findPart, filedKey, timeLine, onUpdate } = config;
                const partNode = findPart(robot);
                if (!partNode || typeof partNode !== 'object') {
                    console.warn('findPart 没有正确返回');
                    return;
                }
                if (!Object.prototype.hasOwnProperty.call(partNode, filedKey)) {
                    console.warn('filedKey 不在对象上');
                    return;
                }
                /**开始时候的值 */
                const _startValue = 0 as number;
                /**结束时候的时间 */
                const maxTime = timeLine.reduce(
                    (max, item) => Math.max(max, item.end.time ?? 0),
                    0,
                );
                // 按照时间排序，确保动画按照顺序执行
                const sortedTimeline = [...timeLine].sort((a, b) => a.start.time - b.start.time);
                /**创建动画 */
                const animateFrames = filterNonNullish(
                    sortedTimeline.map((item, index) => {
                        const preItem = sortedTimeline[index - 1];
                        const createCureTween = () => {
                            const startValue =
                                typeof item.start.value === 'number'
                                    ? item.start.value
                                    : _startValue;
                            const endValue =
                                typeof item.end.value === 'number' ? item.end.value : _startValue;
                            const duration = (item.end.time ?? maxTime) - item.start.time;
                            const draftValue = { value: startValue };
                            // 直接执行动画
                            const draft = new Tween(draftValue);
                            draft
                                .to({ value: endValue }, duration)
                                .easing()
                                .onUpdate(() => {
                                    onUpdate?.(partNode, draftValue.value, robot); // 更新动画值
                                    // 更新动画值
                                });
                            return draft;
                        };
                        // 动画执行耗时
                        if (index == 0) {
                            return createCureTween().delay(item.start.time);
                        } else {
                            if (preItem) {
                                return createCureTween().delay(
                                    (preItem!.end.time ?? item.start.time) - item.start.time,
                                );
                            }
                        }
                    }),
                );
                const firstKeyframe = new Tween(
                    {
                        value: _startValue,
                    },
                    group,
                );
                firstKeyframe.chain(...animateFrames);
                return firstKeyframe;
            }),
        );
    };
};
