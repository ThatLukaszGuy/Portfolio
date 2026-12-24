"use client"
import { useEffect } from 'react'

// Downloads and parses the 3D models in the background on every page, so the scenes on
// /home and /projects open with their assets already in memory. Each imported file
// preloads its own model when it is evaluated (the useGLTF.preload call at its end).
export const SceneWarmup = () => {

  useEffect(() => {
    const warm = () => {
      import('../Landing/sceneComponents/Head')
      import('../Projects/sceneparts/Street')
      import('../Projects/sceneparts/Cube')
      import('../Projects/sceneparts/CMonitor')
    }

    const idle = (window as any).requestIdleCallback
    const id = idle ? idle(warm, { timeout: 3000 }) : window.setTimeout(warm, 1500)

    return () => {
      if (idle) (window as any).cancelIdleCallback(id)
      else window.clearTimeout(id)
    }
  }, [])

  return null
}
