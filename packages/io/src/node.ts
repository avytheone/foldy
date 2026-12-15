import * as NodeFileSystem from "@effect/platform-node-shared/NodeFileSystem"
import * as NodePath from "@effect/platform-node-shared/NodePath"
import { Layer } from "effect"
import { FileWriter } from "./file-writer.ts"

const writer = FileWriter.layer.pipe(Layer.provide(NodePath.layer))

/** Node.js and Bun services. Only FileWriter construction requires Path. */
export const NodeFiles = {
  /** Provide FileSystem for path-based CSV and JSONL sources. */
  layerFileSystem: NodeFileSystem.layer,
  /** Provide FileWriter for file sinks while keeping its dependencies private. */
  layerWriter: writer.pipe(Layer.provide(NodeFileSystem.layer)),
  /** Provide FileSystem and FileWriter together, sharing the same file system. */
  layer: writer.pipe(Layer.provideMerge(NodeFileSystem.layer)),
} as const
