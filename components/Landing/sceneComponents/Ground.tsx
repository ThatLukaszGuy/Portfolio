"use client"
import React, {useRef} from "react";
import {  useLoader } from "@react-three/fiber";
import {  TextureLoader, SRGBColorSpace } from "three";
import { usePlane } from '@react-three/cannon'
export const Ground = () => {

    const [normalMap] = useLoader(TextureLoader, [
        '/textures/grid-texture.png'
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
            // fiber 8 decoded every texture prop as sRGB, fiber 9 only does so for colour maps;
            // this keeps the grid lines exactly as wide as they were (must come after normalMap)
            normalMap-colorSpace={SRGBColorSpace}
            roughness={0}
        />
    </mesh>
  )
}

