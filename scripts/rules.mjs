// Rule spot-checks beyond raw node counts: mate, draws, notation, special moves.
import {
  parseFen,
  makeMove,
  legalMoves,
  allLegalMoves,
  san,
  evaluate,
  positionKey,
  START_FEN,
} from '/tmp/engine.mjs'

let failed = 0
function check(name, cond, extra = '') {
  if (!cond) failed++
  console.log(`${cond ? 'PASS' : 'FAIL'} ${name}${extra ? ' — ' + extra : ''}`)
}

let s = parseFen(START_FEN)
for (const [from, to] of [['f2', 'f3'], ['e7', 'e5'], ['g2', 'g4'], ['d8', 'h4']]) {
  const idx = (sq) => (8 - Number(sq[1])) * 8 + 'abcdefgh'.indexOf(sq[0])
  const mv = legalMoves(s, idx(from)).find((m) => m.to === idx(to))
  s = makeMove(s, mv)
}
let ev = evaluate(s, [positionKey(s)])
check("fool's mate", ev.ended && ev.title === 'Checkmate', ev.text)

s = parseFen('7k/5Q2/6K1/8/8/8/8/8 b - - 0 1')
ev = evaluate(s, [positionKey(s)])
check('stalemate', ev.ended && ev.title === 'Stalemate', ev.text)

s = parseFen('r3k2r/8/8/8/8/8/8/R3K2R w KQkq - 0 1')
const castle = legalMoves(s, 60).find((m) => m.castle === 'K')
check('castling available', !!castle)
check('castling SAN', castle && san(s, castle) === 'O-O', castle && san(s, castle))
const after = makeMove(s, castle)
check('rook landed on f1', after.board[61] && after.board[61].t === 'r', JSON.stringify(after.board[61]))

s = parseFen('rnbqkbnr/ppp1pppp/8/3pP3/8/8/PPPP1PPP/RNBQKBNR w KQkq d6 0 2')
const ep = legalMoves(s, 28).find((m) => m.ep)
check('en passant SAN', ep && san(s, ep) === 'exd6', ep && san(s, ep))
const afterEp = makeMove(s, ep)
check('captured pawn removed from d5', afterEp.board[27] === null)

s = parseFen('8/2P5/8/8/8/8/8/k1K5 w - - 0 1')
const promo = legalMoves(s, 10).find((m) => m.promo === 'n')
check('promotion SAN', promo && san(s, promo) === 'c8=N', promo && san(s, promo))

s = parseFen('8/8/8/4k3/8/8/8/4K3 w - - 0 1')
ev = evaluate(s, [positionKey(s)])
check('K vs K draw', ev.ended && ev.title === 'Draw', ev.text)

s = parseFen('8/8/8/4k3/8/8/8/3QK3 w - - 100 60')
ev = evaluate(s, [positionKey(s)])
check('50-move draw', ev.ended && ev.text.includes('50-move'), ev.text)

s = parseFen(START_FEN)
const key = positionKey(s)
ev = evaluate(s, [key, key, key])
check('threefold draw', ev.ended && ev.text.includes('threefold'), ev.text)

check('20 opening moves', allLegalMoves(parseFen(START_FEN)).length === 20)

console.log(failed === 0 ? 'ALL RULE CHECKS PASS' : `${failed} RULE CHECKS FAILED`)
process.exit(failed === 0 ? 0 : 1)
