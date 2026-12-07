import type { PieceType } from '../chess/engine'
import { GLYPH } from '../chess/engine'

interface Props {
  turn: 'w' | 'b'
  status: string
  sans: string[]
  capturedByWhite: PieceType[]
  capturedByBlack: PieceType[]
  canUndo: boolean
  flipped: boolean
  onNew: () => void
  onUndo: () => void
  onFlip: () => void
}

export default function SidePanel({
  turn,
  status,
  sans,
  capturedByWhite,
  capturedByBlack,
  canUndo,
  flipped,
  onNew,
  onUndo,
  onFlip,
}: Props) {
  const rows = []
  for (let i = 0; i < sans.length; i += 2) {
    rows.push({ n: i / 2 + 1, white: sans[i], black: sans[i + 1] })
  }

  return (
    <aside className="panel">
      <div className="turn">
        <span className={`dot${turn === 'b' ? ' black' : ''}`} />
        <span>{turn === 'w' ? 'White' : 'Black'} to move</span>
      </div>
      <div className="status">{status}</div>

      <div className="buttons">
        <button type="button" className="primary" onClick={onNew}>
          New game
        </button>
        <button type="button" onClick={onUndo} disabled={!canUndo}>
          Undo
        </button>
        <button type="button" onClick={onFlip}>
          {flipped ? 'Normal view' : 'Flip board'}
        </button>
      </div>

      <h2>Moves</h2>
      <div className="moves">
        {rows.length === 0 ? (
          <div className="empty">No moves yet — White starts.</div>
        ) : (
          rows.map((r) => (
            <div className="mv" key={r.n}>
              <span className="num">{r.n}.</span>
              <span>{r.white}</span>
              <span>{r.black ?? ''}</span>
            </div>
          ))
        )}
      </div>

      <div className="captured">
        <div>
          <span className="cap-label">White captured</span>
          <div className="cap-row">
            {capturedByWhite.map((t, i) => (
              <span className="b" key={i}>
                {GLYPH[t]}
              </span>
            ))}
          </div>
        </div>
        <div>
          <span className="cap-label">Black captured</span>
          <div className="cap-row">
            {capturedByBlack.map((t, i) => (
              <span className="w" key={i}>
                {GLYPH[t]}
              </span>
            ))}
          </div>
        </div>
      </div>

      <p className="hint">Tap a piece, then tap a green square. Illegal moves are blocked automatically.</p>
    </aside>
  )
}
