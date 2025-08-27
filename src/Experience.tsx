/* eslint-disable react-hooks/exhaustive-deps */
import { Canvas } from '@react-three/fiber';
import { useState, useRef, useEffect } from 'react';

import gsap from 'gsap';
import * as THREE from 'three';
import { HeightFog } from './components/canvas/HeightFog';
import { worlds } from './utils/worlds';
import { EnvEXRLoader } from './components/canvas/EnvEXRLoader';
import { SceneContent } from './components/canvas/SceneContent';
import { Overlay } from './components/ui/Overlay';
import { MouseGroupMover } from './components/canvas/MouseGroupMover';

const Experience = () => {
    // Current world index
    const [currentWorld, setCurrentWorld] = useState(0);

    // Track animation state
    const [isAnimating, setIsAnimating] = useState(false);
    const [isLeftDirection, setIsLeftDirection] = useState(false);

    // Refs to models and UI elements
    const groupRef = useRef<THREE.Group | null>(null);
    const modelsRef = useRef<(THREE.Group | null)[]>([]);
    const titleRef = useRef<HTMLHeadingElement>(null);
    const overlayRef = useRef<HTMLDivElement>(null);
    const lightRef = useRef<THREE.DirectionalLight>(null);

    // Reactive fog/light colors
    const [fogColor, setFogColor] = useState(worlds[currentWorld].fogColor);
    const [fogHighlight, setFogHighlight] = useState<THREE.Color>(new THREE.Color(worlds[currentWorld].lightColor));

    const [progress, setProgress] = useState(0);

    /**
     * Animate transition between worlds
     */
    const animateTransition = (from: THREE.Group, to: THREE.Group, toLeft: boolean) => {
        if (!from || !to) return;
        to.visible = true;

        // Outgoing model animation
        gsap.to(from.rotation, { x: toLeft ? Math.PI : -Math.PI, duration: 2, ease: 'back.inOut' });
        gsap.to(from.position, {
            y: -6,
            z: -4,
            x: -4,
            duration: 2,
            ease: 'back.inOut',
            onComplete: () => { from.visible = false },
        });

        // Incoming model animation
        gsap.fromTo(
            to.rotation,
            { x: toLeft ? -Math.PI : Math.PI },
            { x: 0, duration: 2, ease: 'back.inOut' }
        );
        gsap.fromTo(to.position,
            { y: -5, z: -4, x: -4 },
            { y: 1, x: 0, z: 0, duration: 2, ease: 'back.inOut', onComplete: () => setIsAnimating(false) }
        );

        // Fog overlay color transition
        gsap.to(overlayRef.current, {
            '--color': worlds[currentWorld].fogColor,
            duration: 2,
            ease: 'power2.inOut',
            onUpdate: () => {
                setFogColor(overlayRef.current?.style.getPropertyValue('--color') || fogColor);
            }
        });

        // Light color transition
        if (lightRef.current) {
            gsap.to(lightRef.current.color, {
                duration: 2,
                ease: 'power2.inOut',
                ...new THREE.Color(worlds[currentWorld].lightColor),
                onUpdate: () => {
                    setFogHighlight(lightRef.current?.color ?? new THREE.Color(worlds[currentWorld].lightColor));
                }
            });
        }
    };

    // Auto-next timer and progress updater
    useEffect(() => {
        // Removed unused intervalId
        let progressId: ReturnType<typeof setTimeout>;
        const startTime = Date.now();
        const duration = 15000; // 15 seconds

        // Progress updater
        function updateProgress() {
            const elapsed = Date.now() - startTime;
            const percent = Math.min(100, (elapsed / duration) * 100);
            setProgress(percent);
            if (percent < 100) {
                progressId = setTimeout(updateProgress, 100);
            }
        }
        updateProgress();

        // Auto-next
        const timeoutId = setTimeout(() => {
            nextWorld();
        }, duration);

        return () => {
            clearTimeout(timeoutId);
            clearTimeout(progressId);
        };
    }, [currentWorld]);

    /**
     * Run transition when world index changes
     */
    useEffect(() => {
        const prevIndex = (isLeftDirection ? (currentWorld + 1) : (currentWorld - 1 + worlds.length)) % worlds.length;
        animateTransition(modelsRef.current[prevIndex]!, modelsRef.current[currentWorld]!, isLeftDirection);

        // Title fade in
        if (titleRef.current) {
            gsap.fromTo(titleRef.current,
                { opacity: 0, y: 40 },
                { opacity: 1, y: 0, duration: 0.6, ease: 'power2.out' }
            );
        }
    }, [currentWorld, isLeftDirection]);

    /**
     * Handlers for navigation
     */
    const nextWorld = () => {
        if (isAnimating) return;
        setIsAnimating(true);
        setCurrentWorld((currentWorld + 1) % worlds.length);
        setIsLeftDirection(false);
    };

    const prevWorld = () => {
        if (isAnimating) return;
        setIsAnimating(true);
        setCurrentWorld((currentWorld - 1 + worlds.length) % worlds.length);
        setIsLeftDirection(true);
    };

    return (
        <>
            <Canvas camera={{ far: 500, near: 0.1, fov: 20, position: [41, 35, 41], rotation: [-0.685, 0.659, 0.464] }}>
                <ambientLight ref={lightRef} color={fogHighlight} intensity={0.5} />
                <EnvEXRLoader />

                <HeightFog color={fogColor} colorLight={fogHighlight} density={.45} height={0.35} />

                <SceneContent
                    ref={groupRef}
                    modelsRef={modelsRef}
                    currentWorld={currentWorld}
                    fogHighlight={fogHighlight}
                />

                <MouseGroupMover groupRef={groupRef} />
            </Canvas>
            <Overlay
                overlayRef={overlayRef}
                titleRef={titleRef}
                currentWorld={currentWorld}
                progress={progress}
                onPrev={prevWorld}
                onNext={nextWorld}
            />
        </>
    );
};

export default Experience;
