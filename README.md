# spatial-navigation monorepo

This repository is set up as an Asir-style `pnpm + turborepo + TypeScript` monorepo.

## Structure

- `apps/web`: React integration playground
- `apps/tab-web`: React tab-level navigation demo (LB/RB + LT/RT)
- `packages/runtime`: framework-agnostic focus/runtime engine
- `packages/dom`: DOM bridge and effects
- `packages/react`: React adapter layer
- `packages/vue`: Vue adapter placeholder (future milestone)
- `packages/shared`: compatibility shell (legacy)

## Quick start

```bash
pnpm install
pnpm dev
```

## Common scripts

```bash
pnpm build
pnpm lint
pnpm test
pnpm typecheck
```
