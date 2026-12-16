import { Schema } from "effect"
import { fail } from "../error.ts"
import { model, type PcaAxis, type PcaFit, type PreparedPca } from "../pca.ts"
import { codec, type Identity } from "./declaration.ts"
import { dot } from "./numbers.ts"

const positive = Schema.Finite.check(Schema.isGreaterThan(0))

function wire<I extends string, V extends number>(
  [id, version]: Identity<I, V>, bindings: string, { ddof, tolerance }: PreparedPca<string, string>,
) {
  return Schema.Struct({
    format: Schema.Literal("foldy/pca/1"), id: Schema.Literal(id), version: Schema.Literal(version),
    bindings: Schema.Literal(bindings), ddof: Schema.Literal(ddof), tolerance: Schema.Literal(tolerance),
    features: Schema.Array(Schema.Struct({
      name: Schema.NonEmptyString, unit: positive, origin: Schema.Finite, offset: Schema.Finite, deviation: positive,
    })),
    spectrum: Schema.Array(Schema.Finite.check(Schema.isGreaterThanOrEqualTo(0))),
    axes: Schema.Array(Schema.Struct({ name: Schema.NonEmptyString, loadings: Schema.Array(Schema.Finite) })),
  })
}

export type PcaSnapshot<I extends string, V extends number> = ReturnType<typeof wire<I, V>>["Type"]

export function pcaCodec<I extends string, V extends number, X extends object, C extends string, K extends string, M extends PcaFit<X, C, K>>(
  identity: Identity<I, V>, bindings: string, plan: PreparedPca<C, K>, wrap: (fit: PcaFit<X, C, K>) => M,
) {
  const { names, axes, ddof, tolerance, expressions } = plan
  return codec<I, V, M, PcaSnapshot<I, V>>(identity, wire(identity, bindings, plan), fit => ({
    format: "foldy/pca/1", id: identity[0], version: identity[1], bindings, ddof, tolerance,
    features: fit[model].features, spectrum: fit.spectrum,
    axes: axes.map(name => ({ name, loadings: names.map(feature => fit.axes[name].loadings[feature]) })),
  }), snapshot => {
    const { features, spectrum } = snapshot
    const width = names.length
    if (features.length !== width || features.some((f, i) => f.name !== names[i]) || axes.length !== snapshot.axes.length ||
      spectrum.length !== width || spectrum.some((x, i) => i > 0 && x > spectrum[i - 1]!) ||
      Math.abs(spectrum.reduce((a, b) => a + b, 0) - width) > 1e-10 * width) {
      fail("InvalidArgument", "Invalid PCA features, dimensions or spectrum")
    }
    const restored = Object.create(null) as Record<K, PcaAxis<C>>
    for (const [i, axis] of snapshot.axes.entries()) {
      const { name, loadings } = axis
      const first = loadings.find(v => Math.abs(v) > tolerance)
      const norm = dot(loadings, loadings)
      if (name !== axes[i] || loadings.length !== width || first === undefined || first < 0 ||
        !Number.isFinite(norm) || Math.abs(norm - 1) > 1e-10) {
        fail("InvalidArgument", "Invalid PCA axis, orientation or length")
      }
      for (let j = 0; j < i; j++) {
        if (Math.abs(dot(loadings, snapshot.axes[j]!.loadings)) > 1e-10) fail("InvalidArgument", "PCA axes must be orthogonal")
      }
      const values = Object.create(null) as Record<C, number>
      for (const [j, key] of names.entries()) values[key] = loadings[j]!
      restored[axes[i]!] = Object.freeze({ eigenvalue: spectrum[i]!, loadings: Object.freeze(values) })
    }
    return wrap(Object.freeze({
      axes: Object.freeze(restored), spectrum: Object.freeze(spectrum),
      [model]: Object.freeze({
        expressions, features: Object.freeze(features.map((f, i) => Object.freeze({ ...f, name: names[i]! }))),
      }),
    }))
  })
}
