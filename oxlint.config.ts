import cloudflare from "@cloudflare/oxlint-config";
import { defineConfig } from "oxlint";
import type { DummyRuleMap, OxlintConfig } from "oxlint";

// @cloudflare/oxlint-config is the base. `options` is root-only, so it is added back below.
const { options: presetOptions, ...preset } = cloudflare;

// The anti-slop rules the preset does not carry, published by @jfalava/ts-standard. An absolute
// path, as the preset uses, resolves the same from any config that spreads this one.
const antiSlop = new URL(import.meta.resolve("@jfalava/ts-standard/oxlint")).pathname;

// The preset turns on oxlint's `react` plugin, whose rules assume React and report other code.
// This package does not list `react`, so it drops the plugin.
const plugins: NonNullable<OxlintConfig["plugins"]> = [
  ...(preset.plugins ?? []),
  "typescript",
  "unicorn",
  "oxc",
];

const antiSlopRules: DummyRuleMap = {
  "anti-slop/no-module-mocking": "error",
  "anti-slop/require-safety-comment-for-type-assertion": "error",
};

// Preset rules turned off for good.
const policyRules: DummyRuleMap = {
  // Off as before the preset; not widened yet.
  "typescript/no-non-null-assertion": "off",
  "typescript/no-unsafe-type-assertion": "off",
  // Taste: `T[]` and `Array<T>` are both fine.
  "typescript/array-type": "off",
  // Effect idioms: `import * as Schema`, Data.TaggedError classes checked with instanceof, and
  // generator callbacks declared next to their Effect.gen.
  "import/no-namespace": "off",
  "@nkzw/no-instanceof": "off",
  "unicorn/consistent-function-scoping": "off",
  "array-callback-return": "off",
  // It reads only React's `htmlFor` and reports a plain `<label for>`.
  "jsx-a11y/label-has-associated-control": "off",
};

// Type-aware linting over @cloudflare/oxlint-config and the anti-slop plugin. Effect's own
// diagnostics run in typecheck and `--type-check` through tsconfig.json's
// `@effect/language-service` entry. The `lint` scripts also pass `--type-aware --type-check`.
export default defineConfig({
  ...preset,
  plugins: plugins.filter(
    (plugin, index) => plugin !== "react" && plugins.indexOf(plugin) === index,
  ),
  jsPlugins: [...(preset.jsPlugins ?? []), { name: "anti-slop", specifier: antiSlop }],
  categories: { correctness: "error" },
  env: { ...preset.env, builtin: true },
  overrides: [
    ...(preset.overrides ?? []),
    {
      // The preset relaxes these in tests; restore the correctness rule that ran there before.
      files: [
        "**/*.{test,spec,integration,e2e}.{ts,tsx,mts,cts}",
        "**/__tests__/**/*.{ts,tsx,mts,cts}",
      ],
      rules: { "typescript/unbound-method": "error" },
    },
  ],
  rules: {
    ...preset.rules,
    "typescript/no-floating-promises": "error",
    ...antiSlopRules,
    ...policyRules,
  },
  options: {
    ...presetOptions,
    typeAware: true,
    typeCheck: true,
  },
});
