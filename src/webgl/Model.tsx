import * as THREE from 'three'
import  { useEffect, useRef } from 'react'
import type { JSX } from 'react'
import { useGLTF, useAnimations } from '@react-three/drei'

// Preload models
useGLTF.preload('/techcentric.glb')
useGLTF.preload('/wildlife.glb')
useGLTF.preload('/harmony.glb')
useGLTF.preload('/carnage.glb')
useGLTF.preload('/blinkered.glb')

type ModelProps = JSX.IntrinsicElements['group'] & {
    playAnimation?: boolean
}

export function Model({ playAnimation = false, ...props }: ModelProps) {
    const group = useRef<THREE.Group>(null)

    // Load scene + animations
    const { scene, animations } = useGLTF('/models/' + props.name as string + '.glb')
    const { actions } = useAnimations(animations, scene)

    // Control animations based on playAnimation prop
    useEffect(() => {
        if (!actions) return

        Object.values(actions).forEach((action) => {
            if (action) {
                if (!action.isRunning()) action?.play()
                action.paused = !playAnimation
            }
        })
    }, [playAnimation, actions])

    return (
        <group ref={group} {...props} dispose={null}>
            <primitive object={scene} />
        </group>
    )
}
