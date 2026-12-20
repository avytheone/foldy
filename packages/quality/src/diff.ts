import type { ColumnProfile, Profile } from "./profile.ts"

export interface Difference<K extends string = string> {
  readonly _tag: "Difference"
  readonly rateUnit: "fraction"
  readonly rows: number
  readonly columns: Readonly<Record<K, ColumnProfile>>
}

export interface IncompatibleProfiles {
  readonly _tag: "IncompatibleProfiles"
  readonly reason: "columns" | "missingPolicy" | "scope"
  readonly before: string | readonly string[]
  readonly after: string | readonly string[]
}

/** Subtract before from after for each named measure. A rate needs two non-empty inputs. */
export function diff<K extends string>(before: Profile<K>, after: Profile): Difference<K> | IncompatibleProfiles {
  for (const reason of ["scope", "missingPolicy"] as const) {
    if (before[reason] !== after[reason]) {
      return { _tag: "IncompatibleProfiles", reason, before: before[reason], after: after[reason] }
    }
  }
  const names = Object.keys(before.columns) as K[]
  const next = Object.keys(after.columns)
  if (names.length !== next.length || names.some(name => !Object.hasOwn(after.columns, name))) {
    return { _tag: "IncompatibleProfiles", reason: "columns", before: names, after: next }
  }
  const columns = Object.fromEntries(names.map(name => {
    const a = before.columns[name], b = after.columns[name]!
    return [name, {
      known: b.known - a.known, missing: b.missing - a.missing,
      missingRate: a.missingRate === null || b.missingRate === null ? null : b.missingRate - a.missingRate,
      distinctKnown: b.distinctKnown - a.distinctKnown, duplicates: b.duplicates - a.duplicates,
    }] as const
  })) as Record<K, ColumnProfile>
  return { _tag: "Difference", rateUnit: "fraction", rows: after.rows - before.rows, columns }
}
