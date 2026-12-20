// Small, self-contained illustrations for GitHub and for offline tarballs.
// The figures share the README's checked JSON. No fonts or scripts are fetched.
import { readFileSync, writeFileSync } from "node:fs"
import { shifts } from "../packages/stats/examples/pilot.ts"

const blue = "#203ddd", red = "#bd3217", ink = "#17171e", grey = "#545266"
const expected = (pkg: string) => {
  const block = readFileSync("packages/" + pkg + "/README.md", "utf8").match(/^```json\n([^]*?)\n```/m)
  if (!block) throw new Error("Missing JSON answer in " + pkg)
  return JSON.parse(block[1]!)
}
const line = (d: string, color = ink, attrs = "") =>
  `<path d="${d}" fill="none" stroke="${color}" stroke-width="2"${attrs}/>`
const text = (x: number, y: number, value: string | number, color = ink, size = 25, align = "start") => {
  const label = String(value).replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;")
  return `<text x="${x}" y="${y}" text-anchor="${align}" fill="${color}" font-size="${size}">${label}</text>`
}
const chart = (height: number, ...elements: string[]) =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="960" height="${height * 4 / 3}" viewBox="0 0 720 ${height}" font-family="ui-monospace, Consolas, 'Liberation Mono', monospace" font-weight="600" letter-spacing="-1">
<rect width="720" height="${height}" fill="#faf9f5"/>
${elements.join("\n")}
</svg>\n`

function bill() {
  const rows: { title: string; copies: number; cents: number | null; total: number | null }[] = expected("frame")
  return chart(186,
    text(32, 38, "title", grey, 22), text(276, 38, "copies", grey, 22, "middle"),
    text(448, 38, "cents", grey, 22, "middle"), text(658, 38, "total", grey, 22, "end"),
    line("M32 54H688", "#d9d9e3"),
    ...rows.flatMap(({ title, copies, cents, total }, i) => {
      const y = 95 + i * 57
      const color = total === null ? red : blue
      return [
        `<circle cx="49" cy="${y - 8}" r="16" fill="${color}"/><circle cx="49" cy="${y - 8}" r="5" fill="#faf9f5"/>`,
        text(82, y, title), text(276, y, copies, ink, 26, "middle"), text(348, y, "×", grey),
        text(448, y, String(cents), color, 26, "middle"),
        line(`M524 ${y - 8}h45m-9-9 9 9-9 9`, color),
        text(658, y, String(total), color, 28, "end"),
      ]
    }))
}

function cells() {
  const { valid, invalid } = expected("io")
  return chart(186,
    text(32, 38, "#1", grey, 22), text(95, 38, "title,units", grey, 22), text(475, 38, "Source.csv", grey, 22),
    line("M32 54H688", "#d9d9e3"),
    ...["02", "?"].flatMap((cell, i) => {
      const y = 95 + i * 57
      const color = i ? red : blue
      return [
        text(32, y, "#" + invalid.record, grey, 22), text(95, y, '"' + valid[0].title + '",'),
        text(297, y, cell, color), line(`M294 ${y + 6}h${cell.length * 14}`, color),
        line(`M382 ${y - 8}h58m-9-9 9 9-9 9`, color),
        text(475, y, i ? "RecordError" : "units: " + valid[0].units, color, 26),
      ]
    }))
}

function receipts() {
  const grouped: { title: string; receipts: number }[] = expected("polars")
  // Interleave the groups so the two matching rows are separated in the input.
  const titles = grouped.flatMap(row => Array.from({ length: row.receipts }, (_, i) => ({ title: row.title, i })))
    .sort((a, b) => a.i - b.i)
  return chart(207,
    text(32, 37, "sales.parquet", grey, 22), text(393, 37, "title", grey, 22), text(680, 37, "receipts", grey, 22, "end"),
    line("M32 53H688", "#d9d9e3"),
    ...titles.flatMap(({ title }, i) => {
      const slot = grouped.findIndex(row => row.title === title)
      const y = 79 + i * 43, end = 96 + slot * 58
      const color = slot ? red : blue
      return [text(35, y + 9, title), line(`M150 ${y}C254 ${y} 265 ${end} 368 ${end}`, color),
        `<circle cx="150" cy="${y}" r="5" fill="${color}"/>`]
    }),
    ...grouped.flatMap(({ title, receipts }, slot) => {
      const y = 96 + slot * 58
      return [text(393, y + 9, title), text(678, y + 10, receipts, ink, 27, "end"),
        `<rect x="502" y="${y - 11}" width="${receipts * 64}" height="22" fill="${slot ? "#ff6124" : blue}"/>`]
    }))
}

function quality() {
  const { known, missing, distinctKnown, duplicates } = expected("quality")
  return chart(186,
    text(32, 38, "sku", grey, 22), text(252, 38, "known", grey, 22),
    text(462, 38, "missing", grey, 22), line("M32 54H688", "#d9d9e3"),
    ...["A", "A", "A", "null"].map((sku, index) =>
      text(32 + index * 39, 101, sku, index === 0 ? blue : index === 3 ? grey : red)),
    text(252, 101, known), text(462, 101, missing, red),
    line("M32 118H688", "#d9d9e3"),
    text(32, 158, "duplicates", grey, 21), text(174, 158, "="),
    text(212, 158, known), text(241, 158, "known", grey, 21), text(320, 158, "−"),
    text(361, 158, distinctKnown, blue), text(390, 158, "distinctKnown", grey, 21),
    text(589, 158, "="), text(629, 158, duplicates, red, 30))
}

function gain() {
  const { bounds: [lo, hi], estimate } = expected("stats")
  const gains = shifts.flatMap(s => s.plain == null ? [] : [s.booth - s.plain])
  const x = (n: number) => +(52 + (n + 2) * 88).toFixed(2)
  return chart(237,
    text(28, 38, "booth − plain", grey, 22), text(x(estimate), 38, "95%", red, 24, "middle"),
    ...[-2, -1, 0, 1, 2, 3, 4, 5].flatMap(n => [
      line(`M${x(n)} 60V184`, n === 0 ? ink : n === 2 ? red : "#d3d4df", n ? ' stroke-dasharray="3 5"' : ""),
      text(x(n), 216, n, n === 2 ? red : ink, 22, "middle"),
    ]),
    line("M28 184H692"),
    ...gains.map((n, i) => {
      const row = gains.slice(0, i).filter(m => m === n).length
      return `<circle cx="${x(n)}" cy="${165 - 23 * row}" r="10" fill="${blue}"/>`
    }),
    text(x(lo), 38, lo, ink, 23, "middle"), text(x(hi), 38, hi, ink, 23, "middle"),
    `<path d="M${x(lo)} 55v30m0-15H${x(hi)}m0-15v30" fill="none" stroke="#f55020" stroke-width="5"/>`,
    `<circle cx="${x(estimate)}" cy="70" r="10" fill="#f55020" stroke="#faf9f5" stroke-width="2"/>`)
}

function order() {
  const { daily, total }: { daily: number[]; total: number } = expected("forecast")
  return chart(225,
    text(32, 38, "model.predict", grey, 22), text(529, 38, "model.total", grey, 22),
    ...daily.flatMap((n, i) => {
      const x = 33 + i * 62, height = n * 11, y = 198 - height
      const peak = n === Math.max(...daily)
      return [text(x + 24, y - 10, n, peak ? red : ink, 24, "middle"),
        `<rect x="${x}" y="${y}" width="46" height="${height}" fill="${peak ? "#ff6124" : blue}"/>`,
        ...Array.from({ length: n - 1 }, (_, step) => line(`M${x} ${y + (step + 1) * 11}h46`, "#faf9f5"))]
    }),
    line("M26 198H458M473 113h48m-10-10 10 10-10 10"),
    text(600, 144, total, blue, 83, "middle"))
}

export function readmeFigures() {
  return { frame: bill(), io: cells(), polars: receipts(), quality: quality(), stats: gain(), forecast: order() }
}
if (import.meta.main) {
  for (const [pkg, svg] of Object.entries(readmeFigures())) {
    writeFileSync("packages/" + pkg + "/docs/example.svg", svg)
  }
}
