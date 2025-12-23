import * as THREE from 'three';
import { Landing } from './Landing';
import { Model } from './Model';
import { forwardRef } from 'react';
import { worlds } from '../../utils/worlds';

interface SceneContentProps {
    ref: React.RefObject<THREE.Group | null>;
    modelsRef: React.MutableRefObject<(THREE.Group | null)[]>;
    currentWorld: number;
    fogHighlight: THREE.Color;
}

export const SceneContent = forwardRef<THREE.Group, SceneContentProps>(
    ({ modelsRef, currentWorld, fogHighlight }, ref) => {
       
        return (
            <group ref={ref}>
                {/* Ground plane */}
                <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -3, 0]}>
                    <planeGeometry args={[1000, 1000]} />
                    <meshBasicMaterial color={fogHighlight} />
                </mesh>

                {/* Landing model (always visible) */}
                <Landing meshColor={fogHighlight} />

                {/* World models (toggle visibility) */}
                {worlds.map(({ id }, i) => (
                    <Model
                        key={i}
                        playAnimation={i === currentWorld}
                        name={id}
                        position={[0, 1, 0]}
                        ref={(el: THREE.Group) => (modelsRef.current[i] = el)}
                        visible={i === 0} // Initially only the first is visible
                    />
                ))}
            </group>
        );
    }
);