import { unified } from "@astrojs/markdown-remark"
import { defineConfig } from "astro/config"
import { remarkWorkspaceLinks } from "./src/docs/remark-workspace-links.ts"
import { codeWrap } from "./src/docs/code-wrap.ts"
import { base, project } from "./src/docs/routes.ts"

export default defineConfig({
  site: project.origin,
  base,
  output: "static",
  trailingSlash: "always",
  markdown: {
    syntaxHighlight: { type: "shiki" },
    processor: unified({ remarkPlugins: [remarkWorkspaceLinks] }),
    shikiConfig: { theme: "github-light-high-contrast", wrap: false, transformers: codeWrap },
  },
})
