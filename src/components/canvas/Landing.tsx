import * as THREE from 'three'
import { useMemo, useRef } from 'react'
import { useGLTF } from '@react-three/drei'
import { type GLTF } from 'three-stdlib'
import { useFrame } from '@react-three/fiber'
import { fbm3d, perlin3d } from '../../utils/Noise'

type GLTFResult = GLTF & {
  nodes: {
    ['Mat-1-model-1-baked']: THREE.Mesh
    ['Mat-3-model-1']: THREE.Mesh
  }
  materials: {
    ['Mat-1-model-1-baked.001_emissive']: THREE.MeshStandardMaterial
    ['mat-3-cloudRings']: THREE.MeshStandardMaterial
  }
}

export function Landing({ meshColor }: { meshColor: THREE.Color }) {
  const { nodes, materials } = useGLTF('/models/landing.glb') as unknown as GLTFResult;

  // Ref to store the uTime uniform
  const uTimeRef = useRef<{ value: number } | null>(null);

  // Clone material and modify shader
  const cloudMaterial = useMemo(() => {
    const mat = new THREE.MeshBasicMaterial();
    mat.transparent = true;
    mat.opacity = 0.6;
    mat.color = meshColor;
    mat.onBeforeCompile = (shader) => {
      shader.uniforms.uTime = { value: 0 };
      uTimeRef.current = shader.uniforms.uTime;
      shader.vertexShader = `
        uniform float uTime;
        ${perlin3d}
        ${fbm3d}
      ` + shader.vertexShader;

      // Modify vertex
      shader.vertexShader = shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
          vec3 transformed = position;
          vec3 pos = position + vec3(uTime * 0.003);
          float noise = fbm(pos * 12.0);
          transformed += normal * noise * 15.0;
        `
      );
    };
    return mat;
  }, [meshColor]);

  // Animate shader uniform
  useFrame((_, delta) => {
    if (uTimeRef.current) {
      uTimeRef.current.value += delta;
    }
  });

  return (
    <group dispose={null}>
      <mesh geometry={nodes['Mat-1-model-1-baked'].geometry} material={materials['Mat-1-model-1-baked.001_emissive']} />
      <mesh
        geometry={nodes['Mat-3-model-1'].geometry}
        material={cloudMaterial}
        rotation={[Math.PI, -0.906, Math.PI]}
        scale={[0.089, 0.078, 0.089]}
      />
    </group>
  )
}

useGLTF.preload('/landing.glb')
