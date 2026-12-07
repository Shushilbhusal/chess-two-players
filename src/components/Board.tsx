import type { Color, Move, Piece } from '../chess/engine'
import { FILES, GLYPH } from '../chess/engine'

interface Props {
  board: (Piece | null)[]
  flipped: boolean
  selected: number | null
  targets: Move[]
  lastMove: Move | null
  checkedKing: number
  onSquare: (idx: number) => void
}

export default function Board({
  board,
  flipped,
  selected,
  targets,
  lastMove,
  checkedKing,
  onSquare,
}: Props) {
  const order: number[] = []
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      order.push(flipped ? (7 - r) * 8 + (7 - c) : r * 8 + c)
    }
  }

  const targetMap = new Map<number, Move>()
  for (const t of targets) if (!targetMap.has(t.to)) targetMap.set(t.to, t)

  return (
    <div className="board" role="grid" aria-label="Chess board">
      {order.map((idx) => {
        const row = idx >> 3
        const col = idx & 7
        const piece = board[idx]
        const target = targetMap.get(idx)
        const atBottom = flipped ? row === 0 : row === 7
        const atLeft = flipped ? col === 7 : col === 0
        const classes = ['sq', (row + col) % 2 === 0 ? 'light' : 'dark']
        if (lastMove && (idx === lastMove.from || idx === lastMove.to)) classes.push('last')
        if (idx === selected) classes.push('sel')
        if (idx === checkedKing) classes.push('check')
        if (target) {
          classes.push('target')
          if (board[idx] || target.ep) classes.push('occ')
        }

        const label = `${FILES.charAt(col)}${8 - row}`

        return (
          <button
            key={idx}
            type="button"
            className={classes.join(' ')}
            onClick={() => onSquare(idx)}
            aria-label={`${label}${piece ? ', ' + colorWord(piece.c) + ' ' + GLYPH[piece.t] : ''}`}
          >
            {atBottom && <span className="coord file">{FILES.charAt(col)}</span>}
            {atLeft && <span className="coord rank">{8 - row}</span>}
            {piece && <span className={`piece ${piece.c}`}>{GLYPH[piece.t]}</span>}
          </button>
        )
      })}
    </div>
  )
}

function colorWord(c: Color) {
  return c === 'w' ? 'white' : 'black'
}
