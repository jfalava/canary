# Canary

A Cloudflare Worker that turns authenticated alert requests into email. A caller sends `POST /v1/alerts` with a bearer token, and the Worker looks up that token's delivery policy in KV and sends the alert through Cloudflare Email. `GET /health` reports liveness and `GET /example` shows a policy and a request.

The Alchemy stack is `AlertEmail` at stage `prod`. `canary.deploy.json` holds the Worker name and domain; copy it from `canary.deploy.example.json`. `.env.example` explains how credential policies are stored in KV.

## Scripts

| Script                            | Writes files         | What it does                                                                                                                                                                   |
| --------------------------------- | -------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `bun run check`                   | no                   | The gate: `lint`, `format:check`, `typecheck` and `test`.                                                                                                                      |
| `bun run fix`                     | yes                  | `lint:fix`, then `format`.                                                                                                                                                     |
| `bun run lint` / `lint:fix`       | no / yes             | `oxlint --type-aware --type-check` with the `@effect/tsgo` recommended preset (`oxlint.config.ts`).                                                                            |
| `bun run format` / `format:check` | yes / no             | `oxfmt`.                                                                                                                                                                       |
| `bun run typecheck`               | no                   | `effect-tsgo tsrs --noEmit`: TypeScript and Effect diagnostics in one pass, tests included. The Effect policy is the plugin entry in `tsconfig.json`.                          |
| `bun run test`                    | no                   | `bun test`, run once. It needs no network or credentials.                                                                                                                      |
| `bun run plan`                    | no                   | `alchemy plan --stage prod`: shows what `deploy` would change and applies nothing. Reads `canary.deploy.json` and the remote state.                                            |
| `bun run deploy`                  | no                   | `alchemy deploy --stage prod`. Asks for confirmation.                                                                                                                          |
| `bun run destroy`                 | no                   | `alchemy destroy --stage prod`. Asks for confirmation.                                                                                                                         |
| `bun run ci:build`                | no                   | What Workers Builds runs before `ci:deploy`: `bun run check`.                                                                                                                  |
| `bun run ci:deploy`               | `canary.deploy.json` | Writes `canary.deploy.json` from the `CANARY_DEPLOY_JSON` variable, then `alchemy deploy --stage prod --yes`. Fails if the variable is unset or empty. The file is gitignored. |

`bun install` runs `prepare`, which patches tsrs and oxlint with the Effect builds (`effect-tsgo patch --no-typescript --tsrs --oxlint`). Bun is pinned once, in `packageManager`, and tools are pinned to exact versions in `devDependencies`. Bump `@effect/tsgo`, `tsrs` and `oxlint` together: `prepare` fails the install on a tsrs or oxlint version that `@effect/tsgo` does not support.

## CI and deploys

GitHub Actions runs the check, and Cloudflare Workers Builds only deploys, so no Cloudflare API token lives in GitHub secrets.

- `.github/workflows/ci.yml` runs on every push to any branch and on every pull request. Its `changes` job (`dorny/paths-filter`) compares against the pull request's base, the previous push on `main`, or the merge base with `main` on other branches. Changes that touch only `README.md`, `AGENTS.md` or `CLAUDE.md` (anywhere), a root `LICENSE*`, `.agents/`, `.zed/`, `.vscode/` or `.github/dependabot.yml` skip `check`; every other path, including the workflow files, runs `bun run check` after a frozen install. canary adds nothing to that list. `check` is skipped only when `changes` reports no code; if `changes` fails, `check` runs anyway.
- `main` should require only the `check` job (shown as `CI / check`) to pass before merging, and a skipped `check` counts as passing. Dependabot keeps the SHA-pinned actions current.
- Workers Builds on the `canary` Worker has one trigger, for `main`. Its settings live in the Cloudflare dashboard, so they are recorded here. There is no trigger for other branches.

| Setting           | Production trigger                                                                                                                                          |
| ----------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Branches          | `main`                                                                                                                                                      |
| Root directory    | `/`                                                                                                                                                         |
| Build command     | `bun run ci:build`: `bun run check` again, just before deploying                                                                                            |
| Deploy command    | `bun run ci:deploy`, which writes `canary.deploy.json` and deploys stage `prod`                                                                             |
| Build watch paths | include `*`; exclude the CI ignore list: `*README.md`, `*AGENTS.md`, `*CLAUDE.md`, `LICENSE*`, `.agents/*`, `.zed/*`, `.vscode/*`, `.github/dependabot.yml` |
| Build cache       | on                                                                                                                                                          |
| Build variables   | `CANARY_DEPLOY_JSON`: the contents of `canary.deploy.json`. Bun comes from `packageManager`.                                                                |

## Exceptions to the scripts standard

| Exception          | Why                                                                                                                                                                                                |
| ------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| No `dev` script.   | The `ServiceCatalog` KV namespace is declared with `remote()`, so `alchemy dev` would create a real namespace in Cloudflare for a `dev_<user>` stage. The tests run the Worker in process instead. |
| No `build` script. | Alchemy bundles the Worker during `deploy`; nothing else is built.                                                                                                                                 |
