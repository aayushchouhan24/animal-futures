/* eslint-disable react-hooks/exhaustive-deps */
import { Canvas } from "@react-three/fiber";
import { useState, useRef, useEffect } from "react";

import gsap from "gsap";
import * as THREE from "three";

// Components
import { HeightFog } from "./components/canvas/HeightFog";
import { SceneContent } from "./components/canvas/SceneContent";
import { Overlay } from "./components/ui/Overlay";
import { MouseGroupMover } from "./components/canvas/MouseGroupMover";

// Utils & Hooks
import { worlds } from "./utils/worlds";
import { useAudio } from "./hooks/useAudio";

// Constants
const AUTO_CYCLE_DURATION = 15000; // 15s per world
const PROGRESS_INTERVAL = 100; // ms update step

const Experience = () => {
    /** ---------------------------
     * Audio
     ----------------------------*/
    const worldChange = useAudio("world_change");
    const voiceovers = useAudio([
        "wildlife",
        "techcentric",
        "harmony",
        "carnage",
        "blinkered",
    ]);

    /** ---------------------------
     * State
     ----------------------------*/
    const [currentWorld, setCurrentWorld] = useState(0);
    const [isAnimating, setIsAnimating] = useState(false);
    const [isLeftDirection, setIsLeftDirection] = useState(false);
    const [progress, setProgress] = useState(0);

    // Reactive fog/light colors
    const [fogColor, setFogColor] = useState(worlds[0].fogColor);
    const [fogHighlight, setFogHighlight] = useState<THREE.Color>(
        new THREE.Color(worlds[0].lightColor)
    );

    /** ---------------------------
     * Refs
     ----------------------------*/
    const groupRef = useRef<THREE.Group | null>(null);
    const modelsRef = useRef<(THREE.Group | null)[]>([]);
    const titleRef = useRef<HTMLHeadingElement>(null);
    const overlayRef = useRef<HTMLDivElement>(null);
    const lightRef = useRef<THREE.DirectionalLight>(null);

    /** ---------------------------
     * Helpers
     ----------------------------*/
    const animateTransition = (from: THREE.Group, to: THREE.Group, toLeft: boolean) => {
        if (!from || !to) return;
        to.visible = true;

        // Audio
        worldChange.play();
        voiceovers.play(worlds[currentWorld].id);

        // Outgoing model
        gsap.to(from.rotation, {
            x: toLeft ? Math.PI : -Math.PI,
            duration: 2,
            ease: "back.inOut",
        });
        gsap.to(from.position, {
            y: -6,
            z: -4,
            x: -4,
            duration: 2,
            ease: "back.inOut",
            onComplete: () => { from.visible = false; },
        });

        // Incoming model
        gsap.fromTo(
            to.rotation,
            { x: toLeft ? -Math.PI : Math.PI },
            { x: 0, duration: 2, ease: "back.inOut" }
        );
        gsap.fromTo(
            to.position,
            { y: -5, z: -4, x: -4 },
            {
                y: 1,
                x: 0,
                z: 0,
                duration: 2,
                ease: "back.inOut",
                onComplete: () => setIsAnimating(false),
            }
        );

        // Fog overlay
        gsap.to(overlayRef.current, {
            "--color": worlds[currentWorld].fogColor,
            duration: 2,
            ease: "power2.inOut",
            onUpdate: () => {
                setFogColor(
                    overlayRef.current?.style.getPropertyValue("--color") || fogColor
                );
            },
        });

        // Light
        if (lightRef.current) {
            gsap.to(lightRef.current.color, {
                ...new THREE.Color(worlds[currentWorld].lightColor),
                duration: 2,
                ease: "power2.inOut",
                onUpdate: () => {
                    setFogHighlight(
                        lightRef.current?.color ??
                        new THREE.Color(worlds[currentWorld].lightColor)
                    );
                },
            });
        }
    };

    /** ---------------------------
     * Effects
     ----------------------------*/
    // Transition when world changes
    useEffect(() => {
        const prevIndex = isLeftDirection
            ? (currentWorld + 1) % worlds.length
            : (currentWorld - 1 + worlds.length) % worlds.length;

        animateTransition(
            modelsRef.current[prevIndex]!,
            modelsRef.current[currentWorld]!,
            isLeftDirection
        );

        // Title animation
        if (titleRef.current) {
            gsap.fromTo(
                titleRef.current,
                { opacity: 0, y: 40 },
                { opacity: 1, y: 0, duration: 0.6, ease: "power2.out" }
            );
        }

        setProgress(0);
    }, [currentWorld, isLeftDirection]);

    // Auto cycle worlds
    useEffect(() => {
        const step = 100 / (AUTO_CYCLE_DURATION / PROGRESS_INTERVAL);
        let elapsed = 0;

        const intervalId = setInterval(() => {
            setProgress((prev) => Math.min(prev + step, 100));
            elapsed += PROGRESS_INTERVAL;

            if (elapsed >= AUTO_CYCLE_DURATION) {
                elapsed = 0;
                if (!isAnimating) {
                    setIsAnimating(true);
                    setCurrentWorld((prev) => (prev + 1) % worlds.length);
                    setIsLeftDirection(false);
                }
            }
        }, PROGRESS_INTERVAL);

        return () => clearInterval(intervalId);
    }, [isAnimating, worlds.length]);


    /** ---------------------------
     * Navigation Handlers
     ----------------------------*/
    const nextWorld = () => {
        if (isAnimating) return;
        setIsAnimating(true);
        setIsLeftDirection(false);
        setCurrentWorld((prev) => (prev + 1) % worlds.length);
    };

    const prevWorld = () => {
        if (isAnimating) return;
        setIsAnimating(true);
        setIsLeftDirection(true);
        setCurrentWorld((prev) => (prev - 1 + worlds.length) % worlds.length);
    };

    /** ---------------------------
     * Render
     ----------------------------*/
    return (
        <>
            <Canvas
                camera={{
                    far: 500,
                    near: 0.1,
                    fov: 20,
                    position: [41, 35, 41],
                    rotation: [-0.685, 0.659, 0.464],
                }}
            >
                <ambientLight ref={lightRef} color={fogHighlight} intensity={0.5} />

                <HeightFog
                    color={fogColor}
                    colorLight={fogHighlight}
                    density={0.45}
                    height={0.35}
                />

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
