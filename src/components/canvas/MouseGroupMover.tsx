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
            groupRef.current.rotation.y = THREE.MathUtils.lerp(groupRef.current.rotation.y, mouse.current.x / 15, 0.01);
            groupRef.current.position.y = THREE.MathUtils.damp(groupRef.current.position.y, mouse.current.y * 6, 0.01, 1 / 60);
            groupRef.current.rotation.z = THREE.MathUtils.damp(groupRef.current.rotation.z, -mouse.current.y, 0.01, 1 / 60);
            groupRef.current.rotation.x = THREE.MathUtils.damp(groupRef.current.rotation.x, mouse.current.y, 0.01, 1 / 60);
            groupRef.current.position.z = THREE.MathUtils.damp(groupRef.current.position.z, (mouse.current.y + mouse.current.x - 0.5) * 5, 0.03, 1 / 60);
        }
    });

    return null;
}