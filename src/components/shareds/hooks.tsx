import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { LoadingManager } from 'three';
import URDFLoader, { type URDFRobot } from 'urdf-loader';

export const cacheURDFMap = new Map<string, URDFRobot>();

export const useURDFLoader = (url?: string, onMounted?: (robot: URDFRobot) => void) => {
    const robotRef = useRef<URDFRobot>(null);
    const [initialized, setInitialized] = useState(false);
    const onMountedRef = useRef(onMounted);
    onMountedRef.current = onMounted;

    const handleLoaded = useCallback(() => {
        onMountedRef.current?.(robotRef.current!);
        setInitialized(true);
    }, []);

    const loaderRef = useRef(new URDFLoader(new LoadingManager(handleLoaded)));

    useEffect(() => {
        setInitialized(false);
        if (url) {

            const robot = cacheURDFMap.get(url);
            if (!robot) {
                loaderRef.current.load(url, (robot) => {
                    robotRef.current = robot;
                    cacheURDFMap.set(url, robotRef.current);
                });
            } else {
                robotRef.current = robot;
                setInitialized(true);
            }
        }
    }, [url]);

    return useMemo(() => {
        return {
            url,
            initialized,
            robot: initialized && url ? robotRef.current : null,
        };
    }, [initialized, url]);
};
