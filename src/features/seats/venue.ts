import type { Seat } from './types'

export type Choice = { day: 11 | 12; tier: 'front' | 'back' | 'upper' }
export const tiers = {
  front: { label: 'Frente', price: 9 },
  back: { label: 'Fundo', price: 7 },
  upper: { label: 'Mezanino', price: 5 },
}

type Point = { x: number; y: number }
function polar(radius: number, angle: number): Point {
  const radians = angle * Math.PI / 180
  return { x: 600 + radius * Math.sin(radians), y: 870 - radius * Math.cos(radians) }
}

// Angular limits on the ground floor; horizontal limits on the balcony.
// A zero angular limit follows the straight central aisle instead of a ray.
function block(name: string, tier: Choice['tier'], rows: number[], left: number, right: number, demonstrative = false) {
  const floor: Seat['floor'] = tier === 'upper' ? 'upper' : 'ground'
  const width = Math.max(...rows)
  function point(row: number, fraction: number): Point {
    if (floor === 'upper') return { x: left + (right - left) * fraction, y: 240 - row * 32 }
    const radius = tier === 'front' ? 350 + row * 30 : 510 + row * 24
    const edge = Math.asin(24 / radius) * 180 / Math.PI
    const start = left || edge
    return polar(radius, start + ((right || -edge) - start) * fraction)
  }
  const line = (row: number) => Array.from({ length: 17 }, (_, i) => point(row, i / 16))
  const outline = [...line(-0.45), ...line(rows.length - 0.55).reverse()].map(p => `${p.x},${p.y}`).join(' ')
  const chairs = rows.map((count, index) => Array.from({ length: count }, (_, i) => {
    const row = index + 1, number = i + 1
    // Stable local ID: H-108 means H, row 1, chair 08.
    const seat: Seat = { id: `${name}-${row}${String(number).padStart(2, '0')}`, floor, section: name, row, number }
    return { seat, ...point(index, 0.5 + (i - (count - 1) / 2) / width) }
  }))
  return { name, tier, floor, chairs, outline, center: point((rows.length - 1) / 2, 0.5), demonstrative, width }
}

export const sections = [
  block('A', 'front', [8, 9, 9, 8], -55, -30, true),
  block('B', 'front', [9, 10, 10, 9], -25, 0, true),
  block('C', 'front', [9, 10, 10, 9], 0, 25, true),
  block('D', 'front', [8, 9, 9, 8], 30, 55, true),
  block('E', 'back', [8, 9, 9, 10, 10, 10, 11, 11, 11, 12], -46, -33),
  block('F', 'back', [9, 10, 11, 11, 12, 12, 13, 13, 14, 10], -30, -17),
  block('G', 'back', [8, 9, 9, 10, 10, 10, 9, 9, 8], -14, 0, true),
  block('H', 'back', [8, 9, 9, 10, 10, 10, 4, 4], 0, 14),
  block('I', 'back', [9, 10, 11, 11, 12, 12, 12, 13, 6, 6], 17, 30),
  block('J', 'back', [9, 9, 9, 10, 10, 10, 11, 11, 12, 12], 33, 46),
  block('K', 'upper', [5, 5, 5, 5], 120, 260, true),
  block('L', 'upper', [6, 6, 6, 6], 280, 440),
  block('M', 'upper', [13, 13, 4, 2], 460, 730),
  block('N', 'upper', [6, 6, 6, 6], 820, 980),
  block('O', 'upper', [5, 5, 5, 5], 1000, 1140),
]
export type Section = typeof sections[number]
export const seatMap = (floor: Seat['floor']) => sections.filter(s => s.floor === floor).flatMap(s => s.chairs.flat().map(c => c.seat))
