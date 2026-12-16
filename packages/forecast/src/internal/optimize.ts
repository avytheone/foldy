import { StatsError } from "@foldy/stats"
import { Effect } from "effect"

// Reflect the simplex at each face of the unit box. Clipping every vertex
// instead can collapse a whole dimension on the first boundary step.
function fold(x: number) {
  const d = Math.abs(x % 2)
  return d <= 1 ? d : 2 - d
}

interface Point {
  readonly x: number[]
  readonly cost: number
}

/** Deterministic multistart Nelder–Mead for the small conditional least-squares problems. */
export const minimize = Effect.fnUntraced(function*(
  cost: (parameters: readonly number[]) => number, starts: readonly number[][],
) {
  const size = starts[0]!.length
  if (size === 0) return []
  function evaluate(x: number[]): Point {
    const value = cost(x.map(fold))
    return { x, cost: Number.isFinite(value) ? value : Infinity }
  }
  let best: Point | undefined
  for (const start of starts) {
    const vertices = [evaluate(start), ...start.map((x, i) => {
      const step = x >= 0.5 ? -0.1 : x > 0 ? Math.min(x, 0.1) : 0.1
      return evaluate(start.with(i, x + step))
    })]
    for (let iteration = 0; iteration < 400 * size; iteration++) {
      if (iteration % 32 === 0) yield* Effect.yieldNow
      vertices.sort((a, b) => a.cost - b.cost)
      const low = vertices[0]!, high = vertices[size]!
      if (!Number.isFinite(low.cost)) break
      if (low.cost === 0) return low.x.map(fold)
      if (vertices.every(v => v.x.every((x, j) => Math.abs(x - low.x[j]!) < 1e-8))) {
        if (!best || low.cost < best.cost) best = low
        break
      }
      const center = Array<number>(size).fill(0)
      for (let i = 0; i < size; i++) {
        const { x } = vertices[i]!
        for (let j = 0; j < size; j++) center[j]! += x[j]! / size
      }
      const move = (factor: number) => evaluate(center.map((x, j) => x + factor * (x - high.x[j]!)))
      const reflection = move(1)
      if (reflection.cost < low.cost) {
        const expansion = move(2)
        vertices[size] = expansion.cost < reflection.cost ? expansion : reflection
      } else if (reflection.cost < vertices[size - 1]!.cost) {
        vertices[size] = reflection
      } else {
        const contraction = move(reflection.cost < high.cost ? 0.5 : -0.5)
        if (contraction.cost < Math.min(reflection.cost, high.cost)) {
          vertices[size] = contraction
        } else {
          for (let i = 1; i <= size; i++) vertices[i] = evaluate(vertices[i]!.x.map((x, j) => (x + low.x[j]!) / 2))
        }
      }
    }
  }
  if (!best) return yield* new StatsError({ reason: "NoConvergence", message: "Conditional least squares did not converge" })
  return best.x.map(fold)
})
