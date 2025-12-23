import { useRef, useEffect } from 'react';
import { useThree, useFrame } from '@react-three/fiber';
import * as THREE from 'three';

interface MouseGroupMoverProps {
    groupRef: React.RefObject<THREE.Group | null>;
}

export function MouseGroupMover({ groupRef }: MouseGroupMoverProps) {
    const mouse = useRef({ x: 0, y: 0 });
    const { gl } = useThree();

    useEffect(() => {
        const handlePointerMove = (event: PointerEvent) => {
            const rect = gl.domElement.getBoundingClientRect();
            mouse.current.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
            mouse.current.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
        };
        gl.domElement.addEventListener('pointermove', handlePointerMove);
        return () => {
            gl.domElement.removeEventListener('pointermove', handlePointerMove);
        };
    }, [gl]);

    useFrame(() => {
        if (groupRef.current) {
            // Rotation Y (horizontal) with clamp
            const targetY = mouse.current.x / 15;
            groupRef.current.rotation.y = THREE.MathUtils.lerp(
                groupRef.current.rotation.y,
                THREE.MathUtils.clamp(targetY, -Math.PI / 10, Math.PI / 10), // max ±30 degrees
                0.01
            );

            // Position Y (vertical) with clamp
            const targetPosY = mouse.current.y * 6;
            groupRef.current.position.y = THREE.MathUtils.damp(
                groupRef.current.position.y,
                THREE.MathUtils.clamp(targetPosY, -1, 1), // limit vertical movement
                0.01,
                1 / 60
            );

            // Rotation Z with clamp
            const targetRotZ = -mouse.current.y;
            groupRef.current.rotation.z = THREE.MathUtils.damp(
                groupRef.current.rotation.z,
                THREE.MathUtils.clamp(targetRotZ, -0.1, 0.1), // limit rotation
                0.01,
                1 / 60
            );

            // Rotation X with clamp
            const targetRotX = mouse.current.y;
            groupRef.current.rotation.x = THREE.MathUtils.damp(
                groupRef.current.rotation.x,
                THREE.MathUtils.clamp(targetRotX, -0.1, 0.1),
                0.01,
                1 / 60
            );

            // Position Z with clamp
            const targetPosZ = (mouse.current.y + mouse.current.x - 0.5) * 5;
            groupRef.current.position.z = THREE.MathUtils.damp(
                groupRef.current.position.z,
                THREE.MathUtils.clamp(targetPosZ, -2, 2), // limit depth movement
                0.03,
                1 / 60
            );
        }
    });


    return null;
}