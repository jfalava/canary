import cloudflare from "@cloudflare/oxlint-config";
import { recommended } from "@effect/tsgo/oxlint-presets";
import { defineConfig } from "oxlint";
import type { DummyRuleMap, OxlintConfig } from "oxlint";

// @cloudflare/oxlint-config is the base. `options` is root-only, so it is added back below.
const { options: presetOptions, ...preset } = cloudflare;

// The anti-slop rules the preset does not carry (tools/oxlint/anti-slop/UPSTREAM.md). Absolute
// specifiers, as the preset uses, resolve the same from any config that spreads this one.
const antiSlop = new URL("./tools/oxlint/anti-slop/", import.meta.url).pathname;

const plugins: NonNullable<OxlintConfig["plugins"]> = [
  ...(preset.plugins ?? []),
  ...(recommended.plugins ?? []),
  "typescript",
  "unicorn",
  "oxc",
];

const antiSlopRules: DummyRuleMap = {
  "anti-slop/no-module-mocking": "error",
  "anti-slop/no-runtime-typeof": "error",
  "anti-slop/no-shape-in-symbol-names": "error",
  "anti-slop/no-unknown-parameters": "error",
  "anti-slop/require-safety-comment-for-type-assertion": "error",
  "anti-slop-effect/no-manual-effect-error-tag": "error",
  "anti-slop-effect/no-manual-tag-comparison": "error",
  "anti-slop-effect/no-manual-tagged-construction": "error",
  "anti-slop-effect/no-service-constructor-imports": "error",
  "anti-slop-effect/prefer-effect-match": "error",
};

// Preset rules turned off for good.
const policyRules: DummyRuleMap = {
  // Off as before the preset; not widened yet.
  "typescript/no-non-null-assertion": "off",
  "typescript/no-unsafe-type-assertion": "off",
  // Taste: `T[]` and `Array<T>` are both fine.
  "typescript/array-type": "off",
  // anti-slop/no-unknown-parameters only accepts an unparsed `cause`, so catch callbacks keep that
  // name.
  "unicorn/catch-error-name": "off",
  // Effect idioms: `import * as Schema`, Data.TaggedError classes checked with instanceof, and
  // generator callbacks declared next to their Effect.gen.
  "import/no-namespace": "off",
  "@nkzw/no-instanceof": "off",
  "unicorn/consistent-function-scoping": "off",
  "array-callback-return": "off",
};

// @cloudflare/oxlint-config rules that fail today, with their finding counts. Off until each is
// fixed or kept off with a reason, as the preset's migrate-oxlint-config skill describes.
const pendingRules: DummyRuleMap = {
  // New to this repo with the anti-slop remainder.
  "anti-slop-effect/no-manual-tag-comparison": "off", // 5
  "anti-slop-effect/no-service-constructor-imports": "off", // 1
  "anti-slop/no-runtime-typeof": "off", // 3
  "anti-slop/no-shape-in-symbol-names": "off", // 1
  "anti-slop/no-unknown-parameters": "off", // 3
  "anti-slop/require-safety-comment-for-type-assertion": "off", // 4
  // New to this repo with the preset.
  "quality/no-chained-type-assertions": "off", // 1
  "quality/no-conditional-empty-object-spread": "off", // 4
  "quality/no-known-value-widening": "off", // 1
  "quality/no-unsafe-dictionary-type": "off", // 9
  "typescript/consistent-type-imports": "off", // 1, `typeof import()` beside a dynamic import in a test
  "typescript/no-unsafe-return": "off", // 1
};

// Type-aware linting over @cloudflare/oxlint-config, the @effect/tsgo recommended preset and the
// anti-slop remainder. The `lint` scripts also pass `--type-aware --type-check`.
export default defineConfig({
  ...preset,
  plugins: plugins.filter((plugin, index) => plugins.indexOf(plugin) === index),
  jsPlugins: [
    ...(preset.jsPlugins ?? []),
    { name: "anti-slop", specifier: `${antiSlop}index.ts` },
    { name: "anti-slop-effect", specifier: `${antiSlop}effect/index.ts` },
  ],
  categories: { correctness: "error" },
  env: { ...preset.env, builtin: true },
  // The anti-slop remainder is vendored; lint it where it comes from.
  ignorePatterns: [...preset.ignorePatterns, "tools/oxlint/anti-slop/**"],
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
    ...recommended.rules,
    "typescript/no-floating-promises": "error",
    ...antiSlopRules,
    ...policyRules,
    ...pendingRules,
  },
  options: {
    ...presetOptions,
    typeAware: true,
    typeCheck: true,
  },
});
