import { expect, it } from 'vitest'
import { DoubleSide, Mesh, MeshBasicMaterial, Raycaster, Vector3 } from 'three'
import { sectorSurface } from './three/surface'
import manifest from '../../../public/templo/manifesto.json'
import { changeSelection, describePlace, type Place } from './three/places'

const places = manifest.seats as Place[]
const wide = places.find(p => p.id === 'H-108')!

it('envia somente o contrato Seat sem depender de atalho', () => {
  const selected = changeSelection([], wide)
  expect(selected).toEqual([{id:'H-108', section:'H', floor:'ground', row:1, number:8}])
  expect(changeSelection(selected, wide)).toEqual([])
})

it('distingue espaços, amplas e mezanino reais', () => {
  expect(places.filter(p => describePlace(p).includes('cadeirante')).map(p => p.id).sort()).toEqual(['I-907','I-908','I-909'])
  expect(places.filter(p => describePlace(p).includes('ampla'))).toHaveLength(4)
  expect(places.filter(p => changeSelection([], p)[0].floor === 'upper')).toHaveLength(120)
})

it('cobre centros V6 e intervalos nos dois pisos, sem capturar corredores ou recorte de M', () => {
  const material = new MeshBasicMaterial({side:DoubleSide})
  const surfaces = [...new Set(places.map(p => p.sector))].map(name => {
    const mesh = new Mesh(sectorSurface(places.filter(p => p.sector === name)), material)
    mesh.name = name
    return mesh
  })
  const direction = new Vector3(0,-44,-20).normalize()
  const hit = (v: Vector3, upper: boolean) => new Raycaster(v.clone().addScaledVector(direction,-60),direction)
    .intersectObjects(surfaces.filter(s => (s.name >= 'K') === upper))[0]?.object.name
  for (const p of places) {
    const v = new Vector3().fromArray(p.position)
    v.y += p.mesh ? .54 : .13
    expect(hit(v,p.area === 'mezanino'), p.id).toBe(p.sector)
  }
  expect(hit(new Vector3(-11.91,1,10.76),false)).toBe('F')
  expect(hit(new Vector3(-14,5.83,21.04),true)).toBe('K')
  for (const x of [-6.8,0,6.8]) expect(hit(new Vector3(x,1,15),false)).toBeUndefined()
  for (const x of [-11.2,-5.7,0,5.4,10.6]) expect(hit(new Vector3(x,6,23.5),true)).toBeUndefined()
})
