"use client"
import React, { Suspense, useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";
import { Canvas, extend, useFrame, useThree} from "@react-three/fiber";
import { Text, Effects,  OrbitControls, Text3D, Preload } from "@react-three/drei";
import { Street } from "./sceneparts/Street";

import { Cube } from "./sceneparts/Cube";
import { CMonitor } from './sceneparts/CMonitor'
import * as THREE from "three";
import { UnrealBloomPass } from "three-stdlib";
import { OutputPass } from "three/examples/jsm/postprocessing/OutputPass.js";
import { Nav } from "../Layout/Nav";
import SceneLoader from "../Layout/SceneLoader";
import { useRouter } from "next/navigation";
import InfoText from "./sceneparts/InfoText";
import { keepOriginalGlyphShapes, repairEmptyNormals } from "./sceneparts/glyphShapes";
import { dropWish, endPassage, enterScreen, getPassage, getWish, nothing, onPassage, setVeilAmount } from "./screenPassage";
import { type Kind } from "./sceneparts/sharedScreens";



extend({ UnrealBloomPass, OutputPass });
keepOriginalGlyphShapes();

declare module '@react-three/fiber' {
  interface ThreeElements {
    unrealBloomPass: any
    outputPass: any
  }
}

const cFont =  '/fonts/alt/eternal.otf'
const typeFaceFont = '/fonts/alt/eternal_Regular.json'

// how strongly a label glows
const GLOW = 6.5
// how long a label takes to go, or to come back, in seconds
const LABEL_SECONDS = 0.16

// A label's part in the way through a monitor: it gets out of the camera's way, and comes back
// when the camera has drawn back. "away" says where it is heading; this is one frame of the way
// there. (The glow has to go down faster than the letters, or they would still shine when they
// are almost gone.)
const fadeLabel = (letters: THREE.Mesh, away: boolean, delta: number) => {
  const material = letters.material as THREE.MeshStandardMaterial
  const shows = away ? Math.max(0, material.opacity - delta / LABEL_SECONDS) : Math.min(1, material.opacity + delta / LABEL_SECONDS)
  if (shows === material.opacity && letters.visible === shows > 0) return
  // (a material that was drawn solid has to be rebuilt once before it can fade, and once more to be solid again)
  const solid = shows === 1
  if (material.transparent === solid) {
    material.transparent = !solid
    material.needsUpdate = true
  }
  material.opacity = shows
  material.emissiveIntensity = GLOW * shows * shows
  letters.visible = shows > 0
}

// "away": the label belongs to the monitor that somebody is going through
const TextInstance = ({text, scale, away, ...props}: any) => {
  const label = useRef<THREE.Mesh>(null)
  const drawn = useRef(false)

  // see repairEmptyNormals: without this, labels containing h, j or 2 make the scene flash black
  useLayoutEffect(() => {
    repairEmptyNormals(label.current)
  }, [text])

  // (a label that is away from the very first frame is not seen going)
  useFrame((_, delta) => {
    if (label.current) fadeLabel(label.current, away, drawn.current ? delta : Infinity)
    drawn.current = true
  })

  return (
    <Text3D ref={label} font={typeFaceFont} scale={scale} {...props}>
      {text}
      <meshStandardMaterial
                      emissive={"#0c7ca8"}
                      emissiveIntensity={GLOW}
                      wireframe={true}
                      wireframeLinecap="round"
                      wireframeLinejoin="round"
                      toneMapped={false}
                      />
    </Text3D>
  )
}

// Going through a monitor (screenPassage.ts). In: the camera glides up to the screen, the way
// one walks up to a picture, until the screen fills the view; meanwhile the screen's own
// picture comes up over everything (Layout/ScreenVeil.tsx), and then the page behind the
// monitor opens with that same picture. Out: the same way backwards, starting in front of the
// screen with the picture over everything.
// how long the camera takes, in seconds
const FLIGHT_SECONDS = 0.9
// The picture lies over the view only while the screen has almost the size the picture has:
// from this share of that size to this one. (Any further away and one would see the same
// picture twice, small and large.)
const PICTURE_COMES = [0.88, 0.99]
// width and height of a monitor's screen in the model's own units; it faces along its +z
const SCREEN_SIZE = [200, 100]
// The first frames of a scene that has only just been built are slow (programs are made,
// pictures sent to the graphics card). What starts by itself in a new scene waits this many frames.
const SETTLING_FRAMES = 3
// how long the alley stands before it goes into the monitor that a link elsewhere asked for, in seconds
const ARRIVAL_BEAT = 0.8

type Turning = { enabled: boolean } | null
type Flight = {
  camera: THREE.PerspectiveCamera, controls: Turning,
  fromPlace: THREE.Vector3, fromTurn: THREE.Quaternion, toPlace: THREE.Vector3, toTurn: THREE.Quaternion,
  centre: THREE.Vector3, distance: number, time: number,
}

// Works out the camera's way from where it is to straight in front of a monitor's screen, at
// the distance from which the screen just fills the view. From now on the camera is ours:
// dragging no longer turns the view.
const planFlight = (monitor: THREE.Object3D, camera: THREE.PerspectiveCamera, controls: Turning): Flight => {
  // the screen is the part of the monitor that carries the live picture
  const screen = monitor.children.find((part) => ((part as THREE.Mesh).material as THREE.Material | undefined)?.type === 'ShaderMaterial') ?? monitor
  screen.updateWorldMatrix(true, false)
  const centre = new THREE.Vector3(), turn = new THREE.Quaternion(), scale = new THREE.Vector3()
  screen.matrixWorld.decompose(centre, turn, scale)
  const half = Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2)
  const distance = Math.min(SCREEN_SIZE[1] * scale.y / 2 / half, SCREEN_SIZE[0] * scale.x / 2 / (half * camera.aspect))
  const toPlace = centre.clone().add(new THREE.Vector3(0, 0, distance).applyQuaternion(turn))
  if (controls) controls.enabled = false
  return { camera, controls, fromPlace: camera.position.clone(), fromTurn: camera.quaternion.clone(), toPlace, toTurn: turn, centre, distance, time: 0 }
}

// Puts the camera where it is after this share of the way (0: where it set off, 1: in front
// of the screen) and says how much of the picture shows over the view there.
const place = (path: Flight, part: number) => {
  const { camera } = path
  // sets off gently, lands gently
  const eased = part < 0.5 ? 4 * part * part * part : 1 - Math.pow(-2 * part + 2, 3) / 2
  camera.position.lerpVectors(path.fromPlace, path.toPlace, eased)
  camera.quaternion.slerpQuaternions(path.fromTurn, path.toTurn, eased)
  // how large the screen looks from here, as a share of the size it has from right in front of it
  const size = path.distance / Math.max(path.distance, camera.position.distanceTo(path.centre))
  const shows = part === 1 ? 1 : Math.min(1, Math.max(0, (size - PICTURE_COMES[0]) / (PICTURE_COMES[1] - PICTURE_COMES[0])))
  setVeilAmount(shows * shows * (3 - 2 * shows), part === 1 ? 1 : size)
}

// The camera is the visitor's again: back where the way began, and it can be turned.
const release = (path: Flight) => {
  path.camera.position.copy(path.fromPlace)
  path.camera.quaternion.copy(path.fromTurn)
  if (path.controls) path.controls.enabled = true
}

// in: flies up to the monitor's screen and says when it is there
const EnterMonitor = ({ monitor, onThere }: { monitor: THREE.Object3D, onThere: () => void }) => {
  const flight = useRef<Flight | null>(null)
  const there = useRef(false)

  // (when the page behind the monitor never came; if it did come, the whole alley goes anyway)
  useEffect(() => () => {
    if (flight.current) release(flight.current)
    flight.current = null
  }, [])

  useFrame((state, delta) => {
    const path = (flight.current ??= planFlight(monitor, state.camera as THREE.PerspectiveCamera, state.controls as unknown as Turning))
    path.time += delta
    const part = Math.min(1, path.time / FLIGHT_SECONDS)
    place(path, part)
    if (part === 1 && !there.current) {
      there.current = true
      onThere()
    }
  })

  return null
}

// out: starts in front of the monitor's screen and draws back to where the alley's camera
// stands. Says when the monitor's label may come back, and when it is all the way back.
const LeaveMonitor = ({ monitor, onNearlyBack, onBack }: { monitor: React.RefObject<THREE.Object3D | null>, onNearlyBack: () => void, onBack: () => void }) => {
  const flight = useRef<Flight | null>(null)
  const frames = useRef(0)
  const told = useRef<'nothing' | 'nearly' | 'back'>('nothing')

  useEffect(() => () => {
    if (flight.current) release(flight.current)
    flight.current = null
  }, [])

  useFrame((state, delta) => {
    // (the scene's own way of turning the view has to be there first: it has set the camera where it stands)
    if (!monitor.current || !state.controls || told.current === 'back') return
    const path = (flight.current ??= planFlight(monitor.current, state.camera as THREE.PerspectiveCamera, state.controls as unknown as Turning))
    frames.current += 1
    // (one slow frame must not swallow a piece of the way)
    if (frames.current > SETTLING_FRAMES) path.time += Math.min(delta, 1 / 30)
    const part = 1 - Math.min(1, path.time / FLIGHT_SECONDS)
    place(path, part)
    if (told.current === 'nothing' && path.time >= FLIGHT_SECONDS - LABEL_SECONDS) {
      told.current = 'nearly'
      onNearlyBack()
    }
    if (part === 0) {
      told.current = 'back'
      onBack()
    }
  })

  return null
}

// Lets the alley stand for a moment, then says that it is time to go into the monitor that a
// link elsewhere on the site asked for.
const Arrival = ({ onDue }: { onDue: () => void }) => {
  const frames = useRef(0)
  const stood = useRef(0)
  const due = useRef(false)

  useFrame((_, delta) => {
    if (due.current) return
    frames.current += 1
    if (frames.current > SETTLING_FRAMES) stood.current += Math.min(delta, 1 / 30)
    if (stood.current < ARRIVAL_BEAT) return
    due.current = true
    onDue()
  })

  return null
}

export const Scene = () => {
  const router = useRouter()
  const lifeMonitor = useRef<THREE.Group>(null)
  const growthMonitor = useRef<THREE.Group>(null)
  const monitors = { life: lifeMonitor, growth: growthMonitor }
  // What is under way through a monitor (screenPassage.ts). It can end from outside: the picture
  // over the view gives up waiting when the other side does not come (Layout/ScreenVeil.tsx).
  // Then the alley is itself again.
  const passage = useSyncExternalStore(onPassage, getPassage, nothing)
  // in: set once a monitor has been clicked: which picture, where it leads, and the monitor itself
  const [entered, setEntered] = useState<{ kind: Kind, to: string, monitor: THREE.Object3D } | null>(null)
  const entering = passage?.way === 'in' ? entered : null
  // out: somebody is coming back out of this monitor's page; and whether its label may show again yet
  const leaving = passage?.way === 'out' ? passage.kind : null
  const [labelBack, setLabelBack] = useState(false)
  const busy = entering !== null || leaving !== null
  // the monitor whose label is out of the camera's way
  const away = entering ? entering.kind : leaving && !labelBack ? leaving : null
  // a link elsewhere on the site asked to be taken into a monitor (screenPassage.ts)
  const wish = useSyncExternalStore(onPassage, getWish, nothing)

  // hover: a monitor and its label are separate objects that overlap, so leaving one of them
  // must not switch the cursor back while the pointer is still on the other. Each clickable
  // thing adds its name while the pointer is on it; the cursor is a pointer as long as any is left.
  const under = useRef<Set<string> | null>(null)

  const hover = (name: string, over: boolean) => {
    if (busy) return
    const names = (under.current ??= new Set<string>())
    if (over) names.add(name)
    else names.delete(name)
    document.body.style.cursor = names.size > 0 ? 'pointer' : 'auto'
  }

  useEffect(() => {
        return () => { document.body.style.cursor = 'auto' };
  }, [])

  // the pages behind the monitors are fetched ahead, so that they open the moment the camera is there
  useEffect(() => {
    router.prefetch('/projects/all')
    router.prefetch('/projects/research')
  }, [router])

  const enter = (kind: Kind, to: string) => {
    if (busy) return
    dropWish()
    const monitor = monitors[kind].current
    // (people who ask for less motion get the page at once)
    if (!monitor || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      router.push(to)
      return
    }
    under.current?.clear()
    document.body.style.cursor = 'auto'
    enterScreen(kind, to)
    setEntered({ kind, to, monitor })
  }

  return (
    <>    
        <Suspense fallback={<SceneLoader/>}>
            <Canvas   
            shadows      
            style={{
                height: "100vh",
                maxHeight: '100vh',
                width: "100vw",
                // (it steps down while a monitor's picture lies over the view, so that the picture is on top)
                zIndex: busy ? "0" : "1",
                background: "black",
                top: 0,
                position: "absolute",
                overflowY: 'hidden'
            }}
          
            dpr={[1, 2]}  camera={{ fov: 90, position: [0, 0, -1.5], rotation:[0, -Math.PI /2, 0]}}
            >

              <fog attach="fog" args={["#202020", 0, 10]} />

                <group rotation={[0, -Math.PI /2, 0]}>
                  

                  <InfoText />
                  <Street/>    
                  <Cube />   
                  

                  <CMonitor ref={growthMonitor} screen='growth' position={[2,1.4,2]}  onPointerOver={() => hover('research monitor', true)}
                  onPointerOut={() => hover('research monitor', false)}   rotation={[0,4,0]} onClick={() => enter('growth', '/projects/research')}/>
                  <TextInstance away={away === 'growth'} text={"ReseaRch"} scale={0.1} rotation={[0,4,0]} position={[2.095, 1.35,1.537]} onPointerOver={() => hover('research label', true)} onPointerOut={() => hover('research label', false)} onClick={() => enter('growth', '/projects/research')}/>

                  <hemisphereLight intensity={1} groundColor="black" />
                  <spotLight position={[0, 0, 0]} angle={0.12} penumbra={1} intensity={7} castShadow shadow-mapSize={1024} />


                  <CMonitor ref={lifeMonitor} screen='life' position={[2,1.4,-2]}  onPointerOver={() => hover('projects monitor', true)} onPointerOut={() => hover('projects monitor', false)}  rotation={[0,-0.8,0]} onClick={() => enter('life', '/projects/all')}/>
                  <TextInstance away={away === 'life'} text={"P|Rojects"} scale={0.1} rotation={[0,-0.8,0]}  position={[1.6, 1.35,-2.2]} onPointerOver={() => hover('projects label', true)} onPointerOut={() => hover('projects label', false)} onClick={() => enter('life', '/projects/all')}/>
                        
                </group>


                  <Effects disableGamma>
                    <unrealBloomPass threshold={1} strength={0.45} radius={0.3} />
                    <outputPass args={[THREE.ACESFilmicToneMapping]} />
                  </Effects>

                  {/* (makeDefault: so that the way through a monitor can switch them off) */}
                  <OrbitControls 
                    makeDefault
                    enableZoom={false}
                    minPolarAngle={Math.PI / 4}
                    maxPolarAngle={ Math.PI /2}
                    rotateSpeed={0.4}
                    minAzimuthAngle={2.5}
                    maxAzimuthAngle={-2.5}
                  />
                  {entering ? <EnterMonitor monitor={entering.monitor} onThere={() => router.push(entering.to)} /> : null}
                  {leaving ? <LeaveMonitor monitor={monitors[leaving]} onNearlyBack={() => setLabelBack(true)} onBack={endPassage} /> : null}
                  {wish && !busy ? <Arrival onDue={() => enter(wish.kind, wish.to)} /> : null}

                  <ambientLight intensity={1} />

                <Preload all />
            </Canvas>
        </Suspense>
        <Nav />
    </>
  )
}
/**
                  <OrbitControls 
                    enableZoom={false}
                    minPolarAngle={Math.PI / 4}
                    maxPolarAngle={ Math.PI /2}
                    rotateSpeed={0.4}
                    minAzimuthAngle={2.5}
                    maxAzimuthAngle={-2.5}
                  />
 */