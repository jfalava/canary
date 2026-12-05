import { defineConfig } from "oxfmt";

// Docs and editor files the CI `changes` filter and Workers Builds skip (see ci.yml): a push
// touching only these runs no check, so `check` must never read them. Bare names match at any
// depth; the rest are root paths, matched only below this directory.
export default defineConfig({
  ignorePatterns: [
    "README.md",
    "AGENTS.md",
    "CLAUDE.md",
    "STANDARD.md",
    ".agents/**",
    ".zed/**",
    ".vscode/**",
    ".github/dependabot.yml",
  ],
});
