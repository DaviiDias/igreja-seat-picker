export interface Seat {
  id: string
  floor: 'ground' | 'upper'
  section: string
  row: number
  number: number
}
