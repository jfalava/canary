import { recommended } from "@effect/tsgo/oxlint-presets";
import { defineConfig } from "oxlint";

// Type-aware linting over the built-in plugins and the @effect/tsgo recommended
// preset. The `lint` scripts also pass `--type-aware --type-check`.
export default defineConfig({
  plugins: [...(recommended.plugins ?? []), "typescript", "unicorn", "oxc"],
  categories: { correctness: "error" },
  env: { builtin: true },
  rules: {
    ...recommended.rules,
    "typescript/no-floating-promises": "error",
  },
  options: {
    typeAware: true,
    typeCheck: true,
  },
});
