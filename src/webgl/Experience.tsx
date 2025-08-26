/* eslint-disable react-hooks/exhaustive-deps */
import { Canvas, useThree } from '@react-three/fiber';
import { Html } from '@react-three/drei/web/Html';
import { useState, useRef, useEffect } from 'react';

import gsap from 'gsap';
import * as THREE from 'three';
import { HeightFog } from './HeightFog';
import { Model } from './Model';
import { createPortal } from 'react-dom';
import { Landing } from './Landing';
import { EXRLoader } from 'three-stdlib';
import Button from '../components/Button';
import Progress from './Progress';
import { worlds } from '../utils/worlds';


function EnvEXRLoader() {
    const { scene } = useThree();
    useEffect(() => {
        const loader = new EXRLoader();
        loader.load('/env.exr', (texture) => {
            texture.mapping = THREE.EquirectangularReflectionMapping;
            scene.environment = texture;
        });
    }, [scene]);
    return null;
}

const Experience = () => {
    // Current world index
    const [currentWorld, setCurrentWorld] = useState(0);

    // Track animation state
    const [isAnimating, setIsAnimating] = useState(false);
    const [isLeftDirection, setIsLeftDirection] = useState(false);

    // Refs to models and UI elements
    const modelsRef = useRef<(THREE.Group | null)[]>([]);
    const titleRef = useRef<HTMLHeadingElement>(null);
    const overlayRef = useRef<HTMLDivElement>(null);
    const lightRef = useRef<THREE.DirectionalLight>(null);

    // Reactive fog/light colors
    const [fogColor, setFogColor] = useState(worlds[currentWorld].fogColor);
    const [fogHighlight, setFogHighlight] = useState(new THREE.Color(worlds[currentWorld].lightColor));

    const [progress, setProgress] = useState(0);

    /**
     * Animate transition between worlds
     */
    const animateTransition = (from: THREE.Group, to: THREE.Group, toLeft: boolean) => {
        if (!from || !to) return;
        to.visible = true;

        // Outgoing model animation
        gsap.to(from.rotation, { x: toLeft ? -Math.PI : Math.PI, duration: 2, ease: 'back.inOut' });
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
            { x: toLeft ? Math.PI : -Math.PI },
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
        <Canvas camera={{ far: 500, near: 0.1, fov: 20, position: [41, 35, 41], rotation: [-0.685, 0.659, 0.464] }}>
            {/* Directional key light */}

            <EnvEXRLoader />

            {/* Fog system */}
            <HeightFog color={fogColor} colorLight={fogHighlight} density={0.1} height={0.1} />

            {/* Ground plane */}
            <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -3, 0]}>
                <planeGeometry args={[1000, 1000]} />
                <meshBasicMaterial color={fogHighlight} />
            </mesh>

            {/* Landing model (always visible) */}
            <Landing meshColor={fogHighlight} />

            {/* World models (toggle visibility) */}
            {worlds.map(({ src }, i) =>
                <Model
                    key={i}
                    playAnimation={i === currentWorld}
                    name={src}
                    position={[0, 1, 0]}
                    ref={(el: THREE.Group) => (modelsRef.current[i] = el)}
                    visible={i === 0}
                />
            )}

            {/* UI Overlay */}
            <Html>
                {createPortal(
                    <div className="fixed inset-0 flex flex-col items-center text-white font-wilberforce">

                        <nav className='absolute left-0 top-0 flex w-full justify-between p-8'>
                            <a className='flex w-fit items-center gap-1' href="https://www.rspca.org.uk/whatwedo/latest/animalfutures" target="_blank" rel="noopener" >
                                <svg className="h-11 shrink-0" viewBox="0 0 118 40" xmlns="http://www.w3.org/2000/svg">
                                    <path d="M85.2207 15.1002C85.2207 12.2758 84.9369 10.5333 84.4671 9.52322C84.0582 8.64404 83.5087 8.31964 82.8827 8.31958C81.3221 8.31958 79.9291 9.92477 79.9291 20.0002C79.9291 30.0756 81.3221 31.681 82.8827 31.681C83.4381 31.681 84.0017 31.4228 84.4234 30.6188C84.9087 29.6943 85.2129 28.0828 85.2207 24.6376C85.2207 24.5921 85.2207 24.2799 85.2207 24.2338H93.8C93.8 24.5505 93.8 24.7369 93.8 25.0458C93.8 35.5091 89.6568 40 82.7371 40C78.1539 40 70.946 38.3402 70.946 20.1922C70.946 4.5651 76.5466 0.000421314 82.7371 0.000421314C89.3708 0.000421314 93.8 4.84818 93.8 14.2193C93.8 14.5285 93.8 14.7836 93.8 15.1002L85.2207 15.1002ZM69.3569 13.8872C69.3569 19.2231 68.324 22.683 66.0398 25.0328C64.1899 26.9357 61.7014 28.2073 58.1223 28.2073C57.5739 28.2073 56.1147 28.2073 56.1147 28.2073C56.1252 29.2572 56.1147 30.2461 56.1147 31.7389C56.1147 33.2317 56.1689 36.3693 56.3846 39.2753H47.1064C47.3395 36.5587 47.4082 33.5928 47.4082 31.9086C47.4082 30.2245 47.4082 10.8826 47.4082 8.32662C47.4082 5.39245 47.239 2.29458 47.123 0.719756H57.2204C61.6142 0.719756 64.3962 1.74757 66.367 3.85228C68.3218 5.93969 69.3569 9.63344 69.3569 13.8872ZM60.8905 14.4468C60.8905 11.2187 60.3609 9.48901 59.3017 8.88785C58.6656 8.52672 57.8787 8.47771 56.1147 8.64361V20.6647C57.1858 20.7944 58.2644 20.7308 58.8328 20.5521C60.3723 20.0681 60.8905 17.8697 60.8905 14.4468ZM24.3077 39.2754H14.9628C14.3959 38.7476 13.91 36.9059 13.6357 34.1721C13.0803 28.6346 12.4738 27.3464 10.8758 27.0691C10.2753 26.9649 9.85703 26.9982 8.99052 27.0403C8.99052 27.5478 8.99052 30.4591 8.99052 31.9086C8.99052 34.4702 9.11869 37.381 9.26044 39.2754C8.87065 39.2754 0 39.2754 0 39.2754C0.147574 37.3516 0.283771 35.0113 0.283771 31.9086C0.283771 28.5678 0.283771 8.9303 0.283771 8.32664C0.283771 6.63188 0.197679 3.30404 0 0.719768C1.83991 0.719768 10.7576 0.719768 10.7576 0.719768C14.8654 0.719768 17.4151 1.37112 19.5931 3.72412C21.3926 5.66833 22.2793 8.93528 22.2793 12.5037C22.2793 18.6654 20.5039 21.5239 16.9913 23.1334V23.4931C20.3131 24.2643 21.4122 25.9235 22.0966 31.41C22.5143 34.7611 23.2759 37.4969 24.3077 39.2754ZM13.709 14.0235C13.709 9.57112 12.6698 8.73278 11.1316 8.58178C10.7044 8.53983 9.68566 8.53983 8.9905 8.64361V19.5705C9.62087 19.6465 10.6023 19.6798 11.4428 19.5321C13.0847 19.2435 13.709 17.5009 13.709 14.0235ZM117.273 39.2754H108.425C108.388 37.6256 108.289 35.514 108.071 32.4546H103.468C103.254 35.514 103.151 37.6256 103.112 39.2754H94.6957C94.9792 37.8075 95.0728 35.5808 95.4044 31.9814C95.6213 29.6056 96.734 16.7584 97.4484 8.28937C97.7149 5.12484 97.8481 2.89815 97.8566 0.719783H114C114.058 2.70632 114.154 4.15004 114.509 8.2851C115.237 16.7542 116.346 29.6056 116.564 31.9814C116.894 35.5808 116.989 37.8075 117.273 39.2754ZM107.471 24.2058C106.965 17.2515 106.329 8.51672 106.329 8.51672H105.21C105.21 8.51672 104.571 17.2515 104.065 24.2058H107.471ZM33.9223 13.8359C33.0796 12.9862 32.6651 11.8881 32.6651 10.8942C32.6651 9.19035 33.5436 8.20984 34.9286 8.20984C35.9106 8.20984 36.5684 8.63275 36.977 9.54561C37.3324 10.3398 37.3341 11.749 37.3341 12.585H44.9709C44.9711 12.0728 44.9711 11.2274 44.9711 11.1785C44.9711 3.60578 41.2758 0 34.6407 0C28.982 0 24.3283 3.74276 24.3283 11.4861C24.3283 13.9605 24.7283 15.8181 25.6267 17.5857C27.8326 21.9257 33.3791 23.6581 35.7533 26.0719C36.5612 26.8931 37.0058 28.022 37.0058 28.9552C37.0058 30.8951 35.9183 31.854 34.4961 31.854C33.2746 31.854 32.4077 31.171 32.0868 29.9408C31.8601 29.0711 31.9135 27.974 31.9135 26.8135H24.2746C24.2746 27.6806 24.2746 28.2081 24.2746 28.3956C24.2746 36.2357 28.0283 39.9992 34.8226 39.9992C41.9538 39.9992 45.3507 34.752 45.3507 28.3002C45.3507 25.3653 44.7948 23.0089 43.2968 21.0336C40.4973 17.3413 36.2361 16.1688 33.9223 13.8359Z" fill="white"></path>
                                </svg>
                                <svg className='h-11' viewBox="0 0 30 32" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
                                    <path fill-rule="evenodd" clip-rule="evenodd" d="M5 1.20464e-05L9.07244e-05 5L0 27L5 32H25L30 27V5L25 0L5 1.20464e-05ZM24.3249 23.3606C24.8344 22.9792 25.0891 22.2852 24.7418 21.7273L24.7453 21.7296L22.944 19.0896C22.8812 18.9985 22.9075 18.8747 23 18.8129C24.9086 17.5238 25.8624 15.5295 25.8624 11.7984C25.8624 7.51053 23.6293 3.42288 20.968 3.24178C20.9149 3.23829 20.9285 3.42817 20.9479 3.69661V3.69663V3.69665C20.9659 3.94778 20.9889 4.26767 20.9669 4.56234C20.8983 5.45883 20.3375 6.28558 19.6579 6.86712C19.3614 7.12114 19.2884 7.1514 17.636 7.8366L17.6351 7.837C17.2316 8.00433 16.7339 8.2107 16.1159 8.46888C15.98 8.59712 15.9503 8.79959 16.0428 8.96156C16.4106 9.60272 17.6533 11.3563 20.8058 10.9998C20.8058 10.9998 21.2638 10.9683 21.3358 11.3687C21.4055 11.7545 21.1108 11.9064 20.7373 11.9705C20.4072 12.0267 9.98453 13.8715 7.58932 14.2955C7.54249 14.3034 7.4968 14.2775 7.48081 14.2337L7.47927 14.2295L7.47926 14.2295C7.42271 14.0757 7.36856 13.9286 7.33461 13.7781C7.01485 12.3779 8.46891 12.0048 10.2268 11.5538L10.2268 11.5538C10.6478 11.4458 11.0863 11.3333 11.5219 11.2011C12.8332 10.804 13.7527 9.96041 14.3066 8.73435C15.0422 7.10559 14.9577 5.14163 14.5088 3.86494C14.3318 3.36214 14.0451 3.19004 13.5014 3.25303C11.6087 3.47237 6.5876 5.78841 4.95196 8.93569C4.04848 10.6736 4.01421 12.4272 4.97367 14.1515C5.32146 14.7767 5.68972 15.2233 6.01066 15.6126C6.50975 16.2179 6.89441 16.6844 6.90971 17.4676V17.4822C6.84346 19.3697 6.62187 20.8353 5.94568 21.3032C5.75953 21.432 5.56889 21.5362 5.38874 21.6347C4.72547 21.9972 4.20423 22.2821 4.57161 23.4303C4.81947 24.2068 5.15259 25.3296 5.40539 26.1817L5.4054 26.1817L5.40542 26.1818L5.40549 26.182C5.55805 26.6962 5.68134 27.1118 5.73894 27.293C5.74375 27.3077 5.75896 27.3795 5.78009 27.4792C5.8444 27.7827 5.96351 28.3447 6.01079 28.3447H7.9217C8.01765 28.3447 8.09075 28.266 8.07819 28.1726C7.98681 27.5067 7.37801 27.1659 7.20897 27.0838C7.18155 27.0703 7.16328 27.0444 7.15871 27.014C7.08322 26.4897 6.9865 25.9969 6.89854 25.5487L6.89854 25.5486L6.89854 25.5486C6.76025 24.844 6.64363 24.2497 6.66527 23.8172C6.69383 23.2672 7.11188 23.2728 7.11188 23.2728C11.1587 23.2728 12.2358 19.6554 12.3992 18.994C12.4129 18.9388 12.4723 18.9085 12.5259 18.9276L16.9303 20.4787C17.0045 20.4945 17.0559 20.5609 17.0536 20.6351L17.5048 28.2277C17.5174 28.2952 17.5779 28.3447 17.6476 28.3447H19.8178C19.9115 28.3447 19.9868 28.2648 19.9743 28.1737C19.8818 27.4831 19.2535 27.1051 19.0582 27.0039C19.0228 26.9859 19.0034 26.9477 19.008 26.9094L19.6647 21.0029C19.715 20.5923 19.8818 20.1919 20.2393 20.0007C20.2735 19.9827 20.3158 19.9883 20.3455 20.0119L22.6425 21.86C22.8424 22.0074 22.9406 22.2537 22.7316 22.4416L21.4249 23.6834C21.4077 23.7003 21.3849 23.7104 21.3609 23.7104L20.3866 23.7475C20.3272 23.7498 20.2815 23.8049 20.2952 23.8622C20.4791 24.6519 20.9486 24.824 21.4009 24.8892C21.8749 24.9578 22.3569 24.8307 22.7384 24.5461L24.3249 23.3606ZM20.0811 8.44189C19.9783 7.76136 20.5437 7.16408 21.2096 7.17083C21.8755 7.16408 22.4409 7.76024 22.3381 8.44189C22.329 8.50713 22.2547 8.51275 22.2102 8.46326C21.7556 7.96046 20.7481 7.89522 20.2102 8.46326C20.1633 8.51163 20.0914 8.50713 20.0811 8.44189ZM14.8183 28.3447C14.9234 28.3447 15.001 28.248 14.9782 28.1456L14.9793 28.1467C14.9017 27.8014 14.6344 27.1063 13.7492 26.888C13.7161 26.8802 13.6898 26.8577 13.6795 26.8262L12.8091 24.2683C12.7566 24.1131 12.7737 23.9432 12.8537 23.8004C13.1381 23.2931 13.764 21.9511 13.4374 20.436C13.4111 20.3156 13.2386 20.31 13.2032 20.4281C12.8925 21.4551 12.1855 22.9331 10.8114 23.5912C10.5487 23.7171 10.4414 24.0287 10.5556 24.293C10.9359 25.1704 11.7138 26.6147 12.8286 28.2772C12.8571 28.3188 12.9051 28.3447 12.9565 28.3447H14.8183Z" fill="currentColor"></path>
                                </svg>
                                <p className='text-[1.8rem] font-semibold flex flex-col leading-[1.4rem]'>
                                    <span>ANIMAL</span>  <span>FUTURES</span>
                                </p>
                            </a>
                            <div className="flex gap-2">
                                <Button color='bg-[#ed5334]'>
                                    SHARE
                                </Button>
                                <Button>
                                    <svg className='h-7' xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24"><path fill="currentColor" fill-rule="evenodd" d="M5.9996 1.2002c-1.3255 0-2.4 1.0745-2.4 2.4v14.1202c0 1.3255 1.0745 2.4 2.4 2.4h7.3053c1.3255 0 2.4-1.0745 2.4-2.4V3.6002c0-1.3255-1.0745-2.4-2.4-2.4H5.9996Zm1.001 2.365c-.6628 0-1.2.5373-1.2 1.2v11.7902c0 .6627.5372 1.2 1.2 1.2h5.3033c.6628 0 1.2-.5373 1.2-1.2V4.7652c0-.6627-.5372-1.2-1.2-1.2H7.0006Z" clip-rule="evenodd"></path><path fill="currentColor" fill-rule="evenodd" d="M8.1262 18.938c.2309.2343.51.4257.8288.5551l5.9222 2.4044c1.2281.4986 2.5802-.1108 3.0198-1.3613L22.0037 8.857c.4396-1.2505-.1995-2.6684-1.4276-3.167l-5.5653-2.2594v2.3151l4.0794 1.6562c.614.2493.9336.9583.7138 1.5835l-3.478 9.8915c-.2199.6252-.8959.9299-1.51.6806l-1.5258-.6195h-5.164Z" clip-rule="evenodd"></path></svg>
                                </Button>
                                <Button>
                                    <svg className="h-7" aria-label="" aria-hidden="false" xmlns="http://www.w3.org/2000/svg" width="28" height="28" fill="none" viewBox="0 0 28 28">
                                        <rect width="25.2" height="2.8" x="1.398" y="7" fill="currentColor" rx="1.4"></rect>
                                        <rect width="25.2" height="2.8" x="26.602" y="21.84" fill="currentColor" rx="1.4" transform="rotate(-180 26.602 21.84)"></rect>
                                        <circle cx="17.643" cy="8.54" r="3.5" fill="#2622F7" stroke="currentColor" stroke-width="2.8"></circle>
                                        <circle cx="10.357" cy="20.3" r="3.5" fill="#2622F7" stroke="currentColor" stroke-width="2.8" transform="rotate(-180 10.357 20.3)"></circle>
                                    </svg>
                                </Button>

                            </div>
                        </nav>

                        <div ref={overlayRef} id='world-overlay'></div>
                        <h1 ref={titleRef} className="text-[9rem] leading-none mt-10 font-extrabold uppercase text-center drop-shadow-lg">
                            {worlds[currentWorld].h1}
                        </h1>

                        <p className='text-xl max-w-2xl mt-5 text-center'>{worlds[currentWorld].p}</p>

                        {/* Navigation buttons */}
                        <div className="flex gap-6 mt-10 items-center">

                            <button onClick={prevWorld} className="bg-white text-[#2622f7] w-14 h-14 rounded-full flex items-center justify-center shadow-lg hover:scale-105 hover:shadow-2xl transition">
                                <svg viewBox="0 0 20 20" width="26" height="26" fill="currentColor">
                                    <path d="M14 3.869V16.13a1 1 0 0 1-1.555.832l-9.197-6.13a1 1 0 0 1 0-1.665l9.197-6.132A1 1 0 0 1 14 3.87Z" />
                                </svg>
                            </button>

                            <Button>
                                ▪ㅤExplore this worldㅤ▪
                            </Button>

                            <button onClick={nextWorld} className="bg-white text-[#2622f7] w-14 h-14 rounded-full flex items-center justify-center shadow-lg hover:scale-105 hover:shadow-2xl transition">
                                <svg viewBox="0 0 20 20" width="26" height="26" fill="currentColor">
                                    <path d="M5 16.131V3.87a1 1 0 0 1 1.555-.833l9.197 6.132a1 1 0 0 1 0 1.664l-9.197 6.131A1 1 0 0 1 5 16.131Z" />
                                </svg>
                            </button>

                        </div>

                        <div className="flex gap-2 mt-20 w-50">
                            {worlds.map((_, index) => (
                                <Progress progress={index === currentWorld ? progress : 0} key={index} />
                            ))}
                        </div>

                        <footer className="absolute left-0 bottom-4 flex w-full justify-between items-end px-10">
                            <img className='h-40' src="/images/score.png" alt="" />
                            <div className="flex">
                                <img className='h-20' src="/images/help.png" alt="" />
                                <img className='h-20' src="/images/collection.png" alt="" />
                            </div>
                        </footer>
                    </div>,
                    document.getElementById('root') as HTMLElement
                )}
            </Html>
        </Canvas>
    );
};

export default Experience;
