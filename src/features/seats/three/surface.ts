import { BufferGeometry, Float32BufferAttribute, Vector3 } from 'three'
import type { Place } from './places'

// A ribbon per physical row follows the fan, steps and shortened rows (notably M).
// Half-depths overlap slightly at the V6 pitches of .91 and 1.27–1.39 m.
export function sectorSurface(group: Place[]) {
  const vertices: number[] = [], indices: number[] = []
  const rows = new Map<number, Place[]>()
  for (const p of group) {
    const row = rows.get(p.row) ?? []
    row.push(p)
    rows.set(p.row, row)
  }
  for (const row of rows.values()) {
    // I's wheelchair spaces come last in numbering but first in physical order.
    row.sort((a,b) => a.position[0] - b.position[0])
    const start = vertices.length / 3
    function edge(p: Place, side: number) {
      const balcony = p.area === 'mezanino'
      const halfWidth = !p.mesh ? .55 : p.kind === 'ampla' ? .48 : balcony ? .33 : .27
      const x = Math.sin(p.yaw), z = Math.cos(p.yaw)
      const mid = new Vector3().fromArray(p.position)
      mid.y += p.mesh ? .54 : .13
      mid.x += side * halfWidth * z
      mid.z -= side * halfWidth * x
      const depth = balcony ? .73 : p.mesh ? .52 : .86
      const i = vertices.length / 3
      vertices.push(mid.x - depth*x, mid.y, mid.z - depth*z, mid.x + depth*x, mid.y, mid.z + depth*z)
      if (i > start) indices.push(i-2, i-1, i, i, i-1, i+1)
    }
    edge(row[0], -1)
    for (const p of row) edge(p, 0)
    edge(row[row.length-1], 1)
  }
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new Float32BufferAttribute(vertices, 3))
  geometry.setIndex(indices)
  return geometry
}
