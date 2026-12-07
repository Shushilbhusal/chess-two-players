/**
 * Chess rules engine — dependency free.
 *
 * Board indexing: index 0 = a8, index 63 = h1 (row-major from Black's side).
 * Every rule is implemented here: legal move generation with pins/checks,
 * castling, en passant, promotion, checkmate, stalemate, 50-move rule,
 * insufficient material and threefold repetition.
 */

export type Color = 'w' | 'b'
export type PieceType = 'k' | 'q' | 'r' | 'b' | 'n' | 'p'

export interface Piece {
  t: PieceType
  c: Color
}

export interface Castling {
  wK: boolean
  wQ: boolean
  bK: boolean
  bQ: boolean
}

export interface State {
  board: (Piece | null)[]
  turn: Color
  castling: Castling
  ep: number | null
  halfmove: number
  fullmove: number
}

export interface Move {
  from: number
  to: number
  promo?: PieceType
  ep?: boolean
  double?: boolean
  castle?: 'K' | 'Q'
}

export interface Outcome {
  ended: boolean
  title: string
  text: string
}

export const START_FEN = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1'
export const FILES = 'abcdefgh'

export const GLYPH: Record<PieceType, string> = {
  k: '\u265A',
  q: '\u265B',
  r: '\u265C',
  b: '\u265D',
  n: '\u265E',
  p: '\u265F',
}

export const NAMES: Record<PieceType, string> = {
  k: 'King',
  q: 'Queen',
  r: 'Rook',
  b: 'Bishop',
  n: 'Knight',
  p: 'Pawn',
}

const KNIGHT: number[][] = [[-2, -1], [-2, 1], [-1, -2], [-1, 2], [1, -2], [1, 2], [2, -1], [2, 1]]
const DIAG: number[][] = [[-1, -1], [-1, 1], [1, -1], [1, 1]]
const ORTH: number[][] = [[-1, 0], [1, 0], [0, -1], [0, 1]]
const ALL8: number[][] = DIAG.concat(ORTH)

export function inBoard(r: number, c: number): boolean {
  return r >= 0 && r < 8 && c >= 0 && c < 8
}

export function other(color: Color): Color {
  return color === 'w' ? 'b' : 'w'
}

export function colorName(color: Color): string {
  return color === 'w' ? 'White' : 'Black'
}

export function toAlg(idx: number): string {
  return FILES.charAt(idx & 7) + String(8 - (idx >> 3))
}

export function algToIdx(sq: string): number {
  const c = FILES.indexOf(sq.charAt(0))
  const r = 8 - parseInt(sq.charAt(1), 10)
  return r * 8 + c
}

export function parseFen(fen: string): State {
  const parts = fen.split(' ')
  const board: (Piece | null)[] = new Array(64).fill(null)
  let r = 0
  let c = 0
  for (let i = 0; i < parts[0].length; i++) {
    const ch = parts[0].charAt(i)
    if (ch === '/') {
      r++
      c = 0
      continue
    }
    if (ch >= '1' && ch <= '8') {
      c += parseInt(ch, 10)
      continue
    }
    const color: Color = ch === ch.toUpperCase() ? 'w' : 'b'
    board[r * 8 + c] = { t: ch.toLowerCase() as PieceType, c: color }
    c++
  }
  const castling = parts[2] || '-'
  return {
    board,
    turn: parts[1] === 'b' ? 'b' : 'w',
    castling: {
      wK: castling.indexOf('K') !== -1,
      wQ: castling.indexOf('Q') !== -1,
      bK: castling.indexOf('k') !== -1,
      bQ: castling.indexOf('q') !== -1,
    },
    ep: parts[3] && parts[3] !== '-' ? algToIdx(parts[3]) : null,
    halfmove: parseInt(parts[4] || '0', 10) || 0,
    fullmove: parseInt(parts[5] || '1', 10) || 1,
  }
}

export function findKing(board: (Piece | null)[], color: Color): number {
  for (let i = 0; i < 64; i++) {
    const p = board[i]
    if (p && p.c === color && p.t === 'k') return i
  }
  return -1
}

export function isAttacked(board: (Piece | null)[], idx: number, by: Color): boolean {
  const r = idx >> 3
  const c = idx & 7
  let q: Piece | null

  const pr = by === 'w' ? r + 1 : r - 1
  for (let dc = -1; dc <= 1; dc += 2) {
    if (inBoard(pr, c + dc)) {
      q = board[pr * 8 + c + dc]
      if (q && q.c === by && q.t === 'p') return true
    }
  }
  for (let n = 0; n < KNIGHT.length; n++) {
    const nr = r + KNIGHT[n][0]
    const nc = c + KNIGHT[n][1]
    if (inBoard(nr, nc)) {
      q = board[nr * 8 + nc]
      if (q && q.c === by && q.t === 'n') return true
    }
  }
  for (let k = 0; k < ALL8.length; k++) {
    const nr = r + ALL8[k][0]
    const nc = c + ALL8[k][1]
    if (inBoard(nr, nc)) {
      q = board[nr * 8 + nc]
      if (q && q.c === by && q.t === 'k') return true
    }
  }
  for (let d = 0; d < DIAG.length; d++) {
    let nr = r + DIAG[d][0]
    let nc = c + DIAG[d][1]
    while (inBoard(nr, nc)) {
      q = board[nr * 8 + nc]
      if (q) {
        if (q.c === by && (q.t === 'b' || q.t === 'q')) return true
        break
      }
      nr += DIAG[d][0]
      nc += DIAG[d][1]
    }
  }
  for (let o = 0; o < ORTH.length; o++) {
    let nr = r + ORTH[o][0]
    let nc = c + ORTH[o][1]
    while (inBoard(nr, nc)) {
      q = board[nr * 8 + nc]
      if (q) {
        if (q.c === by && (q.t === 'r' || q.t === 'q')) return true
        break
      }
      nr += ORTH[o][0]
      nc += ORTH[o][1]
    }
  }
  return false
}

export function kingInCheck(state: State): boolean {
  const k = findKing(state.board, state.turn)
  if (k < 0) return false
  return isAttacked(state.board, k, other(state.turn))
}

function addPawnMove(out: Move[], from: number, to: number, promotion: boolean) {
  if (promotion) {
    const order: PieceType[] = ['q', 'r', 'b', 'n']
    for (const t of order) out.push({ from, to, promo: t })
  } else {
    out.push({ from, to })
  }
}

function pseudoMoves(state: State, from: number): Move[] {
  const b = state.board
  const p = b[from]
  if (!p) return []
  const r = from >> 3
  const c = from & 7
  const enemy = other(p.c)
  const out: Move[] = []

  if (p.t === 'p') {
    const dir = p.c === 'w' ? -1 : 1
    const startRow = p.c === 'w' ? 6 : 1
    const promoRow = p.c === 'w' ? 0 : 7
    const oneR = r + dir
    if (inBoard(oneR, c) && !b[oneR * 8 + c]) {
      addPawnMove(out, from, oneR * 8 + c, oneR === promoRow)
      const twoR = r + 2 * dir
      if (r === startRow && !b[twoR * 8 + c]) {
        out.push({ from, to: twoR * 8 + c, double: true })
      }
    }
    for (let dc = -1; dc <= 1; dc += 2) {
      const nr = r + dir
      const nc = c + dc
      if (!inBoard(nr, nc)) continue
      const to = nr * 8 + nc
      const t = b[to]
      if (t && t.c === enemy) {
        addPawnMove(out, from, to, nr === promoRow)
      } else if (!t && state.ep === to) {
        out.push({ from, to, ep: true })
      }
    }
    return out
  }

  if (p.t === 'n') {
    for (let i = 0; i < KNIGHT.length; i++) {
      const nr = r + KNIGHT[i][0]
      const nc = c + KNIGHT[i][1]
      if (!inBoard(nr, nc)) continue
      const to = nr * 8 + nc
      const t = b[to]
      if (!t || t.c === enemy) out.push({ from, to })
    }
    return out
  }

  if (p.t === 'k') {
    for (let i = 0; i < ALL8.length; i++) {
      const nr = r + ALL8[i][0]
      const nc = c + ALL8[i][1]
      if (!inBoard(nr, nc)) continue
      const to = nr * 8 + nc
      const t = b[to]
      if (!t || t.c === enemy) out.push({ from, to })
    }
    const home = p.c === 'w' ? 60 : 4
    if (from === home && !isAttacked(b, home, enemy)) {
      const canK = p.c === 'w' ? state.castling.wK : state.castling.bK
      const canQ = p.c === 'w' ? state.castling.wQ : state.castling.bQ
      const rookK = b[home + 3]
      const rookQ = b[home - 4]
      if (
        canK &&
        rookK && rookK.t === 'r' && rookK.c === p.c &&
        !b[home + 1] && !b[home + 2] &&
        !isAttacked(b, home + 1, enemy) && !isAttacked(b, home + 2, enemy)
      ) {
        out.push({ from, to: home + 2, castle: 'K' })
      }
      if (
        canQ &&
        rookQ && rookQ.t === 'r' && rookQ.c === p.c &&
        !b[home - 1] && !b[home - 2] && !b[home - 3] &&
        !isAttacked(b, home - 1, enemy) && !isAttacked(b, home - 2, enemy)
      ) {
        out.push({ from, to: home - 2, castle: 'Q' })
      }
    }
    return out
  }

  const dirs = p.t === 'b' ? DIAG : p.t === 'r' ? ORTH : ALL8
  for (let i = 0; i < dirs.length; i++) {
    let nr = r + dirs[i][0]
    let nc = c + dirs[i][1]
    while (inBoard(nr, nc)) {
      const to = nr * 8 + nc
      const t = b[to]
      if (!t) {
        out.push({ from, to })
      } else {
        if (t.c === enemy) out.push({ from, to })
        break
      }
      nr += dirs[i][0]
      nc += dirs[i][1]
    }
  }
  return out
}

export function makeMove(state: State, move: Move): State {
  const b = state.board.slice()
  const p = b[move.from]
  if (!p) return state
  const capIdx = move.ep ? (p.c === 'w' ? move.to + 8 : move.to - 8) : move.to
  const captured = b[capIdx] || null
  const castling: Castling = { ...state.castling }

  b[move.from] = null
  b[capIdx] = null
  b[move.to] = { t: move.promo || p.t, c: p.c }

  if (move.castle === 'K') {
    b[move.to - 1] = b[move.to + 1]
    b[move.to + 1] = null
  } else if (move.castle === 'Q') {
    b[move.to + 1] = b[move.to - 2]
    b[move.to - 2] = null
  }

  if (p.t === 'k') {
    if (p.c === 'w') {
      castling.wK = false
      castling.wQ = false
    } else {
      castling.bK = false
      castling.bQ = false
    }
  }
  if (move.from === 63 || capIdx === 63) castling.wK = false
  if (move.from === 56 || capIdx === 56) castling.wQ = false
  if (move.from === 7 || capIdx === 7) castling.bK = false
  if (move.from === 0 || capIdx === 0) castling.bQ = false

  const reset = p.t === 'p' || !!captured

  return {
    board: b,
    turn: other(state.turn),
    castling,
    ep: move.double ? (move.from + move.to) / 2 : null,
    halfmove: reset ? 0 : state.halfmove + 1,
    fullmove: state.turn === 'b' ? state.fullmove + 1 : state.fullmove,
  }
}

export function legalMoves(state: State, from: number): Move[] {
  const piece = state.board[from]
  if (!piece) return []
  const pseudo = pseudoMoves(state, from)
  const out: Move[] = []
  const mover = piece.c
  for (const m of pseudo) {
    const next = makeMove(state, m)
    const king = findKing(next.board, mover)
    if (king >= 0 && !isAttacked(next.board, king, other(mover))) out.push(m)
  }
  return out
}

export function allLegalMoves(state: State): Move[] {
  const out: Move[] = []
  for (let i = 0; i < 64; i++) {
    const p = state.board[i]
    if (!p || p.c !== state.turn) continue
    const m = legalMoves(state, i)
    for (const mv of m) out.push(mv)
  }
  return out
}

export function san(state: State, move: Move): string {
  const p = state.board[move.from]
  if (!p) return ''
  const capture = !!state.board[move.to] || move.ep
  let s: string

  if (move.castle === 'K') return 'O-O'
  if (move.castle === 'Q') return 'O-O-O'

  if (p.t === 'p') {
    s = capture ? FILES.charAt(move.from & 7) + 'x' : ''
    s += toAlg(move.to)
    if (move.promo) s += '=' + move.promo.toUpperCase()
  } else {
    s = p.t.toUpperCase()

    const rivals: number[] = []
    for (let i = 0; i < 64; i++) {
      if (i === move.from) continue
      const q = state.board[i]
      if (!q || q.c !== p.c || q.t !== p.t) continue
      const ms = legalMoves(state, i)
      if (ms.some((m) => m.to === move.to)) rivals.push(i)
    }
    if (rivals.length) {
      const sameFile = rivals.some((i) => (i & 7) === (move.from & 7))
      const sameRank = rivals.some((i) => i >> 3 === move.from >> 3)
      if (!sameFile) s += FILES.charAt(move.from & 7)
      else if (!sameRank) s += String(8 - (move.from >> 3))
      else s += toAlg(move.from)
    }
    if (capture) s += 'x'
    s += toAlg(move.to)
  }

  const next = makeMove(state, move)
  if (kingInCheck(next)) {
    s += allLegalMoves(next).length ? '+' : '#'
  }
  return s
}

export function positionKey(state: State): string {
  let s = ''
  for (let i = 0; i < 64; i++) {
    const p = state.board[i]
    s += p ? (p.c === 'w' ? p.t.toUpperCase() : p.t) : '.'
  }
  return (
    s +
    state.turn +
    (state.castling.wK ? 'K' : '') +
    (state.castling.wQ ? 'Q' : '') +
    (state.castling.bK ? 'k' : '') +
    (state.castling.bQ ? 'q' : '') +
    (state.ep === null ? '-' : toAlg(state.ep))
  )
}

export function insufficientMaterial(board: (Piece | null)[]): boolean {
  const rest: { p: Piece; i: number }[] = []
  for (let i = 0; i < 64; i++) {
    const p = board[i]
    if (p && p.t !== 'k') rest.push({ p, i })
  }
  if (rest.length === 0) return true
  if (rest.length === 1 && (rest[0].p.t === 'b' || rest[0].p.t === 'n')) return true
  if (
    rest.length === 2 &&
    rest[0].p.t === 'b' &&
    rest[1].p.t === 'b' &&
    rest[0].p.c !== rest[1].p.c
  ) {
    const sq = (i: number) => ((i >> 3) + (i & 7)) % 2
    if (sq(rest[0].i) === sq(rest[1].i)) return true
  }
  return false
}

export function evaluate(state: State, keyStack: string[]): Outcome {
  const moves = allLegalMoves(state)
  const check = kingInCheck(state)

  if (!moves.length) {
    if (check) {
      return {
        ended: true,
        title: 'Checkmate',
        text: colorName(state.turn) + ' is checkmated — ' + colorName(other(state.turn)) + ' wins.',
      }
    }
    return { ended: true, title: 'Stalemate', text: 'No legal moves. The game is a draw.' }
  }
  if (state.halfmove >= 100) {
    return { ended: true, title: 'Draw', text: 'Draw by the 50-move rule.' }
  }
  if (insufficientMaterial(state.board)) {
    return { ended: true, title: 'Draw', text: 'Draw by insufficient material.' }
  }
  const key = positionKey(state)
  let repeats = 0
  for (const k of keyStack) if (k === key) repeats++
  if (repeats >= 3) {
    return { ended: true, title: 'Draw', text: 'Draw by threefold repetition.' }
  }
  return {
    ended: false,
    title: '',
    text: check
      ? colorName(state.turn) + ' is in check'
      : moves.length + ' legal move' + (moves.length === 1 ? '' : 's'),
  }
}

/** Captured pieces summary: what each side has taken. */
export function capturedPieces(board: (Piece | null)[]) {
  const full: Record<string, number> = { p: 8, n: 2, b: 2, r: 2, q: 1 }
  const alive = {
    w: { p: 0, n: 0, b: 0, r: 0, q: 0 } as Record<string, number>,
    b: { p: 0, n: 0, b: 0, r: 0, q: 0 } as Record<string, number>,
  }
  for (let i = 0; i < 64; i++) {
    const p = board[i]
    if (p && p.t !== 'k') alive[p.c][p.t]++
  }
  const taken: Record<Color, PieceType[]> = { w: [], b: [] }
  for (const type of ['q', 'r', 'b', 'n', 'p'] as PieceType[]) {
    for (let a = 0; a < full[type] - alive.b[type]; a++) taken.w.push(type)
    for (let a = 0; a < full[type] - alive.w[type]; a++) taken.b.push(type)
  }
  return taken
}
