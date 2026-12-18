# Check the delivery

Orbit and Relay are back to six copies, but Mono disappeared and Signals arrived. The unchanged Dunes row is absent from the diff.

[Setup](/foldy/docs/start.md). Run from the repository root.

```sh
bun packages/frame/examples/delivery.ts
```

When copying this program, include these files in the same folder.

- [shelf.ts](/foldy/docs/examples/frame/shelf.md)

[frame/examples/delivery.ts](https://github.com/avytheone/foldy/blob/main/packages/frame/examples/delivery.ts)

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"
import { shelf } from "./shelf.ts"

// A new release arrived in place of Mono. The expected delivery was just Orbit and Relay.
const after = Frame.fromRows([
  { title: "Relay", copies: 6 },
  { title: "Orbit", copies: 6 },
  { title: "Dunes", copies: 6 },
  { title: "Signals", copies: 2 },
])

const changes = shelf.pipe(
  Frame.diff(after, { key: ["title"], compare: ["copies"] }),
  Frame.collect,
)

console.log(JSON.stringify(await Effect.runPromise(changes.pipe(Effect.provide(Frame.local))), null, 2))
```

A snapshot comparison uses a key to identify the same record in two versions. Choose which fields count as a change. A new key and a vanished key are separate events.

[Join, concat and diff](/foldy/docs/combine.md)

## API in this code

[`Frame.fromRows`](/foldy/docs/reference/frame/Frame.fromRows.md) · [`Frame.diff`](/foldy/docs/reference/frame/Frame.diff.md) · [`Frame.collect`](/foldy/docs/reference/frame/Frame.collect.md) · [`Frame.local`](/foldy/docs/reference/frame/Frame.local.md)
