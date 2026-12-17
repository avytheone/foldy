import { Effect, Iterable as Iterables, Stream } from "effect"
import { DataViolation, type FrameError } from "../errors.ts"
import type { Address, IndexAtom } from "./plan.ts"
import { attempt, forEachRow, isIterable, toRowStream, type RowData } from "./row-data.ts"

export function isEmptyAddress(address: Address): boolean {
  switch (address._tag) {
    case "Slice": {
      const { start, end } = address
      return end !== undefined && (end === 0 || (start >= end && (start < 0 || end >= 0)))
    }
    case "TakeAt": return address.positions.length === 0
    case "Loc": return address.keys.length === 0
  }
}

/** A bounded suffix in input order, allocated as rows arrive. */
class Tail {
  readonly #rows: object[] = []
  #first = 0

  readonly capacity: number

  constructor(capacity: number) { this.capacity = capacity }

  get length(): number { return this.#rows.length }

  push(row: object): object | undefined {
    if (this.#rows.length < this.capacity) {
      this.#rows.push(row)
      return undefined
    }
    const evicted = this.#rows[this.#first]
    this.#rows[this.#first] = row
    this.#first = (this.#first + 1) % this.capacity
    return evicted
  }

  at(index: number): object | undefined {
    if (index < 0 || index >= this.#rows.length) return undefined
    return this.#rows[(this.#first + index) % this.#rows.length]
  }
}

function* forwardRows(rows: Iterable<object>, start: number, end: number | undefined) {
  let skip = start
  let remaining = end === undefined ? Infinity : end - start
  for (const row of rows) {
    if (skip > 0) { skip--; continue }
    yield row
    if (--remaining === 0) return
  }
}

function forwardSlice<E, R>(rows: RowData<E, R>, start: number, end?: number): RowData<E, R> {
  if (start === 0 && end === undefined) return rows
  if (isIterable(rows)) return forwardRows(rows, start, end)
  const dropped = start === 0 ? rows : Stream.drop(rows, start)
  return end === undefined ? dropped : Stream.take(dropped, end - start)
}

interface Gathered {
  readonly add: (row: object) => void
  readonly output: () => Iterable<object>
}

function gather<E, R>(rows: RowData<E, R>, create: () => Gathered): Effect.Effect<Iterable<object>, E | FrameError, R> {
  return Effect.suspend(() => {
    const state = create()
    return Effect.flatMap(forEachRow(rows, state.add), () => attempt(state.output))
  })
}

function gatherForSlice<E, R>(rows: RowData<E, R>, create: () => Gathered): RowData<E | FrameError, R> {
  function* iterate(rows: Iterable<object>) {
    const state = create()
    for (const row of rows) state.add(row)
    yield* state.output()
  }
  return isIterable(rows) ? iterate(rows) : Stream.unwrap(Effect.map(gather(rows, create), output => toRowStream(output)))
}

function* arrayRange(rows: ReadonlyArray<object>, from: number, until: number) {
  for (let i = from; i < until; i++) yield rows[i]!
}

function normalizeSliceBound(bound: number, length: number): number {
  return bound < 0 ? Math.max(0, length + bound) : Math.min(length, bound)
}

function sliceArray(rows: ReadonlyArray<object>, start: number, end: number | undefined): Iterable<object> {
  const from = normalizeSliceBound(start, rows.length)
  const until = end === undefined ? rows.length : normalizeSliceBound(end, rows.length)
  return from === 0 && until === rows.length ? rows : arrayRange(rows, from, until)
}

function withoutTail<E, R>(rows: RowData<E, R>, size: number): RowData<E, R> {
  function* iterate(rows: Iterable<object>) {
    const tail = new Tail(size)
    for (const row of rows) {
      const evicted = tail.push(row)
      if (evicted !== undefined) yield evicted
    }
  }
  return isIterable(rows) ? iterate(rows) : Stream.suspend(() => {
    const tail = new Tail(size)
    return Stream.filter(Stream.map(rows, row => tail.push(row)), row => row !== undefined)
  })
}

function sliceFromEnd<E, R>(rows: RowData<E, R>, size: number, end: number | undefined): RowData<E | FrameError, R> {
  const absoluteEnd = end !== undefined && end >= 0 ? end : undefined
  // After end + size rows a non-negative end can no longer intersect the suffix.
  const cutoff = absoluteEnd === undefined ? undefined : absoluteEnd + size
  const prefix = cutoff !== undefined && Number.isSafeInteger(cutoff) ? forwardSlice(rows, 0, cutoff) : rows
  return gatherForSlice(prefix, () => {
    const tail = new Tail(absoluteEnd === undefined ? size : Math.min(absoluteEnd, size))
    let beforeEnd = absoluteEnd
    let afterEnd = 0
    return {
      add(row) {
        if (beforeEnd === 0) {
          if (afterEnd < size) afterEnd++
        } else {
          if (beforeEnd !== undefined) beforeEnd--
          tail.push(row)
        }
      },
      *output() {
        const from = Math.max(0, tail.length - (size - afterEnd))
        const until = end !== undefined && end < 0 ? tail.length + end : tail.length
        for (let i = from; i < until; i++) yield tail.at(i)!
      },
    }
  })
}

function sliceRows<E, R>(rows: RowData<E, R>, start: number, end: number | undefined): RowData<E | FrameError, R> {
  if (Array.isArray(rows)) return sliceArray(rows, start, end)
  if (start < 0) return sliceFromEnd(rows, -start, end)
  if (end !== undefined && end < 0) return withoutTail(forwardSlice(rows, start), -end)
  return forwardSlice(rows, start, end)
}

function outOfBounds(position: number): never {
  throw new DataViolation({ rule: "position-out-of-bounds", message: `Frame.takeAt position ${position} is out of bounds` })
}

function takeArray(rows: ReadonlyArray<object>, positions: ReadonlyArray<number>): Iterable<object> {
  const length = rows.length
  for (const position of positions) {
    if (position < -length || position >= length) outOfBounds(position)
  }
  return Iterables.map(positions, position => rows[position < 0 ? length + position : position]!)
}

function takeRows<E, R>(rows: RowData<E, R>, positions: ReadonlyArray<number>): Effect.Effect<Iterable<object>, E | FrameError, R> {
  if (Array.isArray(rows)) return attempt(() => takeArray(rows, positions))
  let last = -1
  let suffix = 0
  for (const position of positions) {
    if (position < 0) suffix = Math.max(suffix, -position)
    else last = Math.max(last, position)
  }
  const prefix = suffix === 0 ? forwardSlice(rows, 0, last + 1) : rows
  return gather(prefix, () => {
    const found = new Map<number, object | undefined>()
    for (const position of positions) if (position >= 0) found.set(position, undefined)
    const tail = suffix === 0 ? undefined : new Tail(suffix)
    let index = 0
    const at = (position: number) => position < 0 ? tail?.at(tail.length + position) : found.get(position)
    return {
      add(row) {
        if (index <= last) {
          if (found.has(index)) found.set(index, row)
          index++
        }
        tail?.push(row)
      },
      output() {
        for (const position of positions) if (at(position) === undefined) outOfBounds(position)
        return Iterables.map(positions, position => at(position)!)
      },
    }
  })
}

interface KeyNode {
  children?: Map<unknown, KeyNode>
  matches?: object[]
}

function locateRows<E, R>(rows: RowData<E, R>, fields: ReadonlyArray<string>, keys: ReadonlyArray<ReadonlyArray<IndexAtom>>):
  Effect.Effect<Iterable<object>, E | FrameError, R> {
  return gather(rows, () => {
    const index: KeyNode = {}
    const requested = keys.map(key => {
      let node = index
      for (const label of key) {
        const children = node.children ??= new Map()
        let next = children.get(label)
        if (next === undefined) children.set(label, next = {})
        node = next
      }
      return node
    })
    return {
      add(row) {
        let node = index
        for (const name of fields) {
          if (!Object.hasOwn(row, name)) return
          // Exact arithmetic already represents every binary64-exact result as a number.
          // An internal Rational must not match a label by rounding it to a number.
          const next = node.children?.get(Reflect.get(row, name))
          if (next === undefined) return
          node = next
        }
        const matches = node.matches ??= []
        matches.push(row)
      },
      output() {
        for (let i = 0; i < requested.length; i++) {
          if (requested[i]!.matches === undefined) {
            throw new DataViolation({ rule: "missing-index-key", message: `Frame.indexBy(...).loc found no match for key at position ${i}` })
          }
        }
        return Iterables.flatMap(requested, node => node.matches!)
      },
    }
  })
}

export function addressRows<E, R>(address: Address, rows: RowData<E, R>): Effect.Effect<RowData<E | FrameError, R>, E | FrameError, R> {
  switch (address._tag) {
    case "Slice": return attempt(() => sliceRows(rows, address.start, address.end))
    case "TakeAt": return takeRows(rows, address.positions)
    case "Loc": return locateRows(rows, address.fields, address.keys)
  }
}
