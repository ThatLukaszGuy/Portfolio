"use client"
import React, { useEffect, useRef, useState } from 'react'
import { useFrame, type RootState } from '@react-three/fiber'
import { Physics } from '@react-three/cannon'
import { useGLTF } from '@react-three/drei'
import * as THREE from 'three'
import { Head } from './Head'
import { Ground } from './Ground'

// The scene of home: two statues, two lamps and the floor, and three effects on the statue.
//   - the drag: the parts of the statue that a lamp makes bright trail sideways as light, a long
//     way, fading, in fine fibres. It is strongest in one soft zone that drifts slowly down the
//     statue, comes and goes over seconds and changes sides; over the face little of it is
//     left. Twice it is a quick sweep instead: at the start, and when the second statue lands.
//     Nothing of the statue is moved or covered: the trail is light added next to it, made of
//     its own light, so in the dark there is none.
//   - the second statue, the one that drops in after five seconds, arrives as a drawing of thin
//     level lines (pink where the surface faces left, blue where it faces right) and becomes
//     real when it lands.
//   - a cut that can run down the statue: its edge is stepped and the statue is brighter
//     right at it, so that is where it trails; above the cut the statue is dots.
//
// A statue is 101 shards, each an outer and an inner mesh. Once it has stopped changing shape
// its shards are welded into one mesh for each material and one set of dots (see WELD below):
// the same picture from a handful of draws instead of several hundred.
//
// How the drag is done, in three small steps a frame:
//   1. the statue alone, lit by the lamps, is drawn into a small picture off screen (and only
//      when something about it changed: a lamp moved, it is still moving, the cut travels,
//      the camera moved);
//   2. a second small picture is made from it: every point collects the bright parts that lie
//      to one side of it, the near ones most;
//   3. after the scene, that second picture is laid over it, and wherever it is brighter than
//      the scene it shows.
// Steps 1 and 2 come before the scene is drawn and step 3 right after it, so the canvas is
// drawn in one go. No new package.
//
// The page (Landing.tsx) keeps the scene pinned, moves the camera, brings the lamps and says
// how far the cut has got. Nothing here assumes that the camera stands still.
// Press g to see the sweep at once.

// how bright the drawing is while the second statue arrives
const DRAWING = 0.5
// level lines of the drawing per unit of height (the statue is about 3.5 units tall)
const LINES = 10
// dots: one for every so many points of the model, and its size in pixels
const DOT_EVERY = 6
const DOT_SIZE = 1.4

// ---- the drag ----
// how far the light trails at most, as a share of the canvas's height (most of a trail is
// much shorter: it fades fast), but on a narrow screen no more than this share of its width;
// and how many times that during the quick sweep
const DRAG_REACH = 0.17
const DRAG_REACH_ACROSS = 0.22
const DRAG_REACH_SWEEP = 1.5
// the zone in which it trails: how far it reaches to either side of its middle, as a share of
// the statue's height on screen
const DRAG_SPREAD = 0.6
// how bright a part of the statue has to be before it trails: not at all below the first,
// in full from the second on (0 = black, 1 = white)
const DRAG_FROM = 0.45
const DRAG_FULL = 0.9
// how bright the trail starts out, next to the part it comes from (1 = as bright as that part)
const DRAG_GAIN = 1.7
// what is left of the trail where it crosses the face (1 = all of it)
const DRAG_ON_FACE = 0.12
// where the face is in the box around the statue as seen on screen: its middle from the left
// and from the bottom, half its width, half its height (all as shares of that box)
const FACE = [0.65, 0.4, 0.26, 0.21]
// the trail is made of fibres: thickness of the fine ones and of the bundles, in pixels of the page
const FIBRE = 5
const FIBRE_BUNDLE = 24
// how much darker the faintest fibre is than the brightest (0 = all alike)
const FIBRE_SHADE = 0.4
// samples taken along a trail: more is smoother and costs more
const DRAG_SAMPLES = 32
// one round of the slow drag, in seconds: coming up, staying, going, pause before the next
const DRAG_ROUND = [2.2, 6, 3.5, 1.5]
// where on the statue a round's zone starts (0 = its foot, 1 = its top), and how far it drifts
// down in a second, as a share of the statue's height. Kept to the upper part: that is where
// the lamps reach the statue when they are left alone, and a zone on a dark part shows nothing.
const DRAG_START = [0.9, 1.0]
const DRAG_DRIFT = 0.03
// the quick sweep down the statue (at the start, at the landing, on g): seconds
const DRAG_SWEEP = 1.6
// how often at most the statue is drawn into its small picture while something changes (frames)
const DRAG_LIGHT_EVERY = 3

// ---- the cut ----
// its edge is stepped: steps per unit of height, and how far a step can be off
const CUT_STEPS = 30
const CUT_OFF = 0.2
// how much brighter the lit statue is right at the cut (0 = no brighter)
const CUT_GLOW = 1.6
// height of the floor of the scene (as in Ground.tsx): the cut stops there
const FLOOR = -1.5
// Until the second statue has landed the drag works on the first, which falls apart into a
// heap with some pieces lying far off in the dark. Pieces further than this from the middle
// of the heap are left out when its place on screen is worked out.
const HEAP = 1.7

// ---- the weld ----
// One statue is 202 meshes: 202 draws a frame, as many again for its dots while the cut is on,
// and again for its part in the drag. A phone is slow at draws. A statue that no longer changes
// shape (the one that arrives: from the start, it moves as one body; the one that falls apart:
// once it lies still) is therefore welded: its shards become one mesh for each material and
// one set of dots, with every point where it was. The shards stay in the scene, hidden.
// false: every shard is drawn on its own at all times, exactly as before this was added.
const WELD = true
// how much of one frame the welding may take, in milliseconds (it is spread over frames)
const WELD_BUDGET = 4
// the statue's model, the file Head.tsx loads: its animation says how long the falling apart takes
const MODEL = '/models/head_model.glb'

type Uniforms = { [name: string]: { value: any } }

// the numbers every skin reads. One object, so setting a value here reaches all of them.
const makeShared = (): Uniforms => ({
  uStatueCut: { value: 1000 },      // height above which the solid statue gives way to dots
  uStatuePink: { value: new THREE.Color('#b00c3f') },
  uStatueBlue: { value: new THREE.Color('#0c8cbf') },
})

// The cut, for every shader that draws the statue: the height at which a point of that height
// is cut (stepped, each step a little higher or lower), and how near a point is to the cut.
const CUT = /* glsl */ `
  uniform float uStatueCut;
  float statueCutAt(float height) {
    float stepOf = floor(height * ${CUT_STEPS.toFixed(1)});
    return uStatueCut + (fract(sin(stepOf * 12.9898) * 43758.5453) - 0.5) * ${CUT_OFF.toFixed(2)};
  }
  float statueNearCut(float height) {
    float near = 1.0 - smoothstep(0.0, 0.3, abs(height - uStatueCut));
    return near * near;
  }
`

const put = (source: string, find: string, replacement: string) => {
  if (!source.includes(find)) { console.warn('statue skin: shader hook not found:', find); return source }
  return source.replace(find, replacement)
}

// a copy of one of the statue's own materials that can also be a drawing and be cut.
// own: the two numbers that differ between the statue that is there and the one that arrives.
const makeSkin = (original: THREE.Material, shared: Uniforms, own: Uniforms) => {
  const skin = original.clone()
  skin.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, shared, own)
    shader.vertexShader = put(shader.vertexShader, '#include <common>', '#include <common>\n  varying vec3 vStatueWorld;')
    shader.vertexShader = put(shader.vertexShader, '#include <begin_vertex>', '#include <begin_vertex>\n  vStatueWorld = (modelMatrix * vec4(transformed, 1.0)).xyz;')

    shader.fragmentShader = put(shader.fragmentShader, '#include <common>', `#include <common>
      ${CUT}
      uniform float uStatueInk;
      uniform float uStatueArriving;
      uniform vec3 uStatuePink;
      uniform vec3 uStatueBlue;
      varying vec3 vStatueWorld;`)
    shader.fragmentShader = put(shader.fragmentShader, 'void main() {', `void main() {
      if (vStatueWorld.y > statueCutAt(vStatueWorld.y)) discard;`)
    shader.fragmentShader = put(shader.fragmentShader, '#include <opaque_fragment>', `
      // the drawing: one thin line per level, in the colour of the side the surface faces.
      // A statue that is still arriving is only this; once it is real none of it is left.
      float statueLevel = vStatueWorld.y * ${LINES.toFixed(1)};
      float statueWidth = fwidth(statueLevel);
      float statueLine = (1.0 - smoothstep(statueWidth * 0.35, statueWidth * 1.1, abs(fract(statueLevel) - 0.5))) * (1.0 - smoothstep(0.35, 0.5, statueWidth));
      vec3 statueInk = mix(uStatueBlue, uStatuePink, step(normal.x, 0.0));
      outgoingLight = mix(outgoingLight, statueInk * statueLine * uStatueInk, uStatueArriving);
      // right at the cut the statue is brighter. This multiplies the light it has, so where no
      // lamp reaches it stays dark.
      outgoingLight *= 1.0 + ${CUT_GLOW.toFixed(2)} * statueNearCut(vStatueWorld.y);
      #include <opaque_fragment>`)
  }
  // (the name carries the numbers written into the shader, so a changed number is a new program)
  skin.customProgramCacheKey = () => `statue-skin-${LINES}-${CUT_STEPS}-${CUT_OFF}-${CUT_GLOW}`
  return skin
}

// what a point of the statue gets from the lamps (in the shader's own space, where the camera
// is the middle). Shared by the dots and by the statue's small picture.
const LAMPS = /* glsl */ `
  vec3 statueLampLight(vec3 point, vec3 facing, float sided) {
    vec3 received = vec3(0.0);
    #if NUM_SPOT_LIGHTS > 0
      for (int i = 0; i < NUM_SPOT_LIGHTS; i++) {
        vec3 toLamp = spotLights[i].position - point;
        float away = max(length(toLamp), 0.0001);
        vec3 towards = toLamp / away;
        float inBeam = getSpotAttenuation(spotLights[i].coneCos, spotLights[i].penumbraCos, dot(towards, spotLights[i].direction));
        // sided 0: a point without a side (a dot); sided 1: a surface, lit by how much it faces the lamp
        received += spotLights[i].color * inBeam * getDistanceAttenuation(away, spotLights[i].distance, spotLights[i].decay) * mix(1.0, max(dot(facing, towards), 0.0), sided);
      }
    #endif
    return received;
  }
`

// the dots: lit by the lamps like everything else, and not there at all where no lamp reaches
const makeDots = (shared: Uniforms) => {
  const uniforms: Uniforms = THREE.UniformsUtils.merge([THREE.UniformsLib.lights, { uStatueDotSize: { value: DOT_SIZE } }])
  Object.assign(uniforms, shared)
  return new THREE.ShaderMaterial({
    uniforms,
    lights: true,
    vertexShader: /* glsl */ `
      #include <common>
      #include <lights_pars_begin>
      ${LAMPS}
      uniform float uStatueDotSize;
      varying vec3 vStatueWorld;
      varying vec3 vStatueLight;

      void main() {
        vec4 world = modelMatrix * vec4(position, 1.0);
        vStatueWorld = world.xyz;
        vec4 viewPosition = viewMatrix * world;
        gl_Position = projectionMatrix * viewPosition;
        vStatueLight = statueLampLight(viewPosition.xyz, vec3(0.0), 0.0);
        // a dot no lamp reaches has no size, so it is not drawn
        gl_PointSize = uStatueDotSize * step(0.004, vStatueLight.r + vStatueLight.g + vStatueLight.b);
      }
    `,
    fragmentShader: /* glsl */ `
      ${CUT}
      varying vec3 vStatueWorld;
      varying vec3 vStatueLight;

      void main() {
        if (vStatueWorld.y < statueCutAt(vStatueWorld.y)) discard;
        gl_FragColor = vec4(1.0 - exp(-vStatueLight * 0.9), 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  })
}

// ---- the drag ----

// Light is kept in the two small pictures as light / (1 + light), so that it fits into an
// ordinary texture however bright it is.
const PACKED = /* glsl */ `
  vec3 statuePack(vec3 light) { return light / (1.0 + light); }
  vec3 statueUnpack(vec3 kept) { return kept / max(1.0 - kept, 0.002); }
`

// step 1: the statue alone and what the lamps make of it. One plain material for all of its
// pieces: the lamps, the angle of the surface, the colour of the stone. (The statue's own
// material would do the same more exactly, at the price of several more large shaders to
// build while the page is loading.)
const makeLit = (shared: Uniforms) => {
  const uniforms: Uniforms = THREE.UniformsUtils.merge([THREE.UniformsLib.lights, { uStatueStone: { value: new THREE.Color(1, 1, 1) } }])
  Object.assign(uniforms, shared)
  return new THREE.ShaderMaterial({
    uniforms,
    lights: true,
    side: THREE.DoubleSide,
    vertexShader: /* glsl */ `
      varying vec3 vStatueWorld;
      varying vec3 vStatuePoint;
      varying vec3 vStatueFacing;

      void main() {
        vec4 world = modelMatrix * vec4(position, 1.0);
        vStatueWorld = world.xyz;
        vec4 viewPosition = viewMatrix * world;
        vStatuePoint = viewPosition.xyz;
        vStatueFacing = normalMatrix * normal;
        gl_Position = projectionMatrix * viewPosition;
      }
    `,
    fragmentShader: /* glsl */ `
      #include <common>
      #include <lights_pars_begin>
      ${LAMPS}
      ${CUT}
      ${PACKED}
      uniform vec3 uStatueStone;
      varying vec3 vStatueWorld;
      varying vec3 vStatuePoint;
      varying vec3 vStatueFacing;

      void main() {
        if (vStatueWorld.y > statueCutAt(vStatueWorld.y)) discard;
        vec3 facing = normalize(vStatueFacing);
        if (!gl_FrontFacing) facing = -facing;
        vec3 light = uStatueStone * statueLampLight(vStatuePoint, facing, 1.0) * RECIPROCAL_PI;
        light *= 1.0 + ${CUT_GLOW.toFixed(2)} * statueNearCut(vStatueWorld.y);
        gl_FragColor = vec4(statuePack(light), 1.0);
      }
    `,
  })
}

// steps 2 and 3 are flat draws over a part of a picture: from left to right, bottom to top
const FLAT_VERTEX = /* glsl */ `
  uniform vec4 uEdge;   // the part to draw: left, bottom, right, top (-1 .. 1)

  void main() {
    gl_Position = vec4(mix(uEdge.xy, uEdge.zw, position.xy * 0.5 + 0.5), 0.0, 1.0);
  }
`

// step 2: every point collects the bright parts of the statue that lie to one side of it
const TRAIL_FRAGMENT = /* glsl */ `
  ${PACKED}
  uniform sampler2D uLit;       // step 1
  uniform vec2 uPixel;          // one pixel of this picture as a share of its width and height
  uniform float uPageHeight;    // height of the canvas in pixels of the page
  uniform float uAmount;        // how strong the drag is now, 0 .. 1
  uniform float uZone;          // middle of the zone, 0 bottom .. 1 top
  uniform float uSpread;        // how far the zone reaches to either side of its middle
  uniform float uReach;         // longest trail as a share of the picture's width; minus = the other way

  float hash(float n) { return fract(sin(n * 12.9898) * 43758.5453); }
  float hash2(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
  // goes smoothly from one chance value to the next
  float wave(float x) { float i = floor(x); float f = fract(x); f = f * f * (3.0 - 2.0 * f); return mix(hash(i), hash(i + 1.0), f); }

  void main() {
    vec2 at = gl_FragCoord.xy * uPixel;
    float off = (at.y - uZone) / uSpread;
    float zone = exp(-off * off);
    // fibres: fine ones in bundles. They stay where they are on screen; the zone moves through them.
    float row = at.y * uPageHeight;
    float fine = wave(row / ${FIBRE.toFixed(1)});
    float fibre = 0.55 + 0.72 * fine * (0.6 + 0.4 * wave(row / ${FIBRE_BUNDLE.toFixed(1)} + 31.0));
    float reach = uAmount * (0.06 + 0.94 * zone) * fibre * uReach;

    vec3 sum = vec3(0.0);
    float weights = 0.0;
    if (abs(reach) > 0.0015) {
      // The start differs from row to row and a little from pixel to pixel. That hides the
      // steps between the samples: what is left of them runs along the trail as fine lines.
      float first = fract(hash(floor(gl_FragCoord.y) + 0.5) + 0.3 * hash2(gl_FragCoord.xy));
      for (int i = 0; i < ${DRAG_SAMPLES}; i++) {
        float along = (float(i) + first) / ${DRAG_SAMPLES.toFixed(1)};
        float weight = exp(-3.2 * along);
        vec3 light = statueUnpack(texture2D(uLit, vec2(at.x + reach * along, at.y)).rgb);
        // only what is bright trails (seen: roughly as bright as it looks on screen)
        float seen = pow(max(light.r, max(light.g, light.b)), 0.4545);
        sum += light * smoothstep(${DRAG_FROM.toFixed(2)}, ${DRAG_FULL.toFixed(2)}, seen) * weight;
        weights += weight;
      }
    }
    // the long fibres are also the bright ones
    float shade = 1.0 - ${FIBRE_SHADE.toFixed(2)} * (1.0 - fine);
    gl_FragColor = vec4(statuePack(sum / max(weights, 0.001) * ${DRAG_GAIN.toFixed(2)} * shade), 1.0);
  }
`

// step 3: the trail over the scene. It is drawn so that of the scene and the trail the brighter
// one shows, for each of red, green and blue.
const OVER_FRAGMENT = /* glsl */ `
  ${PACKED}
  uniform sampler2D uTrail;     // step 2
  uniform sampler2D uLit;       // step 1: where the statue is
  uniform vec2 uPixel;          // one pixel of the canvas as a share of its width and height
  uniform vec4 uFace;           // the face on screen: its middle, half its width, half its height

  void main() {
    vec2 at = gl_FragCoord.xy * uPixel;
    vec3 kept = texture2D(uTrail, at).rgb;
    // most of what this covers has no trail on it: leave at once
    if (kept.r + kept.g + kept.b < 0.004) discard;
    vec3 trail = statueUnpack(kept);
    // where it crosses the face, on the statue, only a little of it is left
    float onStatue = smoothstep(0.3, 0.9, texture2D(uLit, at).a);
    float offFace = smoothstep(0.7, 1.35, length((at - uFace.xy) / uFace.zw));
    trail *= mix(1.0, mix(${DRAG_ON_FACE.toFixed(2)}, 1.0, offFace), onStatue);

    gl_FragColor = vec4(trail, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    float bright = max(gl_FragColor.r, max(gl_FragColor.g, gl_FragColor.b));
    if (bright < 0.004) discard;
    gl_FragColor.a = min(1.0, bright * 1.6);
  }
`

type Drag = {
  lit: THREE.WebGLRenderTarget          // step 1
  trail: THREE.WebGLRenderTarget        // step 2
  litMaterial: THREE.ShaderMaterial
  trailMaterial: THREE.ShaderMaterial
  overMaterial: THREE.ShaderMaterial
  quad: THREE.Mesh
  scene: THREE.Scene
  camera: THREE.OrthographicCamera
  size: THREE.Vector2
  litFresh: boolean                     // step 1 shows the statue as it is now
  framesSinceLit: number
}

const makeDrag = (shared: Uniforms): Drag => {
  const picture = (depth: boolean) => new THREE.WebGLRenderTarget(4, 4, { depthBuffer: depth, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: false })
  const lit = picture(true), trail = picture(false)
  const flat = { depthTest: false, depthWrite: false }
  const trailMaterial = new THREE.ShaderMaterial({
    ...flat,
    blending: THREE.NoBlending,
    vertexShader: FLAT_VERTEX,
    fragmentShader: TRAIL_FRAGMENT,
    uniforms: {
      uEdge: { value: new THREE.Vector4(-1, -1, 1, 1) },
      uLit: { value: lit.texture },
      uPixel: { value: new THREE.Vector2(1, 1) },
      uPageHeight: { value: 1 },
      uAmount: { value: 0 },
      uZone: { value: 0.5 },
      uSpread: { value: 0.1 },
      uReach: { value: 0.1 },
    },
  })
  const overMaterial = new THREE.ShaderMaterial({
    ...flat,
    // of the scene and the trail, the brighter shows
    blending: THREE.CustomBlending,
    blendEquation: THREE.MaxEquation,
    blendEquationAlpha: THREE.MaxEquation,
    blendSrc: THREE.OneFactor,
    blendDst: THREE.OneFactor,
    vertexShader: FLAT_VERTEX,
    fragmentShader: OVER_FRAGMENT,
    uniforms: {
      uEdge: { value: new THREE.Vector4(-1, -1, 1, 1) },
      uTrail: { value: trail.texture },
      uLit: { value: lit.texture },
      uPixel: { value: new THREE.Vector2(1, 1) },
      uFace: { value: new THREE.Vector4(0.5, 0.5, 0.0001, 0.0001) },
    },
  })
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), trailMaterial)
  quad.frustumCulled = false
  const scene = new THREE.Scene()
  scene.add(quad)
  return {
    lit, trail, litMaterial: makeLit(shared), trailMaterial, overMaterial, quad, scene,
    camera: new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1),
    size: new THREE.Vector2(), litFresh: false, framesSinceLit: 1000,
  }
}

// one material's share of a statue that is being welded: its shards' points written one after
// the other, already where the shard stands in the statue
type WeldPart = {
  skin: THREE.Material
  position: Float32Array
  normal: Float32Array
  uv: Float32Array | null
  index: Uint32Array
  picked: Uint32Array               // the points that are dots: every few of each shard, as in adopt
  vertexAt: number
  indexAt: number
  pickedAt: number
}
type Weld = {
  statue: THREE.Object3D            // what moves as one: the shards hang in it
  pieces: THREE.Mesh[]              // the shards, the one nearest to the camera first
  parts: Map<THREE.Material, WeldPart>
  next: number                      // the next shard to weld
  done: boolean
  made: THREE.Object3D[]            // the welded meshes and dots
  geometries: THREE.BufferGeometry[]
  hidden: THREE.Object3D[]          // what the weld stands in for
  stilled: THREE.Object3D[]         // hidden things whose place is no longer worked out every frame
}

type Control = {
  shared: Uniforms
  // the statue that is there from the start, and the one that arrives
  resident: { own: Uniforms, skins: Map<THREE.Material, THREE.Material> }
  arriving: { own: Uniforms, skins: Map<THREE.Material, THREE.Material> }
  dotsMaterial: THREE.ShaderMaterial
  dotGeometries: Map<THREE.BufferGeometry, THREE.BufferGeometry>
  dots: THREE.Points[]
  dotsVisible: boolean
  adopted: { piece: THREE.Mesh, original: THREE.Material }[]   // every piece that was given a skin, and the material it had
  waiting: THREE.Mesh[]            // pieces of the arriving statue: no trail from them until it has landed
  newcomerBody: THREE.Object3D | null   // the statue that arrives, once it is there
  lampsMarked: boolean
  welds: Weld[]
  lived: number                    // seconds since this control began, as the animation counts them
  heapPose: number                 // where the shards of the first statue were when last looked at (a sum)
  point: THREE.Vector3
  frame: number
  time: number
  arrival: 'waiting' | 'falling' | 'landed'
  lastHeight: number
  sinceMoved: number               // seconds since the physics last moved the falling statue
  fastestFall: number              // the highest speed downwards seen so far
  slowMoves: number                // moves in a row in which it hardly fell
  sinceAppeared: number
  calm: boolean
  // the drag
  drag: Drag
  statue: THREE.Box3               // the statue the drag works on, and where it is on screen (0..1)
  onScreen: { left: number, right: number, bottom: number, top: number }
  doing: 'sweep' | 'round'         // the quick sweep, or the slow round
  since: number                    // seconds into it
  side: number                     // 1 or -1: the side the light trails to (the round ends on the other)
  from: number                     // where the round's zone starts, as a share of the statue's height
  amount: number                   // what the above comes to this frame: strength 0..1,
  zone: number                     // middle of the zone on screen (0 bottom .. 1 top),
  turn: number                     // and the side, -1..1
  changing: number                 // seconds for which the lit statue still changes
  pointerX: number
  pointerY: number
  cameraWas: THREE.Matrix4         // where the camera was a frame ago,
  cameraMoved: boolean             // whether it has moved since,
  startDistance: number            // how far from the middle of the scene it was at the start,
  closeness: number                // and that distance over the distance now (1 = as at the start, smaller = further away)
  lastPart: number
  cutMoving: number                // 0..1, follows how fast the cut is being moved
}

const makeControl = (): Control => {
  const shared = makeShared()
  // visitors who asked their system for less motion get no drawing, no drag
  const calm = typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
  return {
    shared,
    resident: { own: { uStatueInk: { value: 0 }, uStatueArriving: { value: 0 } }, skins: new Map() },
    arriving: { own: { uStatueInk: { value: DRAWING }, uStatueArriving: { value: calm ? 0 : 1 } }, skins: new Map() },
    dotsMaterial: makeDots(shared),
    dotGeometries: new Map(),
    dots: [],
    dotsVisible: false,
    adopted: [],
    waiting: [],
    newcomerBody: null,
    lampsMarked: false,
    welds: [],
    lived: 0,
    heapPose: NaN,
    point: new THREE.Vector3(),
    frame: 0,
    time: 0,
    arrival: 'waiting',
    lastHeight: 0,
    sinceMoved: 0,
    fastestFall: 0,
    slowMoves: 0,
    sinceAppeared: 0,
    calm,
    drag: makeDrag(shared),
    statue: new THREE.Box3(),
    onScreen: { left: 0.4, right: 0.6, bottom: 0.3, top: 0.7 },
    // the first thing is a sweep, right at the start, while the first statue is still whole
    doing: 'sweep',
    since: -0.4,
    side: Math.random() < 0.5 ? -1 : 1,
    from: DRAG_START[0],
    amount: 0,
    zone: 0.5,
    turn: 1,
    // the pieces of the first statue take about ten seconds to come to rest
    changing: 11,
    pointerX: 0,
    pointerY: 0,
    cameraWas: new THREE.Matrix4(),
    cameraMoved: false,
    startDistance: 0,
    closeness: 1,
    lastPart: 0,
    cutMoving: 0,
  }
}

// The box around the first statue, leaving out those of its pieces that lie far off (the box
// around all of them is several times the size of what one sees). skip: the statue that arrives.
const heapOf = (root: THREE.Object3D, skip: THREE.Object3D | null, out: THREE.Box3) => {
  const pieces: THREE.Mesh[] = [], xs: number[] = [], ys: number[] = [], zs: number[] = []
  const centre = new THREE.Vector3()
  const visit = (object: THREE.Object3D) => {
    if (object === skip || object.userData.statueWelded) return
    const piece = object as THREE.Mesh
    if (piece.isMesh) {
      if (!piece.geometry.boundingSphere) piece.geometry.computeBoundingSphere()
      centre.copy(piece.geometry.boundingSphere!.center).applyMatrix4(piece.matrixWorld)
      pieces.push(piece); xs.push(centre.x); ys.push(centre.y); zs.push(centre.z)
    }
    for (const child of object.children) visit(child)
  }
  visit(root)
  out.makeEmpty()
  if (pieces.length === 0) return

  // the middle of the heap: the piece in the middle along each direction
  const middle = (values: number[]) => values.slice().sort((a, b) => a - b)[values.length >> 1]
  const x = middle(xs), y = middle(ys), z = middle(zs)
  const one = new THREE.Box3()
  for (let i = 0; i < pieces.length; i++) {
    if (Math.hypot(xs[i] - x, ys[i] - y, zs[i] - z) > HEAP) continue
    const geometry = pieces[i].geometry
    if (!geometry.boundingBox) geometry.computeBoundingBox()
    out.union(one.copy(geometry.boundingBox!).applyMatrix4(pieces[i].matrixWorld))
  }
}

// where a box is on screen, as shares of the picture (0 left .. 1 right, 0 bottom .. 1 top)
const placeOnScreen = (box: THREE.Box3, camera: THREE.Camera, point: THREE.Vector3, out: Control['onScreen']) => {
  let left = Infinity, right = -Infinity, bottom = Infinity, top = -Infinity
  for (let i = 0; i < 8; i++) {
    point.set(i & 1 ? box.max.x : box.min.x, i & 2 ? box.max.y : box.min.y, i & 4 ? box.max.z : box.min.z).project(camera)
    left = Math.min(left, point.x); right = Math.max(right, point.x)
    bottom = Math.min(bottom, point.y); top = Math.max(top, point.y)
  }
  out.left = left * 0.5 + 0.5; out.right = right * 0.5 + 0.5
  out.bottom = bottom * 0.5 + 0.5; out.top = top * 0.5 + 0.5
}

// give every piece of a statue that has appeared its skin and its dots
const adopt = (root: THREE.Object3D, newcomer: THREE.Object3D | null, control: Control) => {
  root.traverse((object) => {
    const piece = object as THREE.Mesh
    if (!piece.isMesh || piece.userData.statueAdopted) return
    piece.userData.statueAdopted = true

    let isNewcomer = false
    for (let parent = piece.parent; parent; parent = parent.parent) if (parent === newcomer) { isNewcomer = true; break }
    const set = isNewcomer ? control.arriving : control.resident
    const original = piece.material as THREE.Material
    let skin = set.skins.get(original)
    if (!skin) { skin = makeSkin(original, control.shared, set.own); set.skins.set(original, skin) }
    piece.material = skin
    control.adopted.push({ piece, original })

    // Layer 1 is what step 1 of the drag draws: the statue's pieces and nothing else. A statue
    // that is still a drawing gives no light to trail, so its pieces join when it has landed.
    if (isNewcomer && control.arrival !== 'landed') control.waiting.push(piece)
    else piece.layers.enable(1)

    let geometry = control.dotGeometries.get(piece.geometry)
    if (!geometry) {
      // the same points as the piece, but only every few of them
      const all = piece.geometry.attributes.position
      const picked = new Uint32Array(Math.ceil(all.count / DOT_EVERY))
      for (let i = 0; i < picked.length; i++) picked[i] = i * DOT_EVERY
      geometry = new THREE.BufferGeometry()
      geometry.setAttribute('position', all)
      geometry.setIndex(new THREE.BufferAttribute(picked, 1))
      control.dotGeometries.set(piece.geometry, geometry)
    }
    const dots = new THREE.Points(geometry, control.dotsMaterial)
    dots.frustumCulled = false
    dots.visible = control.dotsVisible
    piece.add(dots)
    control.dots.push(dots)
  })
}

// ---- the weld ----

// where a shard stands in its statue
const placeIn = (piece: THREE.Object3D, statue: THREE.Object3D, out: THREE.Matrix4) => {
  out.copy(piece.matrix)
  for (let parent = piece.parent; parent && parent !== statue; parent = parent.parent) out.premultiply(parent.matrix)
  return out
}

// the shards of a statue: its meshes, without what a weld has put there
const shardsOf = (statue: THREE.Object3D) => {
  const pieces: THREE.Mesh[] = []
  statue.traverse((object) => {
    const piece = object as THREE.Mesh
    if (piece.isMesh && !piece.userData.statueWelded) pieces.push(piece)
  })
  return pieces
}

// Where the shards of a statue are, as one number: the same number twice means none has moved.
const poseOf = (statue: THREE.Object3D) => {
  let sum = 0
  for (const piece of shardsOf(statue)) for (const value of piece.matrixWorld.elements) sum += value
  return sum
}

// Begins to weld a statue. Nothing shows yet: the shards go on being drawn until every one of
// them has been welded (weldSome), then the weld takes their place (finishWeld).
const startWeld = (c: Control, statue: THREE.Object3D, camera: THREE.Camera) => {
  statue.updateWorldMatrix(true, true)
  const pieces = shardsOf(statue)
  // only shards as the model has them (plain numbers, drawn whole, already adopted); anything
  // else and the statue simply stays as it is
  const plain = (attribute: THREE.BufferAttribute | THREE.InterleavedBufferAttribute | undefined, size: number) =>
    attribute !== undefined && (attribute as THREE.BufferAttribute).isBufferAttribute === true && attribute.array instanceof Float32Array && !attribute.normalized && attribute.itemSize === size
  const fits = pieces.length > 0 && pieces.every((piece) => {
    const { attributes, groups, drawRange, index } = piece.geometry
    return piece.userData.statueAdopted && plain(attributes.position, 3) && plain(attributes.normal, 3) && attributes.normal.count === attributes.position.count
      && groups.length === 0 && drawRange.start === 0 && drawRange.count === Infinity && (index === null || index.itemSize === 1)
  })
  const weld: Weld = { statue, pieces, parts: new Map(), next: 0, done: !fits, made: [], geometries: [], hidden: [], stilled: [] }
  c.welds.push(weld)
  if (!fits) return

  // Nearest to the camera first. Within one mesh nothing sorts the shards any more, and what is
  // drawn in front first saves the work on what lies behind it.
  const eye = statue.worldToLocal(camera.getWorldPosition(new THREE.Vector3()))
  const centre = new THREE.Vector3(), place = new THREE.Matrix4()
  const away = new Map<THREE.Mesh, number>()
  for (const piece of pieces) {
    if (!piece.geometry.boundingSphere) piece.geometry.computeBoundingSphere()
    away.set(piece, centre.copy(piece.geometry.boundingSphere!.center).applyMatrix4(placeIn(piece, statue, place)).distanceToSquared(eye))
  }
  pieces.sort((a, b) => away.get(a)! - away.get(b)!)

  // room for each material's share
  const sizes = new Map<THREE.Material, { vertices: number, indices: number, picked: number, uv: boolean }>()
  for (const piece of pieces) {
    const skin = piece.material as THREE.MeshStandardMaterial
    let size = sizes.get(skin)
    // (the points' places in a picture are only needed by a material that has a picture)
    if (!size) sizes.set(skin, size = { vertices: 0, indices: 0, picked: 0, uv: Boolean(skin.map || skin.normalMap || skin.roughnessMap || skin.metalnessMap || skin.aoMap || skin.emissiveMap || skin.alphaMap || skin.bumpMap) })
    const count = piece.geometry.attributes.position.count
    size.vertices += count
    size.indices += piece.geometry.index ? piece.geometry.index.count : count
    size.picked += Math.ceil(count / DOT_EVERY)
    if (size.uv && !plain(piece.geometry.attributes.uv, 2)) size.uv = false
  }
  sizes.forEach((size, skin) => weld.parts.set(skin, {
    skin,
    position: new Float32Array(size.vertices * 3),
    normal: new Float32Array(size.vertices * 3),
    uv: size.uv ? new Float32Array(size.vertices * 2) : null,
    index: new Uint32Array(size.indices),
    picked: new Uint32Array(size.picked),
    vertexAt: 0, indexAt: 0, pickedAt: 0,
  }))
}

// Welds as many more shards as fit into this frame's share of time. Each shard's points are
// written where the shard stands in the statue, and the directions its surface faces are turned
// with it, so the welded mesh is lit exactly as the shard was.
const weldSome = (c: Control, weld: Weld) => {
  const until = performance.now() + WELD_BUDGET
  const place = new THREE.Matrix4(), turn = new THREE.Matrix3()
  while (weld.next < weld.pieces.length) {
    const piece = weld.pieces[weld.next++]
    const part = weld.parts.get(piece.material as THREE.Material)!
    const geometry = piece.geometry
    const from = geometry.attributes.position.array as Float32Array, facing = geometry.attributes.normal.array as Float32Array
    const count = geometry.attributes.position.count, first = part.vertexAt
    const e = placeIn(piece, weld.statue, place).elements, n = turn.getNormalMatrix(place).elements
    for (let i = 0; i < count; i++) {
      const at = i * 3, to = (first + i) * 3
      const x = from[at], y = from[at + 1], z = from[at + 2]
      part.position[to] = e[0] * x + e[4] * y + e[8] * z + e[12]
      part.position[to + 1] = e[1] * x + e[5] * y + e[9] * z + e[13]
      part.position[to + 2] = e[2] * x + e[6] * y + e[10] * z + e[14]
      const a = facing[at], b = facing[at + 1], d = facing[at + 2]
      const nx = n[0] * a + n[3] * b + n[6] * d, ny = n[1] * a + n[4] * b + n[7] * d, nz = n[2] * a + n[5] * b + n[8] * d
      const length = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1
      part.normal[to] = nx / length
      part.normal[to + 1] = ny / length
      part.normal[to + 2] = nz / length
    }
    if (part.uv) part.uv.set(geometry.attributes.uv.array as Float32Array, first * 2)
    if (geometry.index) {
      const corners = geometry.index.array
      for (let i = 0; i < corners.length; i++) part.index[part.indexAt + i] = corners[i] + first
      part.indexAt += corners.length
    } else {
      for (let i = 0; i < count; i++) part.index[part.indexAt + i] = first + i
      part.indexAt += count
    }
    // the same points as the shard's own dots (see adopt)
    const picked = Math.ceil(count / DOT_EVERY)
    for (let i = 0; i < picked; i++) part.picked[part.pickedAt + i] = first + i * DOT_EVERY
    part.pickedAt += picked
    part.vertexAt += count
    if (performance.now() > until) return
  }
  finishWeld(c, weld)
}

// The weld takes the place of the shards: one mesh and one set of dots for each material, in
// the statue, and what they stand in for is hidden.
const finishWeld = (c: Control, weld: Weld) => {
  const landed = weld.statue !== c.newcomerBody || c.arrival === 'landed'
  const before = weld.statue.children.slice()
  weld.parts.forEach((part) => {
    const position = new THREE.BufferAttribute(part.position, 3)
    const geometry = new THREE.BufferGeometry()
    geometry.setAttribute('position', position)
    geometry.setAttribute('normal', new THREE.BufferAttribute(part.normal, 3))
    if (part.uv) geometry.setAttribute('uv', new THREE.BufferAttribute(part.uv, 2))
    geometry.setIndex(new THREE.BufferAttribute(part.index, 1))
    const mesh = new THREE.Mesh(geometry, part.skin)
    const dotGeometry = new THREE.BufferGeometry()
    dotGeometry.setAttribute('position', position)
    dotGeometry.setIndex(new THREE.BufferAttribute(part.picked, 1))
    const dots = new THREE.Points(dotGeometry, c.dotsMaterial)
    dots.frustumCulled = false
    dots.visible = c.dotsVisible

    geometry.computeBoundingSphere()
    for (const made of [mesh, dots]) {
      made.userData.statueWelded = true
      made.userData.statueAdopted = true
      made.matrixAutoUpdate = false
      // Whoever measures the statue measures its shards, as before (Box3.setFromObject does
      // not skip what is hidden); an empty box keeps the weld out of that sum.
      made.geometry.boundingBox = new THREE.Box3()
      weld.statue.add(made)
      weld.made.push(made)
      weld.geometries.push(made.geometry)
    }
    // (layer 1 is what the drag draws: a statue that is still a drawing joins when it has landed)
    if (landed) mesh.layers.enable(1)
    else c.waiting.push(mesh)
    c.dots.push(dots)
  })
  for (const object of before) {
    if (!object.visible) continue
    object.visible = false
    weld.hidden.push(object)
    // (nothing in there moves any more within the statue)
    object.traverse((inner) => { if (inner.matrixAutoUpdate) { inner.matrixAutoUpdate = false; weld.stilled.push(inner) } })
  }
  weld.parts.clear()
  weld.done = true
}

// Give everything back: the pieces get their own materials again and lose their dots, and what
// was made for them is released. The control must not be used after this; the scene starts a
// new one on its next frame and adopts the pieces afresh.
// (It has to be this thorough. In development React runs a component's clean-up without
// removing the component: once right after the start, to check that effects can be repeated,
// and again whenever a file is saved while the page is open. A clean-up that released the dots
// but left the pieces marked as adopted left the statue without dots from then on.)
const release = (c: Control) => {
  c.welds.forEach((weld) => {
    weld.made.forEach((made) => made.removeFromParent())
    weld.geometries.forEach((geometry) => geometry.dispose())
    weld.hidden.forEach((object) => { object.visible = true })
    weld.stilled.forEach((object) => { object.matrixAutoUpdate = true })
  })
  c.adopted.forEach(({ piece, original }) => {
    piece.material = original
    piece.layers.disable(1)
    delete piece.userData.statueAdopted
  })
  c.dots.forEach((dots) => dots.removeFromParent())
  // (the points themselves belong to the statue's pieces: taken out first, so that they stay)
  c.dotGeometries.forEach((geometry) => { geometry.deleteAttribute('position'); geometry.dispose() })
  c.resident.skins.forEach((skin) => skin.dispose())
  c.arriving.skins.forEach((skin) => skin.dispose())
  c.dotsMaterial.dispose()
  c.drag.lit.dispose()
  c.drag.trail.dispose()
  c.drag.litMaterial.dispose()
  c.drag.trailMaterial.dispose()
  c.drag.overMaterial.dispose()
  c.drag.quad.geometry.dispose()
}

const smooth = (x: number) => { const t = Math.min(1, Math.max(0, x)); return t * t * (3 - 2 * t) }

// one frame of everything that is not drawing: who has which skin, the arrival, where the drag
// is and how strong, the cut
// travel: how far the cut has got (0 = no cut, 1 = at the floor); the page says so
// fallTakes: how long the first statue takes to fall apart, in seconds
const advance = (c: Control, root: THREE.Object3D, newcomer: THREE.Object3D | null, state: RootState, delta: number, asked: { current: boolean }, onLanded: () => void, travel: { current: number }, fallTakes: number) => {
  c.amount = 0
  c.frame++
  c.lived += delta

  // the camera: has it moved, and how much further away is it than at the start
  c.cameraMoved = !c.cameraWas.equals(state.camera.matrixWorld)
  if (c.cameraMoved) {
    c.cameraWas.copy(state.camera.matrixWorld)
    c.changing = Math.max(c.changing, 0.25)
  }
  const distance = state.camera.position.length()
  if (c.startDistance === 0) c.startDistance = distance
  c.closeness = c.startDistance / Math.max(distance, 0.001)

  if (c.frame % 20 === 1) {
    adopt(root, newcomer, c)
    // the lamps have to be on layer 1 as well, or step 1 of the drag would be drawn in the dark
    if (!c.lampsMarked) state.scene.traverse((object) => { if ((object as THREE.Light).isLight) { object.layers.enable(1); c.lampsMarked = true } })

    if (WELD) {
      // the statue that arrives is one body from the moment it is there
      c.newcomerBody = newcomer?.children[0] ?? null
      if (c.newcomerBody && !c.welds.some((weld) => weld.statue === c.newcomerBody)) startWeld(c, c.newcomerBody, state.camera)
      // the first statue is one once it has fallen apart and its shards lie still
      const heap = root.children.find((child) => child !== newcomer)
      if (heap && !c.welds.some((weld) => weld.statue === heap)) {
        const pose = poseOf(heap)
        if (c.lived > fallTakes + 0.3 && pose === c.heapPose) startWeld(c, heap, state.camera)
        c.heapPose = pose
      }
    }
  }
  const welding = c.welds.find((weld) => !weld.done)
  if (welding) weldSome(c, welding)
  if (c.dots.length === 0) return
  const body = newcomer?.children[0]
  if (c.frame % 30 === 2 || c.statue.isEmpty()) {
    // the drag works on the statue that arrived once it has landed, until then on the first one
    if (body && c.arrival === 'landed') c.statue.setFromObject(body)
    else heapOf(root, newcomer, c.statue)
  }
  if (!c.statue.isEmpty()) placeOnScreen(c.statue, state.camera, c.point, c.onScreen)
  // the cut travels from the top of the statue to the floor
  const floor = FLOOR, crown = c.statue.isEmpty() ? 1 : c.statue.max.y

  const step = delta > 0.05 ? 0.05 : delta
  c.time += step
  c.dotsMaterial.uniforms.uStatueDotSize.value = DOT_SIZE * state.viewport.dpr

  // The lamps follow the pointer and take about a second to catch up with it. For that long
  // the light on the statue changes.
  if (c.changing > 0) c.changing -= step
  if (state.pointer.x !== c.pointerX || state.pointer.y !== c.pointerY) {
    c.pointerX = state.pointer.x
    c.pointerY = state.pointer.y
    c.changing = Math.max(c.changing, 1)
  }

  // 1. the second statue falls in as a drawing; when it has landed it becomes real.
  //    The physics moves the statue by writing its matrix, so its height is read from there;
  //    and it has a pace of its own, so only the frames in which it moved the statue count.
  if (body && c.arrival === 'waiting') {
    if (c.frame === 1) {
      // It is there on this control's very first frame, so it arrived under an earlier one
      // (see release): it has landed long ago and is no drawing.
      c.arrival = 'landed'
      c.arriving.own.uStatueArriving.value = 0
      c.waiting.forEach((piece) => piece.layers.enable(1))
      c.waiting.length = 0
    } else {
      c.arrival = 'falling'
      c.lastHeight = body.matrix.elements[13]
    }
  }
  if (body && c.arrival === 'falling') {
    c.sinceAppeared += step
    c.sinceMoved += step
    const height = body.matrix.elements[13]
    if (height !== c.lastHeight) {
      const speed = (height - c.lastHeight) / Math.max(c.sinceMoved, 0.001)
      c.lastHeight = height
      c.sinceMoved = 0
      if (speed < c.fastestFall) c.fastestFall = speed
      c.slowMoves = speed > -0.3 ? c.slowMoves + 1 : 0
    }
    // landed: it was falling fast, and now it hardly falls any more or has stopped
    if ((c.fastestFall < -2 && (c.slowMoves >= 2 || c.sinceMoved > 0.12)) || c.sinceAppeared > 4) {
      c.arrival = 'landed'
      // it rocks for a while after landing, and turns from drawing to marble
      c.changing = Math.max(c.changing, 3)
      c.waiting.forEach((piece) => piece.layers.enable(1))
      c.waiting.length = 0
      c.statue.setFromObject(body)
      placeOnScreen(c.statue, state.camera, c.point, c.onScreen)
      // the sweep runs down it
      c.doing = 'sweep'
      c.since = -0.15
      onLanded()
    }
  }
  if (c.arrival === 'landed') {
    const own = c.arriving.own
    own.uStatueArriving.value += (0 - own.uStatueArriving.value) * Math.min(1, step * 3.5)
  }

  // 2. a cut moves down the statue: solid below it, dots above. The page says how far it has got.
  const part = Math.min(1, Math.max(0, travel.current))
  const cut = part <= 0 ? 1000 : crown + 0.15 - (crown - floor + 0.3) * part * part * (3 - 2 * part)
  c.shared.uStatueCut.value = cut
  if ((cut < 999) !== c.dotsVisible) {
    c.dotsVisible = cut < 999
    c.dots.forEach((dots) => { dots.visible = c.dotsVisible })
  }
  // (0.42: so that the speed means the same as when it was measured on the page's scroll)
  const speed = Math.abs(part - c.lastPart) * 0.42 / Math.max(step, 0.001)
  c.lastPart = part
  c.cutMoving += (Math.min(1, speed * 1.5) - c.cutMoving) * Math.min(1, step * 6)
  if (cut < 999 && speed > 0) c.changing = Math.max(c.changing, 0.3)

  // while anything about the lit statue changes, its small picture is out of date (also when
  // the drag is not showing just now: it has to be drawn again before the drag comes back)
  if (c.changing > 0) c.drag.litFresh = false

  // 3. the drag: where its zone is, how strong it is and to which side the light trails
  if (c.calm) return
  if (asked.current) { c.doing = 'sweep'; c.since = 0 }
  asked.current = false
  const { bottom, top } = c.onScreen
  const tall = top - bottom
  c.since += step

  if (c.doing === 'sweep') {
    // quick: it comes up at once, runs from above the statue down to a third of its height, and goes
    const u = c.since / DRAG_SWEEP
    c.amount = u < 0 ? 0 : smooth(u / 0.25) * (1 - smooth((u - 0.6) / 0.4))
    c.zone = bottom + tall * (1.25 - 0.9 * (1 - (1 - Math.min(1, Math.max(0, u) / 0.9)) ** 2))
    c.turn = c.side
    if (u >= 1) { c.doing = 'round'; c.since = -0.3; c.from = DRAG_START[0] + (DRAG_START[1] - DRAG_START[0]) * Math.random() }
  } else {
    // slow: it comes up, stays and goes, drifting down the statue all the while; in its second
    // half the side turns, so the trail shrinks to nothing and grows out the other way
    const [up, stay, go, pause] = DRAG_ROUND
    const t = c.since, on = up + stay + go
    c.amount = t < 0 ? 0 : t < up ? smooth(t / up) : t < up + stay ? 1 : 1 - smooth((t - up - stay) / go)
    c.zone = bottom + tall * (c.from - DRAG_DRIFT * Math.max(0, t))
    c.turn = c.side * (1 - 2 * Math.min(1, Math.max(0, (t / on - 0.5) / 0.43)))
    if (t >= on + pause) {
      // the next round starts on the side this one ended on
      c.side = -c.side
      c.since = 0
      c.from = DRAG_START[0] + (DRAG_START[1] - DRAG_START[0]) * Math.random()
    }
  }

  // while the cut is on the statue the drag is there: the statue is brightest right at it
  if (cut < 999) {
    c.statue.getCenter(c.point)
    c.point.y = cut
    c.point.project(state.camera)
    const at = c.point.y * 0.5 + 0.5
    if (at > -0.2 && at < 1.2) {
      const share = 0.45 + 0.55 * c.cutMoving
      c.zone += (at - c.zone) * Math.min(1, share * 1.5)
      c.amount = Math.max(c.amount, share)
      if (Math.abs(c.turn) < 0.6) c.turn = c.side * 0.6
    }
  }
}

// the three steps of the drag that come before the scene is drawn: 1 and 2
const drawTrail = (c: Control, state: RootState) => {
  const drag = c.drag, gl = state.gl
  // the small pictures are as large as the canvas is in pixels of the page (the trail a quarter
  // of that across: it is soft that way anyhow)
  const width = Math.max(4, Math.round(state.size.width)), height = Math.max(4, Math.round(state.size.height))
  if (drag.lit.width !== width || drag.lit.height !== height) {
    drag.lit.setSize(width, height)
    drag.trail.setSize(Math.ceil(width / 4), height)
    drag.litFresh = false
  }

  // step 1, only when the statue may look different from the last time
  drag.framesSinceLit++
  // (every other frame while the camera moves: the picture has to stay on the statue, and one
  // frame late is a few pixels at most, which a soft trail does not show)
  if (!drag.litFresh && drag.framesSinceLit >= (c.cameraMoved ? 2 : DRAG_LIGHT_EVERY)) {
    const camera = state.camera, scene = state.scene
    const layers = camera.layers.mask, override = scene.overrideMaterial
    camera.layers.set(1)
    scene.overrideMaterial = drag.litMaterial
    gl.setRenderTarget(drag.lit)
    gl.render(scene, camera)
    scene.overrideMaterial = override
    camera.layers.mask = layers
    drag.framesSinceLit = 0
    drag.litFresh = c.changing <= 0
  }

  // step 2, over the rows of the zone
  const { left, right, bottom, top } = c.onScreen
  const spread = DRAG_SPREAD * (top - bottom)
  // (further than this from the middle of the zone the trail is too short to be seen)
  const low = Math.max(0, c.zone - spread * 1.9), high = Math.min(1, c.zone + spread * 1.9)
  // (a statue seen from further away is smaller, and its trail with it)
  const reach = Math.min(DRAG_REACH * height / width, DRAG_REACH_ACROSS) * (c.doing === 'sweep' ? DRAG_REACH_SWEEP : 1) * Math.min(1.3, Math.max(0.35, c.closeness))
  // across: the statue, and on the side the light trails to, as far as it reaches
  const from = Math.max(0, left - (c.turn > 0 ? reach : 0) - 0.02), to = Math.min(1, right + (c.turn < 0 ? reach : 0) + 0.02)
  const edge = drag.trailMaterial.uniforms.uEdge.value as THREE.Vector4
  edge.set(from * 2 - 1, low * 2 - 1, to * 2 - 1, high * 2 - 1)
  drag.overMaterial.uniforms.uEdge.value.copy(edge)

  const trail = drag.trailMaterial.uniforms
  trail.uPixel.value.set(1 / drag.trail.width, 1 / drag.trail.height)
  trail.uPageHeight.value = height
  trail.uAmount.value = c.amount
  trail.uZone.value = c.zone
  trail.uSpread.value = spread
  trail.uReach.value = reach * c.turn
  drag.quad.material = drag.trailMaterial
  gl.setRenderTarget(drag.trail)
  gl.render(drag.scene, drag.camera)
  gl.setRenderTarget(null)

  // the face is known once the second statue stands; before that nothing is spared
  const face = drag.overMaterial.uniforms.uFace.value as THREE.Vector4
  if (c.arrival === 'landed') face.set(left + (right - left) * FACE[0], bottom + (top - bottom) * FACE[1], (right - left) * FACE[2], (top - bottom) * FACE[3])
  else face.set(0.5, 0.5, 0.0001, 0.0001)
}

// step 3, right after the scene has been drawn
const drawOver = (c: Control, state: RootState) => {
  const drag = c.drag, gl = state.gl
  gl.getDrawingBufferSize(drag.size)
  drag.overMaterial.uniforms.uPixel.value.set(1 / drag.size.x, 1 / drag.size.y)
  drag.quad.material = drag.overMaterial
  const clears = gl.autoClear
  gl.autoClear = false
  gl.render(drag.scene, drag.camera)
  gl.autoClear = clears
}

// travel says how far the cut has got (see advance); lamps are the page's two lamps
export const StatueScene = ({ onLanded, travel, lamps }: { onLanded: () => void, travel: React.RefObject<number>, lamps: React.ReactNode }) => {
  const statues = useRef<THREE.Group>(null)
  const newcomer = useRef<THREE.Group>(null)
  const control = useRef<Control | null>(null)
  const sweepAsked = useRef(false)
  const [second, setSecond] = useState(false)
  const { animations } = useGLTF(MODEL) as unknown as { animations: THREE.AnimationClip[] }
  const fallTakes = animations.reduce((longest, clip) => Math.max(longest, clip.duration), 0)

  // the second statue arrives about five seconds after the first
  useEffect(() => {
    const id = setTimeout(() => setSecond(true), 5000)
    return () => clearTimeout(id)
  }, [])

  // g: the sweep right now, to look at it without waiting
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => { if (event.key === 'g') sweepAsked.current = true }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  useEffect(() => {
    return () => {
      if (control.current) release(control.current)
      control.current = null
    }
  }, [])

  // The 1 at the end means: this draws the frame itself. The two small pictures of the drag
  // first, then the scene as it is, then the trail over it.
  useFrame((state, delta) => {
    // ask for the next frame ourselves. The canvas only draws on request, and the physics,
    // which would do the asking otherwise, goes quiet once the statue has come to rest.
    state.invalidate()

    const root = statues.current
    const c = root ? (control.current ??= makeControl()) : null
    if (c && root) advance(c, root, newcomer.current, state, delta, sweepAsked, onLanded, travel, fallTakes)

    const dragging = c !== null && c.amount > 0.004 && Math.abs(c.turn) > 0.01
    if (c && dragging) drawTrail(c, state)
    state.gl.render(state.scene, state.camera)
    if (c && dragging) drawOver(c, state)
  }, 1)

  return (
    <>
      {lamps}

      {/* allowSleep: the statue comes to rest instead of creeping on the unseen box under it */}
      <Physics allowSleep>
        <group ref={statues}>
          <group ref={newcomer}>
            {second ? <Head playAnim={false} scale={0.025} dispose={null} /> : null}
          </group>
          <Head playAnim={true} scale={0.025} position={[-3,-1.5,-0.4]} rotation={[0, 1.2, 0]} dispose={null} />
        </group>
        <Ground />
      </Physics>
    </>
  )
}
