import {
  DoubleSide, Group, Matrix4, Mesh, OrthographicCamera, RepeatWrapping, RingGeometry, Scene,
  ShaderMaterial, SphereGeometry, TextureLoader, Vector3, WebGLRenderer,
} from 'three'
import { atlasAsset } from '../../../shared/atlasAssets'
import { flattening, tilts, atmosphere, rotationOffset } from './globe'

let capacity = 1024
let renderer
const loader = new TextureLoader()

function sharedRenderer() {
  if (renderer) return renderer
  const canvas = document.createElement('canvas')
  const context = canvas.getContext('webgl2', { alpha: true, antialias: true })
  if (!context) throw new Error('WebGL 2 no disponible')
  renderer = new WebGLRenderer({ canvas, context, alpha: true, antialias: true })
  renderer.setSize(capacity, capacity, false)
  renderer.setScissorTest(true)
  return renderer
}

const vertexShader = `
  varying vec3 local;
  varying vec2 coords;
  void main() {
    local = position;
    coords = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
  }`

const surfaceShader = `
  varying vec3 local;
  varying vec2 coords;
  uniform vec3 light, eye, glow;
  uniform float phase, drift, flatness;
  uniform sampler2D surfaceMap, ringMap, nightMap, clouds;
  void main() {
    vec2 p = coords + vec2(phase, 0.);
    vec3 color = texture2D(surfaceMap, p).rgb;
    vec3 n = normalize(local / vec3(1., flatness, 1.));
    float facing = max(0., dot(n, eye));
    #ifdef STAR
      gl_FragColor = vec4(color * (.74 + .4 * facing), 1.);
      return;
    #endif
    #ifdef ROCK
      vec2 stepUV = vec2(.0015, .003);
      vec3 west = texture2D(surfaceMap, p - vec2(stepUV.x, 0.)).rgb;
      vec3 east = texture2D(surfaceMap, p + vec2(stepUV.x, 0.)).rgb;
      vec3 south = texture2D(surfaceMap, p - vec2(0., stepUV.y)).rgb;
      vec3 north = texture2D(surfaceMap, p + vec2(0., stepUV.y)).rgb;
      vec3 tangent = normalize(vec3(-n.z, 0., n.x) + vec3(.00001, 0., 0.));
      n = normalize(n + .34 * (tangent * (west.r - east.r) + cross(tangent,n) * (south.r - north.r)));
      color += .48 * (color - .25 * (west + east + south + north));
    #endif
    float incidence = dot(n, light);
    float shadow = 1.;
    #ifdef RINGS
      vec3 pos = local * vec3(1., flatness, 1.);
      float t = -pos.y / (abs(light.y) < .001 ? .001 : light.y);
      float r = (length((pos + t * light).xz) - 1.11) / 1.19;
      float opacity = texture2D(ringMap, vec2(r, .5)).a;
      if (t > 0. && r > 0. && r < 1.) shadow -= .59 * opacity;
    #endif
    #ifdef EARTH
      float cover = texture2D(clouds, p + vec2(drift, 0.)).r;
      color = mix(color, vec3(1.), .92 * cover);
    #endif
    color *= .105 + 1.04 * sqrt(max(0., incidence)) * shadow;
    #ifdef EARTH
      color += texture2D(nightMap, p).rgb * (1. - smoothstep(-.26, .1, incidence)) * (1. - .6 * cover);
    #endif
    color += glow * pow(1. - facing, 3.) * (.15 + max(0., incidence));
    gl_FragColor = vec4(color, 1.);
  }`

const ringShader = `
  varying vec3 local;
  uniform sampler2D ringMap;
  uniform vec3 light;
  void main() {
    float r = (length(local.xz) - 1.11) / 1.19;
    vec4 band = texture2D(ringMap, vec2(r, .5));
    float t = max(0., -dot(light, local));
    float d = length((local + light * t) / vec3(1., .91, 1.));
    float lit = mix(.17, 1., smoothstep(.97, 1.04, d));
    vec3 dust = vec3(1., .915, .79) * (.27 + .99 * band.r);
    gl_FragColor = vec4(dust * lit, band.a * .92);
  }`

const detailed = new Set(['tierra', 'mercurio', 'marte', 'jupiter', 'saturno', 'luna', 'sol'])

export async function makePlanet(canvas, id, size, real = false) {
  const gpu = sharedRenderer()
  const scene = new Scene()
  const earth = id === 'tierra', rings = id === 'saturno'
  const radius = rings ? 2.34 : real ? 1.015 : id === 'sol' ? 1.23 : 1.09
  const camera = new OrthographicCamera(-radius, radius, radius, -radius, .1, 12)
  camera.position.z = 6
  const axis = new Group()
  axis.rotation.set(rings ? .35 : .1, 0, -(tilts[id] || 0) * Math.PI / 180, 'ZXY')
  const inverse = axis.quaternion.clone().invert()
  scene.add(axis)
  const textures = []
  async function load(file) {
    const map = await loader.loadAsync(atlasAsset('surfaces/' + file))
    if (file.endsWith('.jpg')) map.wrapS = RepeatWrapping
    map.anisotropy = Math.min(8, gpu.capabilities.getMaxAnisotropy())
    textures.push(map)
    return map
  }
  const [surface, ring, night, clouds] = await Promise.all([
    load(id + '.jpg'), rings && load('anillos.png'), earth && load('noche.jpg'), earth && load('nubes.jpg'),
  ])
  const light = new Vector3()
  const uniforms = {
    light: { value: light }, eye: { value: new Vector3(0,0,1).applyQuaternion(inverse) },
    surfaceMap: { value: surface }, ringMap: { value: ring || null },
    nightMap: { value: night || null }, clouds: { value: clouds || null },
    glow: { value: new Vector3(...(atmosphere[id] || [0,0,0])).divideScalar(255) },
    phase: { value: 0 }, drift: { value: 0 }, flatness: { value: flattening[id] ?? 1 },
  }
  const defines = {}
  if (earth) defines.EARTH = 1
  if (rings) defines.RINGS = 1
  if (id === 'sol') defines.STAR = 1
  if (['luna', 'mercurio', 'ceres', 'marte', 'pluton'].includes(id)) defines.ROCK = 1
  const planet = new Mesh(new SphereGeometry(1, 96, 64),
    new ShaderMaterial({ vertexShader, fragmentShader: surfaceShader, uniforms, defines }))
  planet.scale.y = uniforms.flatness.value
  axis.add(planet)
  if (rings) {
    const geometry = new RingGeometry(1.11, 2.3, 384).rotateX(-Math.PI / 2)
    axis.add(new Mesh(geometry, new ShaderMaterial({
      uniforms, vertexShader, fragmentShader: ringShader, transparent: true, side: DoubleSide, depthWrite: false,
    })))
  }

  // One GPU context serves all visible markers. Copy just the rendered viewport.
  const n = real ? Math.min(size, 2048) : Math.min(1024, rings ? Math.round(size * 1.65) : size)
  if (n > capacity) {
    capacity = 2048
    gpu.setSize(capacity, capacity, false)
  }
  canvas.width = canvas.height = n
  const ctx = canvas.getContext('2d')
  function render(time, rotation, sunlight) {
    if (real && sunlight?.pole) {
      const pole = new Vector3(...sunlight.pole).normalize()
      const prime = new Vector3(...sunlight.prime).normalize().applyAxisAngle(pole, sunlight.angle)
      const side = new Vector3().crossVectors(prime, pole).normalize()
      prime.crossVectors(pole, side)
      axis.quaternion.setFromRotationMatrix(new Matrix4().makeBasis(prime, pole, side))
      inverse.copy(axis.quaternion).invert()
      uniforms.eye.value.set(0, 0, 1).applyQuaternion(inverse)
    }
    if (sunlight) light.set(sunlight.x, -sunlight.y, sunlight.z ?? .65)
    else light.set(-.54, .37, .79)
    light.normalize().applyQuaternion(inverse)
    uniforms.phase.value = real ? 0 : (rotationOffset(id, time, rotation) + (id === 'pluton' ? .64 : .25)) % 1
    uniforms.drift.value = (time / 570000 + rotation * .035) % 1
    gpu.setViewport(0, 0, n, n)
    gpu.setScissor(0, 0, n, n)
    gpu.render(scene, camera)
    ctx.clearRect(0, 0, n, n)
    ctx.drawImage(gpu.domElement, 0, capacity - n, n, n, 0, 0, n, n)
  }
  let disposed = false
  let upgrade
  if (real && size >= 768 && detailed.has(id)) {
    upgrade = setTimeout(async () => {
      try {
        const map = await load('hd/' + id + '.jpg')
        if (disposed) return map.dispose()
        uniforms.surfaceMap.value = map
        surface.dispose()
      } catch {
        // The base texture remains available offline.
      }
    }, 300)
  }
  render.dispose = () => {
    disposed = true
    clearTimeout(upgrade)
    textures.forEach(texture => texture.dispose())
    axis.children.forEach(mesh => {
      mesh.geometry.dispose()
      mesh.material.dispose()
    })
    gpu.renderLists.dispose()
  }
  return render
}
