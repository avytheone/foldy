import { Pipeable } from "effect"
import type { Plan } from "./plan.ts"

export const planKey = Symbol("Frame.plan")
declare const rowType: unique symbol

export class Query<out A extends object, out K extends object | null, out E, out R> extends Pipeable.Class {
  declare readonly [rowType]: readonly [row: A, keys: K]
  readonly [planKey]: Plan<E, R>

  constructor(plan: Plan<E, R>) {
    super()
    this[planKey] = plan
  }
}

export class Snapshot<out A extends object> extends Query<A, null, never, never> {
  declare private readonly materialized: true
}

export type AnyFrame = Query<object, null, unknown, unknown>

// Internal type for overloaded implementations. Public signatures infer the
// concrete row type from the columns a transformation selects.
export type PlanOrTransform = AnyFrame | ((input: never) => AnyFrame)
