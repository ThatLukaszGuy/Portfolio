"use client"
import React, {useRef} from "react";
import {  useLoader } from "@react-three/fiber";
import {  TextureLoader } from "three";
import { usePlane } from '@react-three/cannon'
export const Ground = () => {

    const [normalMap] = useLoader(TextureLoader, [
        '../textures/grid-texture.png'
      ])

    const [planeRef] = usePlane(() => ({
      rotation: [-Math.PI / 2, 0, 0],
      position: [0,-4,0],
      args: [100,100],
    
    }))

  return (
    <mesh dispose={null}  position={[0, -1.5, 0.5]} rotation={[-Math.PI / 2, 0, 0]}>
          
        <planeGeometry args={[30, 30]} />
        <meshStandardMaterial
        envMapIntensity={0}
            normalMap={normalMap}
            roughness={0}
        />
    </mesh>
  )
}

