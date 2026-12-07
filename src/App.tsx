import { useMemo, useState } from 'react'
import Board from './components/Board'
import SidePanel from './components/SidePanel'
import {
  START_FEN,
  allLegalMoves,
  capturedPieces,
  evaluate,
  findKing,
  kingInCheck,
  legalMoves,
  makeMove,
  parseFen,
  positionKey,
  san,
  GLYPH,
  NAMES,
  type Move,
  type PieceType,
  type State,
} from './chess/engine'

interface Game {
  states: State[]
  moves: Move[]
  sans: string[]
  keys: string[]
}

const PROMO_ORDER: PieceType[] = ['q', 'r', 'b', 'n']

function freshGame(): Game {
  const s = parseFen(START_FEN)
  return { states: [s], moves: [], sans: [], keys: [positionKey(s)] }
}

export default function App() {
  const [game, setGame] = useState<Game>(freshGame)
  const [selected, setSelected] = useState<number | null>(null)
  const [targets, setTargets] = useState<Move[]>([])
  const [pending, setPending] = useState<Move[] | null>(null)
  const [flipped, setFlipped] = useState(false)
  const [dismissed, setDismissed] = useState(false)

  const state = game.states[game.states.length - 1]
  const lastMove = game.moves.length ? game.moves[game.moves.length - 1] : null
  const outcome = useMemo(() => evaluate(state, game.keys), [state, game.keys])
  const checkedKing = useMemo(
    () => (kingInCheck(state) ? findKing(state.board, state.turn) : -1),
    [state],
  )
  const captured = useMemo(() => capturedPieces(state.board), [state.board])

  const play = (move: Move) => {
    const notation = san(state, move)
    const next = makeMove(state, move)
    setGame((g) => ({
      states: [...g.states, next],
      moves: [...g.moves, move],
      sans: [...g.sans, notation],
      keys: [...g.keys, positionKey(next)],
    }))
    setSelected(null)
    setTargets([])
    setPending(null)
    setDismissed(false)
  }

  const onSquare = (idx: number) => {
    if (outcome.ended || pending) return

    const hit = targets.filter((t) => t.to === idx)
    if (hit.length) {
      const promos = hit.filter((t) => t.promo)
      if (promos.length) setPending(promos)
      else play(hit[0])
      return
    }

    const piece = state.board[idx]
    if (piece && piece.c === state.turn) {
      setSelected(idx)
      setTargets(legalMoves(state, idx))
    } else {
      setSelected(null)
      setTargets([])
    }
  }

  const newGame = () => {
    setGame(freshGame())
    setSelected(null)
    setTargets([])
    setPending(null)
    setDismissed(false)
  }

  const undo = () => {
    if (game.states.length <= 1) return
    setGame((g) => ({
      states: g.states.slice(0, -1),
      moves: g.moves.slice(0, -1),
      sans: g.sans.slice(0, -1),
      keys: g.keys.slice(0, -1),
    }))
    setSelected(null)
    setTargets([])
    setPending(null)
    setDismissed(false)
  }

  const legalCount = outcome.ended ? 0 : allLegalMoves(state).length

  return (
    <div className="app">
      <header>
        <h1>Chess</h1>
        <p>Two players · one screen · full rules</p>
      </header>

      <main>
        <div className="board-wrap">
          <Board
            board={state.board}
            flipped={flipped}
            selected={selected}
            targets={targets}
            lastMove={lastMove}
            checkedKing={checkedKing}
            onSquare={onSquare}
          />

          {pending && (
            <div className="overlay">
              <div className="dialog">
                <h2>Promote pawn</h2>
                <p>Choose a piece</p>
                <div className="promo-row">
                  {PROMO_ORDER.map((type) => {
                    const choice = pending.find((m) => m.promo === type)
                    if (!choice) return null
                    return (
                      <button
                        type="button"
                        key={type}
                        className={state.turn}
                        title={NAMES[type]}
                        onClick={() => play(choice)}
                      >
                        {GLYPH[type]}
                      </button>
                    )
                  })}
                </div>
                <button
                  type="button"
                  className="link"
                  onClick={() => {
                    setPending(null)
                    setSelected(null)
                    setTargets([])
                  }}
                >
                  Cancel
                </button>
              </div>
            </div>
          )}

          {outcome.ended && !dismissed && (
            <div className="overlay">
              <div className="dialog">
                <h2>{outcome.title}</h2>
                <p>{outcome.text}</p>
                <div className="promo-row" style={{ gap: 10 }}>
                  <button type="button" className="primary small" onClick={newGame}>
                    Play again
                  </button>
                  <button type="button" className="small" onClick={() => setDismissed(true)}>
                    Close
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>

        <SidePanel
          turn={state.turn}
          status={outcome.text || `${legalCount} legal moves`}
          sans={game.sans}
          capturedByWhite={captured.w}
          capturedByBlack={captured.b}
          canUndo={game.states.length > 1}
          flipped={flipped}
          onNew={newGame}
          onUndo={undo}
          onFlip={() => setFlipped((f) => !f)}
        />
      </main>
    </div>
  )
}
