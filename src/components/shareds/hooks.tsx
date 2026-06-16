import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { LoadingManager } from 'three';
import URDFLoader, { type URDFRobot } from 'urdf-loader';

export const cacheURDFMap = new Map<string, URDFRobot>();

export const useURDFLoader = (url?: string, onMounted?: (robot: URDFRobot) => void) => {
    const onMountedRef = useRef(onMounted);
    const robotRef = useRef<URDFRobot>(null);
    const [initialized, setInitialized] = useState(false);
    const [robotUrl, setRobotUrl] = useState(url);

    onMountedRef.current = onMounted;

    const handleLoaded = useCallback(() => {
        onMountedRef.current?.(robotRef.current!);
        setInitialized(true);
    }, []);

    const loaderRef = useRef(new URDFLoader(new LoadingManager(handleLoaded)));

    useEffect(() => {
        setInitialized(false);
        setRobotUrl(url);
        robotRef.current = null;
    }, [url]);

    useEffect(() => {
        if (robotUrl) {
            const cached = cacheURDFMap.get(robotUrl);
            if (!cached) {
                loaderRef.current.load(robotUrl, (robot) => {
                    robotRef.current = robot;
                    cacheURDFMap.set(robotUrl, robot);
                });
            } else {
                robotRef.current = cached;
                setInitialized(true);
            }
        }
    }, [robotUrl]);

    return useMemo(() => {
        return {
            url: robotUrl,
            initialized,
            robot: robotRef.current,
        };
    }, [initialized, robotUrl]);
};
