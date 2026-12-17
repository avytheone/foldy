import { Data } from "effect"

export class InvalidPlan extends Data.TaggedError("InvalidPlan")<{ readonly message: string }> { }

export class DataViolation extends Data.TaggedError("DataViolation")<{
  readonly rule: string
  readonly message: string
}> { }

export class UnsupportedOperation extends Data.TaggedError("UnsupportedOperation")<{ readonly operation: string }> {
  override get message() { return `The executor does not support ${this.operation}` }
}

export class ExportDenied extends Data.TaggedError("ExportDenied")<{ readonly message: string }> { }

export class TargetExists extends Data.TaggedError("TargetExists")<{ readonly path: string }> {
  override get message() { return `Write target already exists: ${this.path}` }
}

export class OutputLimitExceeded extends Data.TaggedError("OutputLimitExceeded")<{ readonly maxRows: number }> {
  override get message() { return `Result exceeds maxRows (${this.maxRows})` }
}

export class ExecutionFailed extends Data.TaggedError("ExecutionFailed")<{ readonly cause: unknown }> {
  override get message() { return "Could not execute the frame query" }
}

export class ExpiredMaterialization extends Data.TaggedError("ExpiredMaterialization")<{}> {
  override get message() { return "The scope of this materialized frame has closed" }
}

/** Failures added by Frame execution. Source errors keep their own types and tags. */
export type FrameError = InvalidPlan | DataViolation | UnsupportedOperation | ExportDenied
  | OutputLimitExceeded | ExecutionFailed | ExpiredMaterialization | TargetExists
