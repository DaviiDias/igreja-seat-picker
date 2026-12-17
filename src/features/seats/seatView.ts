import * as THREE from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js'
import js from 'three/examples/jsm/libs/draco/gltf/draco_wasm_wrapper.js?url'
import wasm from 'three/examples/jsm/libs/draco/gltf/draco_decoder.wasm?url'
import url from './model/tambore.glb?url'
import views from './model/views.json'
import { kindOf } from './venue'

const positions: Record<string, typeof views.seats['A-101']> = views.seats
const scales: Record<string, number> = views.lightmapScale
const ease = (t: number) => t * t * (3 - 2 * t)

async function loadRoom() {
  const decoder = new DRACOLoader().setDecoderPath({ js, wasm })
  try {
    const { scene } = await new GLTFLoader().setDRACOLoader(decoder).loadAsync(url)
    return scene
  } finally {
    decoder.dispose()
  }
}
let room: ReturnType<typeof loadRoom> | undefined

function surface(src: THREE.MeshStandardMaterial) {
  const [name, owner] = src.name.split('@')
  // The GLB stores baked indirect lighting in its second UV channel.
  if (src.aoMap) {
    const lightMap = src.aoMap
    lightMap.colorSpace = THREE.SRGBColorSpace
    lightMap.channel = 1
    lightMap.needsUpdate = true
    return new THREE.MeshBasicMaterial({
      map: src.map, color: src.map ? 0xffffff : src.color,
      lightMap, lightMapIntensity: Math.PI * (scales[owner?.toLowerCase()] ?? 1),
    })
  }
  if (name === 'LEDScreen') return new THREE.MeshBasicMaterial({ map: src.emissiveMap })
  if (name === 'Glass') return new THREE.MeshBasicMaterial({ color: 0x91a7be, transparent: true, opacity: .085, depthWrite: false, side: THREE.DoubleSide })
  if (src.emissiveIntensity && src.emissive.getHex()) {
    return new THREE.MeshBasicMaterial({ color: src.emissive.clone().multiplyScalar(src.emissiveIntensity) })
  }
  return new THREE.MeshPhongMaterial({ map: src.map, color: src.color, specular: 0x24242a, shininess: 18 })
}

export async function mount(canvas: HTMLCanvasElement, id: string, signal: AbortSignal) {
  const seat = positions[id]
  if (!seat || !canvas.getContext('webgl2', { antialias: true })) throw new Error('3D indisponível')
  room ??= loadRoom().catch(error => { room = undefined; throw error })
  const source = await room
  if (signal.aborted) return
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true })
  renderer.setPixelRatio(Math.min(2, devicePixelRatio))
  renderer.toneMapping = THREE.AgXToneMapping
  renderer.toneMappingExposure = 1.3
  const scene = new THREE.Scene()
  const camera = new THREE.PerspectiveCamera(60, 1, .05, 200)
  const eye = new THREE.Vector3().fromArray(seat.eye)
  const start = new THREE.Vector3().fromArray(views.overview)
  const target = new THREE.Vector3().fromArray(views.target)
  camera.position.copy(eye)
  camera.lookAt(target)
  const facing = new THREE.Euler().setFromQuaternion(camera.quaternion, 'YXZ')
  camera.position.copy(start)
  camera.lookAt(target)
  const from = camera.quaternion.clone()
  const distance = start.distanceTo(eye)
  const upper = id[0] >= 'K'
  // Approach rear seats below the balcony lip; land from above on the mezzanine.
  const landing = eye.clone()
  landing.y += Math.min(distance * .18, upper ? .58 : 1.16)
  if (!upper) landing.z = Math.min(landing.z, start.z - 1)
  const path = new THREE.QuadraticBezierCurve3(start, landing, eye)
  const duration = Math.min(1800, 530 + 66 * distance)
  let flying = !window.matchMedia('(prefers-reduced-motion: reduce)').matches
  let previous: number | undefined
  let elapsed = 0
  const destination = new THREE.Quaternion()
  const root = source.clone()
  scene.add(root, new THREE.HemisphereLight(0xfffafa, 0x938982, 1.9))
  for (const [z, power] of [[-12, 2.2], [20, .95]]) {
    const light = new THREE.DirectionalLight(0xfff4ea, power)
    light.position.set(0, 10, z)
    scene.add(light)
  }

  const materials = new Set<THREE.Material>()
  const instances: THREE.InstancedMesh[] = []
  const dispose = () => {
    for (const part of instances) part.dispose()
    for (const material of materials) material.dispose()
    renderer.dispose()
  }
  signal.addEventListener('abort', dispose, { once: true })
  const entries = Object.entries(positions).filter(([key]) => key !== id && kindOf.get(key) !== 'wheelchair')
  const levels = entries.map(([, p]) => p.light.reduce((a, b) => a + b) / 3).sort((a, b) => a - b)
  const median = levels[Math.floor(levels.length / 2)] || 1
  const pose = new THREE.Object3D()
  root.traverse(mesh => {
    if (!(mesh instanceof THREE.Mesh)) return
    const material = surface(mesh.material)
    materials.add(material)
    const proto = mesh.parent === root ? mesh.name : mesh.parent?.name
    if (!proto?.startsWith('proto_')) {
      mesh.material = material
      return
    }
    mesh.visible = false
    const kind = proto === 'proto_seat_wide' ? 'wide' : 'regular'
    const chairs = entries.filter(([key]) => kindOf.get(key) === kind)
    const part = new THREE.InstancedMesh(mesh.geometry, material, chairs.length)
    chairs.forEach(([, p], i) => {
      pose.position.fromArray(p.pos)
      pose.rotation.y = p.yaw
      pose.scale.x = p.widthScale
      pose.updateMatrix()
      part.setMatrixAt(i, pose.matrix)
      const brightness = p.light.reduce((a, b) => a + b) / (3 * median)
      const f = Math.pow(THREE.MathUtils.clamp(brightness, .4, 2.2), .55)
      part.setColorAt(i, new THREE.Color(f * 1.04, f, f * .94))
    })
    instances.push(part)
    scene.add(part)
  })

  let yaw = 0, pitch = 0, frame = 0
  function draw(now: number) {
    frame = 0
    if (signal.aborted) return
    camera.rotation.set(facing.x + pitch, facing.y + yaw, 0, 'YXZ')
    if (flying) {
      // Shader compilation or a suspended tab must not skip the flight.
      elapsed += Math.min(80, now - (previous ?? now))
      previous = now
      const t = Math.min(1, elapsed / duration)
      path.getPointAt(ease(t), camera.position)
      destination.copy(camera.quaternion)
      camera.quaternion.slerpQuaternions(from, destination, ease(Math.min(1, t * 1.15)))
      flying = t < 1
    } else {
      camera.position.copy(eye)
    }
    renderer.render(scene, camera)
    if (flying) frame = requestAnimationFrame(draw)
  }
  function schedule() {
    if (!frame) frame = requestAnimationFrame(draw)
  }
  function resize() {
    const w = canvas.clientWidth || 1, h = canvas.clientHeight || 1
    renderer.setSize(w, h, false)
    camera.aspect = w / h
    camera.fov = THREE.MathUtils.clamp(360 / Math.PI * Math.atan(1.05 / camera.aspect), 42, 91)
    camera.updateProjectionMatrix()
    schedule()
  }
  resize()
  const observer = new ResizeObserver(resize)
  observer.observe(canvas)
  signal.addEventListener('abort', () => { observer.disconnect(); cancelAnimationFrame(frame) }, { once: true })
  return {
    look(dx: number, dy: number) {
      yaw += dx
      pitch = THREE.MathUtils.clamp(pitch + dy, -1.15, 1.15)
      schedule()
    },
    reset() { flying = false; yaw = pitch = 0; schedule() },
  }
}
