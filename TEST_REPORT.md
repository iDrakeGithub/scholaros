# Test Report

## Environment
- Node.js: v22.16.0
- npm: 10.9.2
- Global TypeScript compiler available: 5.8.3
- Workspace: isolated container
- npm registry access: metadata request timed out; offline lockfile generation failed with `ENOTCACHED`.

## Executed checks
- `node scripts/verify-project.mjs`: PASS (required files, package and TypeScript configuration, migration/security markers, authenticated resource routes, AI context checks, quiz answer-key isolation/server-managed scoring, PDF signature/storage checks, and protected AI-usage ledger).
- TypeScript/TSX syntax parsing: PASS for all source files using the globally available TypeScript compiler.
- Local import resolution: PASS for all source imports.
- Deterministic grade calculations: PASS for weighted averages, simple averages, mixed/missing weight labelling, scenario projections, and historical trend estimates.
- `npm run typecheck`: attempted; full semantic check is blocked because application dependencies and their type declarations are not installed. The run reports missing external modules and cascading implicit-any diagnostics; these are not treated as resolved source-code diagnostics.
- Package installation/lockfile: attempted online and offline; both blocked by unavailable registry metadata. No fake or incomplete lockfile was generated.

## Attempted but blocked
- `npm run lint`: invoked; blocked with `next: not found` because dependencies could not be installed.
- `npm run build`: invoked; blocked with `next: not found` because dependencies could not be installed.
- Full semantic TypeScript typecheck: invoked; blocked by missing dependency and type declarations.

## Not executed

- Live Supabase auth/RLS/storage integration: requires a configured Supabase project and credentials.
- AI generation: requires provider credentials and model.
- Browser E2E and two-account isolation tests: require installed dependencies and a configured Supabase instance.

## Release assessment
The source package, custom verification checks, and source archive are prepared. The archive is checked with `unzip -t` before delivery. A verified production runtime build cannot honestly be claimed in this environment. Before production use, install dependencies, generate and commit `package-lock.json`, run lint/typecheck/build, apply the migration, and test with two separate Supabase accounts.
