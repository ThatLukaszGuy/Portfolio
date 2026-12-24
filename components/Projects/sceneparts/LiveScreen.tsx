"use client"
import React, { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { SCREEN_GRID, screenOf, showScreen, type Kind, type Screen } from './sharedScreens'

// What a monitor shows behind its neon label: a small simulation that runs live. The simulation
// itself is kept in sharedScreens.ts, so the page behind the monitor can carry its picture on.
//   life   - Conway's Game of Life on an LED-style grid
//   growth - a reaction-diffusion pattern (spots and worms that keep growing, splitting and shrinking)

// How strongly the picture shines through the monitor's dark glass. Raise or lower to taste.
const BRIGHTNESS = 6

// ---------------------------------------------------------------------------------------------
const vertexShader = /* glsl */ `
  uniform vec2 uMin;
  uniform vec2 uSize;
  varying vec2 vUv;
  #include <fog_pars_vertex>

  void main() {
    vUv = (position.xy - uMin) / uSize;
    vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
    gl_Position = projectionMatrix * mvPosition;
    #include <fog_vertex>
  }
`

const fragmentShader = /* glsl */ `
  uniform sampler2D uState;
  uniform vec2 uGrid;
  uniform float uMode;
  uniform float uBrightness;
  varying vec2 vUv;
  #include <fog_pars_fragment>

  void main() {
    vec3 colour;

    if (uMode < 0.5) {
      // Game of Life: one rounded square per cell
      vec2 cell = vUv * uGrid;
      vec2 inCell = abs(fract(cell) - 0.5);
      vec4 state = texture2D(uState, (floor(cell) + 0.5) / uGrid);
      float led = 1.0 - smoothstep(0.30, 0.45, max(inCell.x, inCell.y));
      colour = vec3(0.010, 0.012, 0.030);
      colour += led * state.r * vec3(0.30, 0.82, 1.00);
      colour += led * state.b * vec3(0.90, 0.25, 0.60);
      colour += led * state.g * vec3(0.13, 0.07, 0.38);
    } else {
      // reaction-diffusion: soft bodies with a brighter core
      float amount = texture2D(uState, vUv).r;
      float body = smoothstep(0.22, 0.50, amount);
      float core = smoothstep(0.60, 0.95, amount);
      colour = vec3(0.022, 0.008, 0.030);
      colour += body * vec3(0.90, 0.10, 0.42);
      colour += core * vec3(0.55, 0.45, 0.50);
      colour *= 0.92 + 0.08 * sin(vUv.y * uGrid.y * 6.2831853);
    }

    gl_FragColor = vec4(colour * uBrightness, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    #include <fog_fragment>
  }
`

export const LiveScreen = ({ kind, geometry }: { kind: Kind, geometry: THREE.BufferGeometry }) => {
  const material = useRef<THREE.ShaderMaterial>(null)
  // the picture this monitor shows, and which of its pictures is on the texture at the moment
  const screen = useRef<Screen | null>(null)
  const uploaded = useRef(-1)

  const [cols, rows] = SCREEN_GRID[kind]

  const parameters = useMemo(() => {
    const texture = new THREE.DataTexture(new Uint8Array(cols * rows * 4), cols, rows, THREE.RGBAFormat)
    const smooth = kind === 'growth'
    texture.magFilter = smooth ? THREE.LinearFilter : THREE.NearestFilter
    texture.minFilter = smooth ? THREE.LinearFilter : THREE.NearestFilter
    texture.wrapS = texture.wrapT = THREE.RepeatWrapping
    texture.needsUpdate = true

    // the screen is a flat rectangle, so its own outline gives the picture coordinates
    const box = new THREE.Box3().setFromBufferAttribute(geometry.attributes.position as THREE.BufferAttribute)
    const size = box.getSize(new THREE.Vector3())

    return {
      uniforms: {
        ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog),
        uState: { value: texture },
        uGrid: { value: new THREE.Vector2(cols, rows) },
        uMode: { value: kind === 'life' ? 0 : 1 },
        uBrightness: { value: BRIGHTNESS },
        uMin: { value: new THREE.Vector2(box.min.x, box.min.y) },
        uSize: { value: new THREE.Vector2(Math.max(size.x, 1e-6), Math.max(size.y, 1e-6)) },
      },
      vertexShader,
      fragmentShader,
      fog: true,
    }
  }, [kind, cols, rows, geometry])

  // the picture moves for as long as this monitor is there
  useEffect(() => {
    const shared = screenOf(kind)
    screen.current = shared
    uploaded.current = -1
    const done = showScreen(shared)
    return () => {
      screen.current = null
      done()
    }
  }, [kind])

  useFrame(() => {
    const texture = material.current?.uniforms.uState.value as THREE.DataTexture | undefined
    const shared = screen.current
    // nothing is copied or re-uploaded on frames where the picture did not change
    if (!texture || !shared || shared.picture === uploaded.current) return
    uploaded.current = shared.picture
    ;(texture.image.data as Uint8Array).set(shared.pixels)
    texture.needsUpdate = true
  })

  // the monitor group opts out of automatic clean-up, so release these by hand
  useEffect(() => {
    const created = material.current
    return () => {
      created?.uniforms.uState.value.dispose()
      created?.dispose()
    }
  }, [parameters])

  return <shaderMaterial ref={material} args={[parameters]} />
}
