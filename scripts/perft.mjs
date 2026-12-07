// Perft verification for the TypeScript engine (bundled to /tmp/engine.mjs first).
import { parseFen, allLegalMoves, makeMove } from '/tmp/engine.mjs'

function perft(state, depth) {
  if (depth === 0) return 1
  const moves = allLegalMoves(state)
  if (depth === 1) return moves.length
  let n = 0
  for (const m of moves) n += perft(makeMove(state, m), depth - 1)
  return n
}

const cases = [
  ['start', 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1', 3, 8902],
  ['kiwipete', 'r3k2r/p1ppqpb1/bn2pnp1/3PN3/1p2P3/2N2Q1p/PPPBBPPP/R3K2R w KQkq - 0 1', 3, 97862],
  ['endgame', '8/2p5/3p4/KP5r/1R3p1k/8/4P1P1/8 w - - 0 1', 4, 43238],
  ['promotions', 'r3k2r/Pppp1ppp/1b3nbN/nP6/BBP1P3/q4N2/Pp1P2PP/R2Q1RK1 w kq - 0 1', 3, 9467],
  ['tricky', 'rnbq1k1r/pp1Pbppp/2p5/8/2B5/8/PPP1NnPP/RNBQK2R w KQ - 1 8', 3, 62379],
  ['ep-cluster', 'r4rk1/1pp1qppp/p1np1n2/2b1p1B1/2B1P1b1/P1NP1N2/1PP1QPPP/R4RK1 w - - 0 10', 3, 89890],
]

let failed = 0
for (const [name, fen, depth, expected] of cases) {
  const t0 = Date.now()
  const got = perft(parseFen(fen), depth)
  const ok = got === expected
  if (!ok) failed++
  console.log(`${ok ? 'PASS' : 'FAIL'} ${name} perft(${depth}) = ${got} (expected ${expected}) ${Date.now() - t0}ms`)
}
console.log(failed === 0 ? 'ALL PERFT PASS' : `${failed} PERFT FAILURES`)
process.exit(failed === 0 ? 0 : 1)
