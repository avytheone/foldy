import { InvalidPlan } from "../errors.ts"
import type { Address, ColumnNames } from "./plan.ts"
import { selectedNames } from "./table.ts"

/** Validates the request against declared columns without opening the input. */
export function validateAddress(address: Address, declared: ColumnNames): void {
  switch (address._tag) {
    case "Slice":
      if (!Number.isSafeInteger(address.start) || (address.end !== undefined && !Number.isSafeInteger(address.end))) {
        throw new InvalidPlan({ message: "Frame.slice bounds must be safe integers" })
      }
      return
    case "TakeAt":
      if (!Array.isArray(address.positions)) throw new InvalidPlan({ message: "Frame.takeAt requires an array of positions" })
      for (const position of address.positions) {
        if (!Number.isSafeInteger(position)) throw new InvalidPlan({ message: "Frame.takeAt positions must be safe integers" })
      }
      return
    case "Loc":
      selectedNames("Frame.indexBy", address.fields, declared)
      if (!Array.isArray(address.keys)) throw new InvalidPlan({ message: "Frame.indexBy(...).loc requires an array of labels" })
      for (const key of address.keys) {
        if (!Array.isArray(key) || key.length !== address.fields.length) {
          throw new InvalidPlan({ message: "Frame.indexBy(...).loc label arity must match the number of index columns" })
        }
        for (const value of key) {
          if (typeof value !== "string" && typeof value !== "boolean" && typeof value !== "bigint" && !Number.isFinite(value)) {
            throw new InvalidPlan({ message: "Frame.indexBy(...).loc labels must be strings, booleans, bigints or finite numbers" })
          }
        }
      }
  }
}
