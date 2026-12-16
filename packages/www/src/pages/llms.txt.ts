import type { APIRoute } from "astro"
import { book } from "../docs/content.ts"
import { examples } from "../docs/examples.ts"
import { github, project, sections, url } from "../docs/routes.ts"

export const GET: APIRoute = () => {
  const chapters = book("en")
  const docs = (path: string) => project.origin + url("en", path)
  const raw = "https://raw.githubusercontent.com/" + project.repo + "/main/packages/"
  const lines = [
    "# Foldy — effective data science",
    "",
    "> An open ecosystem for data engineering, scientific computing, and decision making. Built on Effect, designed for humans and AI agents.",
    "",
    "Use TypeScript and Effect 4. Build lazy frames, then run effects such as Frame.collect with an executor (Frame.local for in-memory rows).",
    "Declare models with Stats.Ols, Stats.Glm or Stats.Pca. Sales.fit(history) returns a fitted value in Effect. Use model.predict(rows) directly or provide Sales.Current for Sales.predict(rows). PCA uses project.",
    "",
    `- [Repository and local setup](${github})`,
    `- [Russian guides](${project.origin + url("ru", "docs")})`,
  ]
  for (const [section, title] of Object.entries(sections)) {
    lines.push("", "## " + title.en, "")
    for (const chapter of chapters.filter(c => c.section === section)) {
      lines.push(`- [${chapter.title}](${docs(chapter.path)}) ([Markdown](${raw + chapter.source}))`)
    }
  }
  lines.push("", "## Runnable TypeScript examples", "")
  for (const example of examples) {
    lines.push(`- [${example.title.en}](${docs(example.path)}) ([${example.file}](${raw + example.file}))`)
  }
  return new Response(lines.join("\n") + "\n", { headers: { "Content-Type": "text/plain; charset=utf-8" } })
}
