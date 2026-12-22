import { useEffect, useRef, useState } from 'react'
import { Accessibility, Ban, Check, Maximize, Minimize, Minus, Plus } from 'lucide-react'
import { useAvailability } from '../../lib/availability'
import type { Seat } from './types'
import { sections, tiers } from './venue'
import { changeSelection, describePlace, type Tier, type Place } from './three/places'
import type { loadScene } from './three/scene'
import './TempleViewer.css'

interface Props {
  day: 11 | 12
  tier: Tier
  viewRequest?: number
  selected: Seat[]
  onChange: (seats: Seat[]) => void
}

type Viewer = Awaited<ReturnType<typeof loadScene>>
const price = (tier: NonNullable<Tier>) => `R$ ${tiers[tier].price},00`

export default function TempleViewer({day, tier, viewRequest = 0, selected, onChange}: Props) {
  const root = useRef<HTMLElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const overlay = useRef<HTMLCanvasElement>(null)
  const tags = useRef(new Map<string, HTMLButtonElement>())
  const navigation = useRef<HTMLDivElement>(null)
  const enterByKeyboard = useRef(false)
  const [viewer, setViewer] = useState<Viewer>()
  const [failed, setFailed] = useState(false)
  const [attempt, setAttempt] = useState(0)
  const [full, setFull] = useState(false)
  const [focus, setFocus] = useState('')
  const [index, setIndex] = useState(0)
  const [hot, setHot] = useState<Place>()
  const { occupied, canToggle } = useAvailability(day)
  const marked = (p: Place) => selected.some(s => s.id === p.id)
  const floor = sections.filter(s => (tier === 'upper') === (s.tier === 'upper'))
  const active = floor.find(s => s.name === focus)
  const sector = active?.name ?? ''
  const options = viewer?.places.filter(p => p.sector === sector).sort((a,b) => a.row - b.row || a.number - b.number) ?? []
  const describeSector = (s: typeof sections[number]) => {
    const count = s.chairs.flat().filter(({seat}) => !occupied.has(seat.id) && !selected.some(m => m.id === seat.id)).length
    return `Setor ${s.name}, ${tiers[s.tier].label} · ${price(s.tier)} · ${count} disponíveis`
  }
  const describe = (p: Place) => `${describePlace(p)} · Setor ${p.sector} · ${occupied.has(p.id) ? 'Ocupado' : active && price(active.tier)}${marked(p) ? ' · Selecionado' : ''}`
  const overview = floor.find(s => s.name === hot?.sector)

  function point(p: Place) {
    if (!floor.some(s => s.name === p.sector)) return
    if (!sector) { setIndex(0); setFocus(p.sector); return }
    if (p.sector !== sector || !canToggle(p.id, marked(p))) return
    onChange(changeSelection(selected, p))
  }
  const actions = useRef(point)
  useEffect(() => { actions.current = point })
  useEffect(() => {
    const controller = new AbortController()
    const { signal } = controller
    function fail() {
      if (signal.aborted) return
      controller.abort()
      setViewer(undefined)
      setHot(undefined)
      setFailed(true)
    }
    import('./three/scene').then(({loadScene}) => {
      signal.throwIfAborted()
      return loadScene(canvas.current!, overlay.current!, signal, fail, setHot, p => actions.current(p), (key,x,y,size) => {
        const tag = tags.current.get(key)
        if (!tag) return
        tag.style.transform = `translate(${x}px, ${y}px) translate(-50%, -50%)`
        tag.style.setProperty('--size', `${size}px`)
      })
    }).then(model => { if (!signal.aborted) setViewer(model) }).catch(fail)
    return () => controller.abort()
  }, [attempt])
  useEffect(() => { setFocus('') }, [tier, day, viewRequest])
  useEffect(() => { viewer?.update(tier, sector, selected.map(s => s.id), occupied, viewRequest) }, [viewer, tier, sector, selected, occupied, viewRequest])
  useEffect(() => {
    if (sector && enterByKeyboard.current) navigation.current?.querySelector('button')?.focus({preventScroll:true})
    enterByKeyboard.current = false
  }, [sector, viewer])
  useEffect(() => {
    const sync = () => setFull(document.fullscreenElement === root.current)
    document.addEventListener('fullscreenchange', sync)
    return () => document.removeEventListener('fullscreenchange', sync)
  }, [])
  function toggleFull() {
    if (document.fullscreenElement === root.current) void document.exitFullscreen()
    else if (full) setFull(false)
    else if (root.current?.requestFullscreen) void root.current.requestFullscreen().catch(() => setFull(true))
    else setFull(true)
  }
  function back() {
    setFocus('')
    viewer?.highlight()
    if (!sector) viewer?.fit()
    else requestAnimationFrame(() => tags.current.get(sector)?.focus({ preventScroll:true }))
  }
  function move(key: string, i: number) {
    const p = options[i]
    if (key === 'Home') return 0
    if (key === 'End') return options.length - 1
    if (key === 'ArrowLeft') return Math.max(0, i - 1)
    if (key === 'ArrowRight') return Math.min(options.length - 1, i + 1)
    if (key !== 'ArrowDown' && key !== 'ArrowUp') return
    const row = p.row + (key === 'ArrowDown' ? 1 : -1)
    const adjacent = options.filter(q => q.row === row)
    return adjacent.length ? options.indexOf(adjacent[Math.min(p.number, adjacent.length) - 1]) : i
  }
  return <section className={`temple-view${full ? ' temple-full' : ''}`} ref={root} aria-label="Mapa 3D do templo"
    onKeyDown={e => {
      if (e.key === 'Escape' && full && !document.fullscreenElement) setFull(false)
      if (e.key === '+' || e.key === '-') viewer?.zoom(e.key === '+' ? 1.4 : 1/1.4)
    }}>
    <div className="temple-bar">
      <strong>{day} dez 2026 · 19h30</strong>
      <span aria-live="polite">{selected.length} {selected.length === 1 ? 'lugar marcado' : 'lugares marcados'}</span>
      <button type="button" aria-label={full ? 'Sair da tela cheia' : 'Tela cheia'} onClick={toggleFull}>{full ? <Minimize/> : <Maximize/>}</button>
    </div>
    <div className="temple-legend" aria-label="Legenda" role="group">
      <span><i/>Disponível</span><span><Check/>Selecionado</span><span><Accessibility/>Cadeirante</span><span><Ban/>Ocupado</span><span><b>A</b>Ampla</span>
    </div>
    <div className="temple-stage">
      <canvas key={attempt} ref={canvas} aria-label="Vista do templo. Use as setas para mover o mapa." tabIndex={viewer ? 0 : -1}
        onKeyDown={e => {
          const arrows: Record<string, [number,number]> = {ArrowUp:[0,60], ArrowDown:[0,-60], ArrowLeft:[60,0], ArrowRight:[-60,0]}
          if (arrows[e.key]) { e.preventDefault(); viewer?.pan(...arrows[e.key]) }
        }}/>
      <canvas ref={overlay} aria-hidden="true"/>
      {failed ? <div className="temple-message" role="alert">Não foi possível abrir o mapa 3D. Verifique o suporte a WebGL.
        <button onClick={() => { setFailed(false); setAttempt(n => n + 1) }}>Tentar novamente</button></div>
        : !viewer ? <div className="temple-message" role="status">Carregando o templo…</div>
        : !sector ? floor.map(s => {
          const p = viewer.places.find(p => p.sector === s.name)!
          return <button key={s.name} className="temple-tag" ref={el => { if (el) tags.current.set(s.name, el); else tags.current.delete(s.name) }}
            aria-label={describeSector(s)} data-muted={tier !== null && s.tier !== tier} data-active={hot?.sector === s.name}
            onFocus={() => viewer.highlight(p, true)} onBlur={() => viewer.highlight()}
            onPointerEnter={() => viewer.highlight(p)} onPointerLeave={() => viewer.highlight()}
            onClick={e => { enterByKeyboard.current = e.detail === 0; point(p) }}>{s.name}</button>
        }) : <div className="temple-nav" ref={navigation} role="group" aria-label={`Setor ${sector}. Use as setas para escolher e Enter para marcar ou desmarcar.`}>
          {options.map((p, i) => <button key={p.id} tabIndex={index === i ? 0 : -1} aria-disabled={occupied.has(p.id)}
            aria-pressed={marked(p)} onClick={() => point(p)} onBlur={e => { if (e.relatedTarget !== canvas.current) viewer.highlight() }}
            onFocus={() => { setIndex(i); viewer.highlight(p, true) }} onKeyDown={e => {
              const next = move(e.key, i)
              if (next === undefined) return
              e.preventDefault()
              const target = navigation.current!.children[next] as HTMLButtonElement
              target.focus({ preventScroll:true })
            }}>{describe(p)}</button>)}
        </div>}
    </div>
    <div className="temple-info" role="status">
      {failed ? 'Sua seleção foi mantida.' : active ? hot?.sector === sector ? describe(hot) : `${describeSector(active)} · Toque para marcar.`
        : overview ? describeSector(overview) : 'Selecione um setor no mapa para escolher seus lugares.'}
    </div>
    <div className="temple-bar">
      <button type="button" aria-label="Aproximar" disabled={!viewer} onClick={() => viewer?.zoom(1.5)}><Plus/></button>
      <button type="button" aria-label="Afastar" disabled={!viewer} onClick={() => viewer?.zoom(1/1.5)}><Minus/></button>
      <button type="button" disabled={!viewer} onClick={back}>{sector ? 'Voltar aos setores' : 'Visão geral'}</button>
      {viewer && sector && <small>Setas para navegar · Enter para marcar ou desmarcar</small>}
    </div>
  </section>
}
