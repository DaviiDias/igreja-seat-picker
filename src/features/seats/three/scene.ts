import * as T from 'three'
import { sectorSurface } from './surface'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { areas, type Tier, type Place } from './places'

const direction = new T.Vector3(0, 44, 20).normalize()
const up = new T.Vector3(0, direction.z, -direction.y)
const right = new T.Vector3(1, 0, 0)
const center = (p: Place) => new T.Vector3().fromArray(p.position).addScaledVector(T.Object3D.DEFAULT_UP, p.mesh ? .54 : .13)
const clamp = T.MathUtils.clamp

export async function loadScene(canvas: HTMLCanvasElement, overlay: HTMLCanvasElement, signal: AbortSignal,
  fail: () => void, hover: (p?: Place) => void, choose: (p: Place) => void,
  project: (sector: string, x: number, y: number, diameter: number) => void) {
  const context = canvas.getContext('webgl2', { antialias: true })
  const pen = overlay.getContext('2d')
  if (!context || !pen) throw Error('Contexto indisponível')
  const renderer = new T.WebGLRenderer({ canvas, context })
  const scene = new T.Scene()
  const camera = new T.OrthographicCamera(-1, 1, 1, -1, .1, 150)
  const resources = new Set<{dispose(): void}>([renderer])
  let frame = 0
  signal.addEventListener('abort', () => {
    cancelAnimationFrame(frame)
    resources.forEach(item => item.dispose())
  }, { once: true })
  const options = { signal }
  canvas.addEventListener('webglcontextlost', fail, options)
  async function asset(name: string) {
    const res = await fetch(`${import.meta.env.BASE_URL}templo/${name}`, options)
    if (!res.ok) throw Error(name)
    return res
  }
  const loader = new GLTFLoader()
  async function model(name: string) {
    const data = await (await asset(name)).arrayBuffer()
    signal.throwIfAborted()
    const { scene: group } = await loader.parseAsync(data, '')
    group.traverse(obj => {
      if (obj instanceof T.Mesh) {
        resources.add(obj.geometry)
        resources.add(obj.material)
        if (signal.aborted) { obj.geometry.dispose(); obj.material.dispose() }
      }
    })
    signal.throwIfAborted()
    return group
  }
  const [architecture, chairs, manifest] = await Promise.all([
    model('arquitetura.glb'), model('poltronas.glb'), asset('manifesto.json').then(r => r.json())
  ])
  signal.throwIfAborted()
  const places: Place[] = manifest.seats
  if (!places.length || !architecture.getObjectByName('Palco')) throw Error('Modelo incompleto')
  scene.background = new T.Color('#19203a')
  const sun = new T.DirectionalLight(0xfff4e0, 2.1)
  sun.position.set(-6, 16, 7)
  scene.add(architecture, sun, new T.HemisphereLight(0xffffff, 0xc1caff, 1.75))
  for (const name of ['Telhado','Dutos','Cobertura','Fundo','Lambri']) architecture.getObjectByName(name)!.visible = false

  // Small sector batches let the frustum and raycaster reject distant seats together.
  const sectors = [...new Set(places.map(p => p.sector))].sort()
  const anchors = new Map<string, T.Vector3>()
  const batches: T.InstancedMesh[] = []
  // Raycast only; never added to the visible scene.
  const surfaces: T.Mesh[] = []
  const surfaceMaterial = new T.MeshBasicMaterial({ side: T.DoubleSide })
  resources.add(surfaceMaterial)
  const dummy = new T.Object3D()
  const fabric = new T.MeshStandardMaterial({ flatShading: true, side: T.DoubleSide, roughness: .8 })
  resources.add(fabric)
  for (const sector of sectors) {
    const group = places.filter(p => p.sector === sector)
    const surface = new T.Mesh(sectorSurface(group), surfaceMaterial)
    resources.add(surface.geometry)
    surface.userData.place = group[0]
    surfaces.push(surface)
    anchors.set(sector, group.reduce((v, p) => v.add(center(p)), new T.Vector3()).divideScalar(group.length))
    for (const name of new Set(group.map(p => p.mesh))) {
      const rows = group.filter(p => p.mesh === name)
      const geometry = name ? (chairs.getObjectByName(name) as T.Mesh).geometry : new T.CylinderGeometry(.33, .33, .08, 24)
      resources.add(geometry)
      const batch = new T.InstancedMesh(geometry, fabric, rows.length)
      resources.add(batch)
      rows.forEach((p, i) => {
        dummy.position.fromArray(p.position)
        if (!name) dummy.position.y += .1
        dummy.rotation.y = p.yaw
        dummy.scale.fromArray(p.scale)
        dummy.updateMatrix()
        batch.setMatrixAt(i, dummy.matrix)
      })
      batch.userData.rows = rows
      batch.computeBoundingSphere()
      batches.push(batch)
      scene.add(batch)
    }
  }

  let tier: Tier = null, sector = '', selected = new Set<string>(), hot: Place | undefined
  let request = 0
  let occupied: ReadonlySet<string> = new Set()
  let width = 1, height = 1, scale = 1
  // Camera coordinates are in the projection plane, so steps and balcony heights count in framing.
  const general = new T.Vector3(0, -7, 1)
  const view = general.clone(), target = general.clone()
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  const labels: {x:number; y:number; p:Place; radius:number}[] = []
  const visible = () => places.filter(p => (tier === 'upper') === (p.area === 'mezanino'))
  let lastFrame = 0
  function draw(now: number) {
    frame = 0
    if (signal.aborted) return
    const elapsed = lastFrame ? Math.max(1, now - lastFrame) : 16
    lastFrame = now
    view.lerp(target, reduced.matches ? 1 : 1 - Math.exp(-elapsed / 80))
    if (view.distanceTo(target) < .012) { view.copy(target); lastFrame = 0 }
    else schedule()
    scale = view.z
    camera.position.copy(direction).multiplyScalar(60).addScaledVector(right, view.x).addScaledVector(up, view.y)
    camera.lookAt(camera.position.clone().sub(direction))
    camera.left = -(camera.right = width / scale / 2)
    camera.bottom = -(camera.top = height / scale / 2)
    camera.updateProjectionMatrix()
    try { renderer.render(scene, camera) } catch { fail(); return }
    labels.length = 0
    const ctx = pen!
    ctx.clearRect(0, 0, width, height)
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    if (!sector) {
      // V6: closest centres are K/L, 4.4 units apart; ground centres are > 6 apart.
      const diameter = Math.min(40, scale * (tier === 'upper' ? 4 : 5.5))
      for (const [key, anchor] of anchors) {
        const pos = anchor.clone().project(camera)
        project(key, (pos.x + 1) * width / 2, (1 - pos.y) * height / 2, diameter)
      }
    }
    for (const p of visible()) {
      const special = p.kind !== 'individual', chosen = selected.has(p.id), blocked = occupied.has(p.id)
      if (sector && sector !== p.sector) continue
      if (!sector && !chosen && !blocked && !special) continue
      const pos = center(p).project(camera)
      const x = (pos.x + 1) * width / 2, y = (1 - pos.y) * height / 2
      if (Math.abs(pos.x) > 1 || Math.abs(pos.y) > 1) continue
      const radius = clamp(scale * .23, sector ? 5 : 2, 15)
      labels.push({ x, y, p, radius })
      ctx.beginPath()
      ctx.arc(x, y, radius, 0, 2 * Math.PI)
      ctx.fillStyle = blocked ? '#686873' : chosen ? '#216b20' : special ? '#05624f' : '#10152b'
      ctx.fill()
      if (sector && p === hot) {
        ctx.strokeStyle = '#ffb630'
        ctx.lineWidth = 3
        ctx.stroke()
      }
      ctx.fillStyle = 'white'
      ctx.font = `bold ${clamp(radius * 1.25, 5, 16)}px sans-serif`
      ctx.fillText(blocked ? '⊘' : chosen ? '✓' : !p.mesh ? '♿︎' : p.kind === 'ampla' ? 'A' : String(p.number), x, y + .5)
    }
  }
  function schedule() { if (!frame) frame = requestAnimationFrame(draw) }
  function paint() {
    const upper = tier === 'upper'
    for (const name of ['Varanda','Vidro']) architecture.getObjectByName(name)!.visible = upper
    const color = new T.Color()
    for (const batch of batches) {
      const rows: Place[] = batch.userData.rows
      batch.visible = upper === (rows[0].area === 'mezanino')
      if (!batch.visible) continue
      rows.forEach((p, i) => {
        const muted = sector ? p.sector !== sector : tier && p.area !== areas[tier]
        const active = sector ? hot === p : hot?.sector === p.sector
        const tint = occupied.has(p.id) ? '#99959c' : selected.has(p.id) ? '#32902d'
          : active ? '#ffad45' : muted ? '#666e91' : '#e6f0ff'
        batch.setColorAt(i, color.set(tint))
      })
      batch.instanceColor!.needsUpdate = true
    }
    schedule()
  }
  function fit() {
    if (!sector && !tier) target.set(0, -7, Math.min(width / 48, height / 30))
    else if (!sector && tier !== 'upper') {
      // Keep both banks in reach even on short screens.
      target.set(0, tier === 'front' ? -7 : -10, Math.min(width / 46, height / 25))
    } else {
      const box = new T.Box2()
      for (const p of places) if (sector ? p.sector === sector : p.area === 'mezanino') {
        const point = center(p)
        box.expandByPoint(new T.Vector2(point.x, point.dot(up)))
      }
      const mid = box.getCenter(new T.Vector2()), size = box.getSize(new T.Vector2())
      target.set(mid.x, mid.y, Math.min(width / (size.x + 2), height / (size.y + 2)))
    }
    schedule()
  }
  function resize() {
    width = Math.max(1, canvas.clientWidth)
    height = Math.max(1, canvas.clientHeight)
    const ratio = Math.min(devicePixelRatio, 1.5)
    renderer.setPixelRatio(ratio)
    renderer.setSize(width, height, false)
    overlay.width = width * ratio
    overlay.height = height * ratio
    pen!.setTransform(ratio, 0, 0, ratio, 0, 0)
    fit()
    if (view.z === 1) view.copy(target)
  }
  const observer = new ResizeObserver(resize)
  observer.observe(canvas)
  signal.addEventListener('abort', () => observer.disconnect(), {once:true})
  resize()
  function zoom(factor: number, x = 0, y = 0) {
    highlight()
    const next = clamp(target.z * factor, Math.min(width / 48, height / 30), 180)
    target.x += x * (1 / target.z - 1 / next)
    target.y += y * (1 / target.z - 1 / next)
    target.z = next
    schedule()
  }
  function pan(x:number, y:number) {
    target.x = clamp(target.x - x / target.z, -23, 23)
    target.y = clamp(target.y + y / target.z, -23, 9)
    schedule()
  }
  canvas.addEventListener('wheel', e => {
    e.preventDefault()
    zoom(e.deltaY < 0 ? 1.25 : .8, e.offsetX - width / 2, height / 2 - e.offsetY)
  }, { signal, passive: false })
  const ray = new T.Raycaster()
  function pick(e: PointerEvent) {
    const x = e.offsetX, y = e.offsetY
    const label = labels.find(l => Math.hypot(l.x - x, l.y - y) <= l.radius)
    if (label) return label.p
    ray.setFromCamera(new T.Vector2(2*x/width-1, 1-2*y/height), camera)
    const hit = ray.intersectObjects(batches.filter(b => b.visible), false)[0]
    if (hit && hit.instanceId !== undefined) return hit.object.userData.rows[hit.instanceId] as Place
    if (sector) return
    const floor = surfaces.filter(s => (tier === 'upper') === (s.userData.place.area === 'mezanino'))
    return ray.intersectObjects(floor, false)[0]?.object.userData.place as Place | undefined
  }
  function highlight(p?: Place, reveal = false) {
    if (p && ((tier === 'upper') !== (p.area === 'mezanino') || (sector && sector !== p.sector))) p = undefined
    if (p && reveal) {
      const v = center(p)
      if (Math.abs(v.x - target.x) * target.z > width / 2 - 24 || Math.abs(v.dot(up) - target.y) * target.z > height / 2 - 24) fit()
    }
    if (p === hot || (!sector && hot?.sector === p?.sector)) return
    hot = p
    canvas.style.cursor = !p ? 'grab' : sector && occupied.has(p.id) ? 'not-allowed' : 'pointer'
    hover(p)
    paint()
  }
  const pointers = new Map<number,T.Vector2>()
  let dragged = false
  const distance = () => [...pointers.values()][0].distanceTo([...pointers.values()][1])
  canvas.addEventListener('pointerdown', e => {
    if (e.button !== 0) return
    canvas.setPointerCapture(e.pointerId)
    dragged = pointers.size > 0
    pointers.set(e.pointerId, new T.Vector2(e.clientX, e.clientY))
  }, options)
  canvas.addEventListener('pointermove', e => {
    const prev = pointers.get(e.pointerId)
    if (!prev) { if (!pointers.size) highlight(pick(e)); return }
    const dx = e.clientX - prev.x, dy = e.clientY - prev.y
    if (!dragged && Math.hypot(dx, dy) < 5) return
    dragged = true
    highlight()
    const before = pointers.size === 2 ? distance() : 0
    prev.set(e.clientX, e.clientY)
    if (before) {
      const [a,b] = pointers.values(), rect = canvas.getBoundingClientRect()
      zoom(distance() / before, (a.x+b.x)/2-rect.left-width/2, height/2-(a.y+b.y)/2+rect.top)
    } else pan(dx,dy)
  }, options)
  canvas.addEventListener('pointerup', e => {
    if (!pointers.delete(e.pointerId) || dragged) return
    const p = pick(e)
    highlight(p)
    if (p) choose(p)
  }, options)
  canvas.addEventListener('pointercancel', e => pointers.delete(e.pointerId), options)
  canvas.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') highlight() }, options)
  return { places, sectors, zoom, pan, fit, highlight,
    update(next: Tier, focus: string, ids: string[], blocked: ReadonlySet<string>, viewRequest = 0) {
      const moved = tier !== next || sector !== focus || request !== viewRequest
      request = viewRequest
      occupied = blocked
      tier = next
      sector = focus
      selected = new Set(ids)
      if (moved) { highlight(); fit() }
      if (hot && sector) canvas.style.cursor = occupied.has(hot.id) ? 'not-allowed' : 'pointer'
      paint()
    }
  }
}
