import * as THREE from 'three'
import { panoramaFaces } from './media'

// Six 90° Cycles renders taken from the seat (front faces the stage), shown as the inside of a cube.
// The view opens level, facing the stage, with the same framing as the last frame of the glide video.
const videoAspect = 16 / 9

// The glide video fills the view (object-fit: cover). On a view wider than the video its top and
// bottom are cropped, so the opening field of view narrows to keep the same framing.
function openingFov(aspect: number) {
  if (aspect <= videoAspect) return 70
  const half = Math.atan(Math.tan(THREE.MathUtils.degToRad(35)) * videoAspect / aspect)
  return THREE.MathUtils.radToDeg(2 * half)
}

export async function mount(canvas: HTMLCanvasElement, folder: string, signal: AbortSignal) {
  if (!canvas.getContext('webgl2')) throw new Error('3D indisponível')
  const urls = panoramaFaces.map(face => `${folder}/${face}.webp`)
  const texture = await new THREE.CubeTextureLoader().loadAsync(urls)
  if (signal.aborted) {
    texture.dispose()
    return
  }
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false })
  renderer.setPixelRatio(Math.min(2, devicePixelRatio))
  texture.colorSpace = THREE.SRGBColorSpace
  texture.generateMipmaps = true
  texture.minFilter = THREE.LinearMipmapLinearFilter
  texture.anisotropy = renderer.capabilities.getMaxAnisotropy()
  const scene = new THREE.Scene()
  scene.background = texture
  const camera = new THREE.PerspectiveCamera(70, 1, .1, 10)
  let yaw = 0, pitch = 0, frame = 0
  let base = 70, fov = 70

  function draw() {
    frame = 0
    camera.rotation.set(pitch, yaw, 0, 'YXZ')
    camera.fov = fov
    camera.updateProjectionMatrix()
    renderer.render(scene, camera)
  }
  function schedule() {
    if (!frame) frame = requestAnimationFrame(draw)
  }
  function resize() {
    const width = canvas.clientWidth || 1, height = canvas.clientHeight || 1
    renderer.setSize(width, height, false)
    camera.aspect = width / height
    const next = openingFov(camera.aspect)
    fov = THREE.MathUtils.clamp(fov + next - base, 25, 95)
    base = next
    schedule()
  }
  resize()
  const observer = new ResizeObserver(resize)
  observer.observe(canvas)
  signal.addEventListener('abort', () => {
    observer.disconnect()
    cancelAnimationFrame(frame)
    texture.dispose()
    renderer.dispose()
  }, { once: true })
  return {
    look(dx: number, dy: number) {
      const scale = fov / base
      yaw += dx * scale
      pitch = THREE.MathUtils.clamp(pitch + dy * scale, -1.5, 1.5)
      schedule()
    },
    zoom(delta: number) {
      fov = THREE.MathUtils.clamp(fov + delta, 25, 95)
      schedule()
    },
    reset() {
      yaw = pitch = 0
      fov = base
      schedule()
    },
  }
}
