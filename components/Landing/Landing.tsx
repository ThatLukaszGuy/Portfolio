"use client"
import React, { Suspense, useEffect, useRef, useState } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { Sparkles, SpotLight } from '@react-three/drei'
import { motion, MotionConfig, useInView, useMotionValueEvent, useScroll, useTransform } from 'framer-motion'
import * as THREE from 'three'
import { AiOutlineArrowDown } from 'react-icons/ai'
import { HOME_ASIDE } from '../../const'
import { Nav } from '../Layout/Nav'
import SceneLoader from '../Layout/SceneLoader'
import s from './Landing.module.css'
import { Below } from './Below'
import { Caret, IntroLines, Marked } from './parts'
import { StatueScene } from './sceneComponents/StatueScene'

// Home: the statue (sceneComponents/StatueScene.tsx) on a page where the scene does not
// scroll away.
//   - The scene stays pinned while the first two screens are scrolled. The heading leaves,
//     the camera moves back and to the side, and the cut runs down the statue meanwhile: the
//     further away you are, the more of it is dots.
//   - The lamps come round the statue with the camera, so the side that faces you stays the
//     lit one, and the pointer moves them less and less, so the statue stays in the light.
//     They also slide back along their own beams as the camera moves away, so the top of a
//     beam never comes into the picture.
//   - Then two coloured waves flood the scene and the part below comes up over it (Below.tsx).
// The two texts of the scene (the lines at the bottom left and the text beside the statue) are
// plain text with a caret at the end of each; a few of their phrases are links.

// The pinned stretch is counted from 0 (top of the page) to 1 (the next section has covered
// the scene). With the heights in the CSS the next section starts to come up at 0.6.
// by when the heading has left
const TITLE_GONE = 0.14
// by when the camera has arrived
const CAMERA_THERE = 0.55
// from when to when the cut runs down the statue
const CUT_FROM = 0.08
const CUT_UNTIL = 0.58
// from when the flood of the part below (Below.tsx) hides the scene completely, so that it
// need not be drawn any more
const SCENE_HIDDEN = 0.7
// by when the lines at the bottom left have left
const INTRO_GONE = 0.16
// the text beside the statue: from when it appears, is all there, starts to go, and is gone
const ASIDE_AT = [0.3, 0.4, 0.54, 0.6]

// where the camera starts and what it looks at
const FROM = new THREE.Vector3(-2, 2, 6), LOOK_FROM = new THREE.Vector3(0, 0, 0)
// where it has got to when it has arrived: back and to the side, the statue ends up right of
// the middle. On upright screens: a little back, the statue moves up.
const TO = new THREE.Vector3(-5.4, 1.7, 7.6), LOOK_TO = new THREE.Vector3(-2.4, 0.3, 0.4)
const TO_UPRIGHT = new THREE.Vector3(-2.2, 1.2, 7.4), LOOK_TO_UPRIGHT = new THREE.Vector3(0, -1.2, 0)

// The lamps. With the pointer still they aim at the middle of the scene.
// how much of the pointer's movement still moves them once the camera has arrived (1 = as at the top)
const LAMPS_FAR = 0.25
// how much of the camera's turn round the statue the lamps follow (1 = all of it, so the side
// of the statue that faces the camera stays the lit one; 0 = they stay where they are)
const LAMPS_COME_ROUND = 1
// The top of a beam stays as far above the top edge of the picture as it is at the start. For
// that the lamp slides back along its beam; this is the most it may slide, as a multiple of
// its distance from where it aims.
const LAMPS_BACK_MOST = 4
// the lamp itself
const LAMP = { distance: 6, angle: 0.35, attenuation: 5.7, anglePower: 3, intensity: 30 }

const UP = new THREE.Vector3(0, 1, 0)
// the direction the camera is in at the start, seen from above
const START_ANGLE = Math.atan2(FROM.x, FROM.z)
const smooth = (x: number) => { const t = Math.min(1, Math.max(0, x)); return t * t * (3 - 2 * t) }

// moves the camera as the pinned stretch is scrolled through
const Rig = ({ progress }: { progress: React.RefObject<number> }) => {
  const scratch = useRef<{ wanted: THREE.Vector3, look: THREE.Vector3 } | null>(null)

  useFrame((state, delta) => {
    const vectors = (scratch.current ??= { wanted: new THREE.Vector3(), look: LOOK_FROM.clone() })
    const upright = state.viewport.aspect < 1
    const eased = smooth(progress.current / CAMERA_THERE)
    // it does not jump to where it should be, it follows
    const follow = 1 - Math.exp(-delta * 5)
    vectors.wanted.lerpVectors(FROM, upright ? TO_UPRIGHT : TO, eased)
    state.camera.position.lerp(vectors.wanted, follow)
    vectors.wanted.lerpVectors(LOOK_FROM, upright ? LOOK_TO_UPRIGHT : LOOK_TO, eased)
    vectors.look.lerp(vectors.wanted, follow)
    state.camera.lookAt(vectors.look)
    state.camera.updateMatrixWorld()
  })

  return null
}

// One lamp. At the top of the page it stands where it stands and its light follows the
// pointer. As the camera travels it comes round the statue with it, the pointer moves its
// light less, and it slides back along its beam.
const Lamp = ({ color, position, progress }: { color: string, position: [number, number, number], progress: React.RefObject<number> }) => {
  const light = useRef<THREE.SpotLight>(null)
  const viewport = useThree((state) => state.viewport)
  const scratch = useRef<{ aim: THREE.Vector3, base: THREE.Vector3, along: THREE.Vector3, a: THREE.Vector4, b: THREE.Vector4, shape: number, height: number } | null>(null)

  useFrame((state) => {
    const lamp = light.current
    if (!lamp) return
    const v = (scratch.current ??= { aim: new THREE.Vector3(), base: new THREE.Vector3(), along: new THREE.Vector3(), a: new THREE.Vector4(), b: new THREE.Vector4(), shape: 0, height: 0 })
    const camera = state.camera as THREE.PerspectiveCamera

    // how high the top of the beam is on screen at the start (1 = the top edge, more = above
    // it), worked out once for each shape of the screen
    if (v.shape !== camera.aspect) {
      v.shape = camera.aspect
      const start = camera.clone()
      start.position.copy(FROM)
      start.lookAt(LOOK_FROM)
      start.updateMatrixWorld()
      v.height = v.base.set(position[0], position[1], position[2]).project(start).y
    }

    // where the lamp stands: it has come round the middle of the scene as far as the camera has
    const turned = (Math.atan2(camera.position.x, camera.position.z) - START_ANGLE) * LAMPS_COME_ROUND
    v.base.set(position[0], position[1], position[2]).applyAxisAngle(UP, turned)
    // where it aims: at the pointer, less and less so as the camera travels
    const reach = 1 - (1 - LAMPS_FAR) * smooth(progress.current / CAMERA_THERE)
    v.aim.set(state.pointer.x * viewport.width / 2 * reach, state.pointer.y * viewport.height / 2 * reach, 0).applyAxisAngle(UP, turned)
    const target = lamp.target.position
    target.lerp(v.aim, 0.1)
    lamp.target.updateMatrixWorld()

    // How far back along its beam the lamp has to be for its top to be as high on screen as at
    // the start. A point on the beam, "back" times as far from the target as the lamp's own
    // place, lands on screen at (a + back * b), and its height there is y / w.
    v.a.set(target.x, target.y, target.z, 1).applyMatrix4(camera.matrixWorldInverse).applyMatrix4(camera.projectionMatrix)
    v.along.copy(v.base).sub(target)
    v.b.set(v.along.x, v.along.y, v.along.z, 0).applyMatrix4(camera.matrixWorldInverse).applyMatrix4(camera.projectionMatrix)
    const rises = v.b.y - v.height * v.b.w
    let back = rises > 0.000001 ? (v.height * v.a.w - v.a.y) / rises : 1
    back = Math.min(LAMPS_BACK_MOST, Math.max(1, back))
    // (not if that would put it beside or behind the camera)
    if (v.a.w + back * v.b.w < 0.2) back = 1
    lamp.position.copy(target).addScaledVector(v.along, back)

    // Further away, so brighter, reaching further and narrower by the same measure: where it
    // aims, the light is as bright and as wide as before.
    lamp.intensity = LAMP.intensity * back * back
    lamp.distance = LAMP.distance * back
    lamp.angle = Math.atan(Math.tan(LAMP.angle) / back)
    // The beam one sees is a cone that hangs on the lamp (drei's SpotLight draws it): as much
    // longer, and fading as much later.
    const beam = lamp.children.find((child) => (child as THREE.Mesh).isMesh) as THREE.Mesh | undefined
    const fade = (beam?.material as THREE.ShaderMaterial | undefined)?.uniforms?.attenuation
    if (beam && fade) {
      beam.scale.z = back
      fade.value = LAMP.attenuation * back
    }
  })

  return <SpotLight castShadow ref={light as any} penumbra={0} {...LAMP} color={color} position={position} />
}

// Sits in the canvas beside the statue. What is in the canvas appears in one go, once the
// models are loaded, so when this appears the scene is there.
const SceneReady = ({ set }: { set: (ready: boolean) => void }) => {
  useEffect(() => { set(true) }, [set])
  return null
}

export const Landing = () => {
  const stage = useRef<HTMLDivElement>(null)
  const pin = useRef<HTMLDivElement>(null)
  const heading = useRef<HTMLHeadingElement>(null)
  const intro = useRef<HTMLParagraphElement>(null)
  const aside = useRef<HTMLParagraphElement>(null)
  // how far through the pinned stretch the page is, and how far the cut has got with that
  const progress = useRef(0)
  const cutPart = useRef(0)
  const [covered, setCovered] = useState(false)
  const [landed, setLanded] = useState(false)
  // false until the statue is loaded: until then the loader is all there is to see
  const [ready, setReady] = useState(false)
  const onScreen = useInView(pin)

  const { scrollYProgress } = useScroll({ target: stage, offset: ['start start', 'end end'] })
  // (also called once at the start if the page was reloaded part of the way down)
  useMotionValueEvent(scrollYProgress, 'change', (value) => {
    progress.current = value
    cutPart.current = (value - CUT_FROM) / (CUT_UNTIL - CUT_FROM)
    // how much of their way out the halves of the heading have gone (the way itself is in the CSS)
    heading.current?.style.setProperty('--leave', String(Math.min(1, Math.max(0, value / TITLE_GONE))))
    // the two texts carry links: these are out of reach while their text cannot be seen
    if (intro.current) intro.current.style.visibility = value < INTRO_GONE ? 'visible' : 'hidden'
    if (aside.current) aside.current.style.visibility = value > ASIDE_AT[0] && value < ASIDE_AT[3] ? 'visible' : 'hidden'
    setCovered((was) => ((value > SCENE_HIDDEN) === was ? was : !was))
  })

  // Every range runs all the way to 1 on purpose. The browser runs these itself, following
  // the scroll; a range that stopped earlier would run back to the element's own value over
  // the rest of the way.
  const taglineX = useTransform(scrollYProgress, [0, 0.02, INTRO_GONE, 1], ['0%', '0%', '-160%', '-160%'])
  const hintOpacity = useTransform(scrollYProgress, [0, 0.05, 1], [1, 0, 0])
  const asideOpacity = useTransform(scrollYProgress, [0, ...ASIDE_AT, 1], [0, 0, 1, 1, 0, 0])

  return (
    <MotionConfig reducedMotion='user'>
      <Nav />

      <div ref={stage} className={s.stage}>
        <div ref={pin} className={ready ? s.pin : `${s.pin} ${s.loading}`}>

          {/* the heading lies behind the scene: one word broken in two, each half turned so that
              it seems to run round behind the head. The halves move apart when the statue lands
              between them, and when the scrolling starts each leaves along its own tilted line */}
          <h1 ref={heading} className={s.behind} aria-label='Welcome'>
            <motion.span className={`cyber ${s.word} ${s.wordLeft}`} initial={false} animate={{ x: landed ? '0vw' : '3vw' }} transition={{ type: 'spring', stiffness: 90, damping: 14 }} aria-hidden>
              <span className={s.turned}>Wel</span>
            </motion.span>
            <motion.span className={`cyber ${s.word} ${s.wordRight}`} initial={false} animate={{ x: landed ? '0vw' : '-3vw' }} transition={{ type: 'spring', stiffness: 90, damping: 14 }} aria-hidden>
              <span className={s.turned}>come</span>
            </motion.span>
          </h1>

          {/* Until the statue is loaded the loader stands in for the scene and covers the whole
              screen: the heading and the texts only show once the scene is there (.loading) */}
          <Suspense fallback={<div className={s.loader}><SceneLoader /></div>}>
            <Canvas
              frameloop={onScreen && !covered ? 'demand' : 'never'}
              gl={{ antialias: true, alpha: true }}
              performance={{ min: 0.3 }} dpr={[1, 2]}
              camera={{ position: [-2, 2, 6], fov: 50, near: 1, far: 20 }}
              style={{ position: 'absolute', inset: 0, zIndex: 1 }}>
              <Sparkles count={30} scale={7} size={5} color={'#0c8cbf'}/>
              <Sparkles count={30} scale={7} size={4} color={'#b00c3f'}/>
              <Rig progress={progress} />
              <SceneReady set={setReady} />
              <StatueScene
                onLanded={() => setLanded(true)}
                travel={cutPart}
                lamps={
                  <>
                    <Lamp color="#0c8cbf" position={[3, 3, 2]} progress={progress} />
                    <Lamp color="#b00c3f" position={[1, 3, 0]} progress={progress} />
                  </>
                } />
            </Canvas>
          </Suspense>

          <motion.p ref={intro} className={`landing-subheader text-white ${s.intro}`} style={{ x: taglineX }}>
            <IntroLines />
          </motion.p>
          <motion.p className={`cyber text-white ${s.hint}`} style={{ opacity: hintOpacity }}>
            Scroll down<AiOutlineArrowDown className='left-[120px] bottom-[2px] absolute'/>
          </motion.p>

          <motion.p ref={aside} className={s.aside} style={{ opacity: asideOpacity }}>
            <Marked text={HOME_ASIDE} /><Caret />
          </motion.p>
        </div>
      </div>

      {/* the part below starts a screen early and lies on top, so it comes up over the pinned scene */}
      <div className={s.rise}>
        <Below progress={scrollYProgress} />
      </div>
    </MotionConfig>
  )
}
