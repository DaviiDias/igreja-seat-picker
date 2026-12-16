import { useMemo, useState } from 'react'
import type { Seat } from './types'
import './seat-picker.css'

type Floor = Seat['floor']
type SectionDefinition = { name: string; rows: number[]; demonstrative?: boolean }

// H-108 is an internal stable ID: H, row 1, seat 08. The supplied source is a row-count plan, not a source-seat identifier.
const sections: Record<Floor, SectionDefinition[]> = {
  ground: [
    { name: 'A', rows: [8, 9, 9, 8], demonstrative: true }, { name: 'B', rows: [9, 10, 10, 9], demonstrative: true },
    { name: 'C', rows: [9, 10, 10, 9], demonstrative: true }, { name: 'D', rows: [8, 9, 9, 8], demonstrative: true },
    { name: 'E', rows: [8, 9, 9, 10, 10, 10, 11, 11, 11, 12] }, { name: 'F', rows: [9, 10, 11, 11, 12, 12, 13, 13, 14, 10] },
    { name: 'G', rows: [8, 9, 9, 10, 10, 10, 9, 9, 8], demonstrative: true }, { name: 'H', rows: [8, 9, 9, 10, 10, 10, 4, 4] },
    { name: 'I', rows: [9, 10, 11, 11, 12, 12, 12, 13, 6, 6] }, { name: 'J', rows: [9, 9, 9, 10, 10, 10, 11, 11, 12, 12] },
  ],
  upper: [
    { name: 'K', rows: [5, 5, 5, 5], demonstrative: true }, { name: 'L', rows: [6, 6, 6, 6] }, { name: 'M', rows: [13, 13, 4, 2] },
    { name: 'N', rows: [6, 6, 6, 6] }, { name: 'O', rows: [5, 5, 5, 5] },
  ],
}
const floorLabel: Record<Floor, string> = { ground: 'Térreo', upper: 'Superior (Mezanino)' }
const layouts: Record<Floor, Array<Array<string | 'aisle' | 'space'>>> = {
  ground: [['E', 'F', 'G', 'aisle', 'H', 'I', 'J'], ['A', 'B', 'aisle', 'C', 'D']],
  upper: [['K', 'L', 'M', 'space', 'N', 'O']],
}

function seatId(section: string, row: number, number: number) { return `${section}-${row}${String(number).padStart(2, '0')}` }
function makeSeats(floor: Floor, definition: SectionDefinition): Seat[] {
  return definition.rows.flatMap((count, rowIndex) => Array.from({ length: count }, (_, index) => ({ id: seatId(definition.name, rowIndex + 1, index + 1), floor, section: definition.name, row: rowIndex + 1, number: index + 1 })))
}
export const seatMap = (floor: Floor) => sections[floor].flatMap((section) => makeSeats(floor, section))

export default function SeatPicker({ selected, onChange }: { selected: Seat[]; onChange: (seats: Seat[]) => void }) {
  const [floor, setFloor] = useState<Floor>('ground')
  const [section, setSection] = useState('A')
  const currentSections = sections[floor]
  const currentDefinition = currentSections.find((item) => item.name === section) ?? currentSections[0]
  const selectedIds = useMemo(() => new Set(selected.map((seat) => seat.id)), [selected])
  const chooseSection = (next: string) => setSection(next)
  const changeFloor = (next: Floor) => { setFloor(next); setSection(sections[next][0].name) }
  const toggleSeat = (seat: Seat) => onChange(selectedIds.has(seat.id) ? selected.filter((item) => item.id !== seat.id) : [...selected, seat])
  const definitionFor = (name: string) => currentSections.find((item) => item.name === name)!

  return <section className="seat-picker" aria-label="Escolha de cadeiras">
    <div className="seat-picker__floor-tabs" aria-label="Andar">
      {(Object.keys(floorLabel) as Floor[]).map((item) => <button key={item} type="button" aria-pressed={floor === item} className={floor === item ? 'is-active' : ''} onClick={() => changeFloor(item)}>{floorLabel[item]}</button>)}
    </div>
    <div className="seat-picker__venue" data-floor={floor}>
      <div className="seat-picker__venue-inner">
        <div className="seat-picker__entrance">ENTRADA</div>
        <p className="seat-picker__direction">Direção do telão ↓</p>
        <div className="seat-picker__overview" aria-label={`Visão geral ${floorLabel[floor]}`}>
          {layouts[floor].map((group, groupIndex) => <div className="seat-picker__overview-row" key={groupIndex}>
            {group.map((cell, cellIndex) => {
              if (cell === 'aisle') return <span className="seat-picker__aisle" key={`${cell}-${cellIndex}`}>CORREDOR</span>
              if (cell === 'space') return <span className="seat-picker__entry-space" key={`${cell}-${cellIndex}`}>ESPAÇO DE ENTRADA</span>
              const definition = definitionFor(cell)
              const count = definition.rows.reduce((total, row) => total + row, 0)
              return <button key={cell} type="button" className={`seat-picker__block ${section === cell ? 'is-active' : ''}`} aria-pressed={section === cell} onClick={() => chooseSection(cell)}>
                <span>Seção {cell}</span><small>{count} lugares</small><i aria-hidden="true">{definition.rows.slice(0, 4).map((row, rowIndex) => <b key={rowIndex}>{Array.from({ length: Math.min(row, 7) }, (_, seatIndex) => <em key={seatIndex} />)}</b>)}</i>
              </button>
            })}
          </div>)}
          {floor === 'upper' && <div className="seat-picker__opening">ÁREA ABERTA ABAIXO DA FAIXA DO MEZANINO</div>}
        </div>
        <div className="seat-picker__screen">TELÃO</div>
      </div>
    </div>
    <div className="seat-picker__detail">
      <div><h3>Seção {currentDefinition.name}</h3>{currentDefinition.demonstrative && <p className="seat-picker__note">Contagem demonstrativa nesta seção{currentDefinition.name === 'K' ? ' (aproximação aprovada)' : ''}.</p>}</div>
      <div className="seat-picker__map" aria-label={`${floorLabel[floor]}, seção ${currentDefinition.name}`}>
        {currentDefinition.rows.map((count, rowIndex) => <div key={rowIndex} className="Row"><span className="RowNumber">F{rowIndex + 1}</span>{Array.from({ length: count }, (_, index) => {
          const seat: Seat = { id: seatId(currentDefinition.name, rowIndex + 1, index + 1), floor, section: currentDefinition.name, row: rowIndex + 1, number: index + 1 }
          return <button key={seat.id} type="button" className={`Seat Seat--enabled ${selectedIds.has(seat.id) ? 'Seat--selected' : ''}`} aria-pressed={selectedIds.has(seat.id)} aria-label={`Cadeira ${seat.number}, fileira ${seat.row}, seção ${seat.section}, ${floorLabel[seat.floor]}`} onClick={() => toggleSeat(seat)}>{seat.number}</button>
        })}</div>)}
      </div>
    </div>
    <aside className="seat-picker__summary" aria-live="polite"><strong>{selected.length} cadeira{selected.length === 1 ? '' : 's'} selecionada{selected.length === 1 ? '' : 's'}</strong>{selected.length > 0 && <ul>{selected.map((seat) => <li key={seat.id}><span>{floorLabel[seat.floor]} · Seção {seat.section} · Fileira {seat.row} · Cadeira {seat.number}</span><button type="button" aria-label={`Remover cadeira ${seat.id}`} onClick={() => onChange(selected.filter((item) => item.id !== seat.id))}>Remover</button></li>)}</ul>}</aside>
  </section>
}
