import { useEffect } from 'react';
import { useThree } from '@react-three/fiber';
import { EXRLoader } from 'three-stdlib';
import * as THREE from 'three';

/**
 * A component that loads an EXR file and applies it as the scene's environment map.
 */
export function EnvEXRLoader() {
    const { scene } = useThree();

    useEffect(() => {
        // Instantiate the loader
        const loader = new EXRLoader();

        // Load the .exr file
        loader.load(
            // The path to your environment file in the `public` folder
            '/env.exr',

            // The onLoad callback function
            (texture) => {
                // Set the texture mapping to equirectangular, which is standard for 360° environment maps
                texture.mapping = THREE.EquirectangularReflectionMapping;

                // Apply the loaded texture to the scene's environment property
                scene.environment = texture;
            }
        );
    }, [scene]); // The effect runs whenever the scene object changes

    // This component does not render anything to the DOM, it only affects the scene
    return <></>;
}