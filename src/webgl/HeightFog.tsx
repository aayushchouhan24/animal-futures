import { useEffect, useRef } from 'react';
import { useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { packColorToFloat } from '../utils/utils';

interface HeightFogProps {
  color: THREE.Color | string | number;      // Base fog color
  density?: number;                          // Fog density (strength of effect)
  height?: number;                           // Vertical influence of fog
  colorLight?: THREE.Color;                  // Optional lighter color (packed via float trick)
}

export function HeightFog({ color, colorLight, density = 0.3, height = 0.5 }: HeightFogProps) {
  const { scene } = useThree();

  // Store values in refs so they don’t force shader rebuild on rerender
  const densityRef = useRef(density);
  const heightRef = useRef(height);

  useEffect(() => {
    /**
     * Custom Fog Shader Injection
     * Extends Three.js fog with distance + height fog,
     * and optional two-color gradient blending via packed float uniform.
     */

    // --- Fragment Shader (per-pixel fog calculation) ---
    THREE.ShaderChunk.fog_fragment = /*glsl*/`
    #ifdef USE_FOG
        // Camera-to-fragment direction (normalized)
        vec3 viewDir = normalize(vWorldPos - cameraPosition);

        // Distance from camera to fragment
        float viewDistance = distance(vWorldPos, cameraPosition);

        // --- Distance Fog ---
        // Stronger with distance, exponential falloff
        float fogFactorDistance = 1.0 - exp(-fogDensityNew * fogDensityNew * viewDistance * viewDistance);

        // --- Height Fog ---
        // Depends on camera height and fragment height along Y axis
        float fogFactorHeight = fogHeight
                              * exp(-cameraPosition.y * fogDensityNew)
                              * (1.0 - exp(-viewDistance * viewDir.y * fogDensityNew))
                              / viewDir.y;

        fogFactorHeight = clamp(fogFactorHeight, 0.0, 1.0);

        // --- Two-Color Fog Blend ---
        // fogColor (base) → unpacked float fogDensity (used here as colorLight)
        vec3 fogColorFade = mix(fogColor, unpackColor(fogDensity), smoothstep(55.0, 100.0, viewDistance));

        // --- Final Blend ---
        float fogBlendFactor = mix(fogFactorHeight, fogFactorDistance, smoothstep(70.0, 80.0, viewDistance));

        // Apply blended fog color
        gl_FragColor.rgb = mix(gl_FragColor.rgb, fogColorFade, fogBlendFactor);
    #endif
    `;

    // --- Fragment Shader Declarations ---
    THREE.ShaderChunk.fog_pars_fragment = /*glsl*/`
      #ifdef USE_FOG
        uniform vec3 fogColor;       // Base fog color
        varying vec3 vWorldPos;      // Fragment world position
        uniform float fogDensity;    // Packed float → holds colorLight (don’t confuse with density below!)

        // Local constants (from props, not uniforms)
        float fogDensityNew = ${densityRef.current};
        float fogHeight     = ${heightRef.current};

        // Unpack a float back into RGB [0,1]
        vec3 unpackColor(float packed) {
          float r = floor(packed / 65536.0);
          float g = floor((packed - r * 65536.0) / 256.0);
          float b = packed - r * 65536.0 - g * 256.0;
          return vec3(r, g, b) / 255.0;
        }
      #endif
    `;

    // --- Vertex Shader (pass world position to frag) ---
    THREE.ShaderChunk.fog_vertex = /*glsl*/`
      #ifdef USE_FOG
        vWorldPos = (modelMatrix * vec4(position, 1.0)).xyz;
      #endif
    `;

    // --- Vertex Shader Declarations ---
    THREE.ShaderChunk.fog_pars_vertex = /*glsl*/`
      #ifdef USE_FOG
        varying vec3 vWorldPos;
      #endif
    `;
  }, [color, colorLight, density, height, scene]);

  return (
    <>
      {/* Scene background color (sky/fog base) */}
      <color attach="background" args={[color]} />

      {/* Fog is required for Three.js pipeline but we hijack fogDensity to carry colorLight (packed) */}
      <fogExp2
        attach="fog"
        args={[color, packColorToFloat(new THREE.Color(colorLight ?? color))]}
      />
    </>
  );
}
