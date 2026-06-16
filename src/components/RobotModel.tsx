import ImageModel from '@/components/ImageModel';
import { isImageRobot, isUrdfRobot } from '@/components/shareds/robot';
import URDFModel from '@/components/URDFModel';
import { useRobotStore } from '@/stores/useRobotStore';
import { Fragment, memo, useCallback } from 'react';

export default memo(function RobotModel() {
    const { currentIndex, robots, setCurrentIndex } = useRobotStore();
    const robot = robots[currentIndex];

    const handleNext = useCallback(() => setCurrentIndex((prev) => prev + 1), [setCurrentIndex]);

    return (
        <Fragment>
            {robot && isUrdfRobot(robot) ? (
                <URDFModel
                    urdfUrl={robot.urdfUrl}
                    robotInfo={robot}
                    onAnimateComplete={handleNext}
                />
            ) : null}
            {robot && isImageRobot(robot) ? (
                <ImageModel url={robot.imageUrl} robotInfo={robot} onAnimateComplete={handleNext} />
            ) : null}
        </Fragment>
    );
});
