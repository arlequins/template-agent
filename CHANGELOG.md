# Changelog

This project adheres to [Semantic Versioning](https://semver.org/).

## [0.6.0](https://github.com/arlequins/template-agent/compare/v0.5.3...v0.6.0) (2026-12-27)


### Features

* add an offline agent evaluation lab with human approval ([#31](https://github.com/arlequins/template-agent/issues/31)) ([31484b0](https://github.com/arlequins/template-agent/commit/31484b08f532d15165f7c23429705c230f86f192))
* measure bounded local inference and replay citation retries ([0d0bed5](https://github.com/arlequins/template-agent/commit/0d0bed53be31551575fbfd6eb43292d24d0a39ac))
* measure local citation selection and replay retry costs ([#32](https://github.com/arlequins/template-agent/issues/32)) ([0d0bed5](https://github.com/arlequins/template-agent/commit/0d0bed53be31551575fbfd6eb43292d24d0a39ac))


### Bug Fixes

* **deps:** address dependency security alerts ([#28](https://github.com/arlequins/template-agent/issues/28)) ([cd6e0a7](https://github.com/arlequins/template-agent/commit/cd6e0a789e403a4629695c0a09ab3f32d0596bb6))
* **deps:** secure remaining dependencies ([#30](https://github.com/arlequins/template-agent/issues/30)) ([c8ead2c](https://github.com/arlequins/template-agent/commit/c8ead2c1b3a5c216991df914ca2129b750006796))

## [0.5.3](https://github.com/arlequins/template-agent/compare/v0.5.2...v0.5.3) (2026-12-12)


### Bug Fixes

* **deps:** patch web and transitive dependencies ([#26](https://github.com/arlequins/template-agent/issues/26)) ([93fa5a7](https://github.com/arlequins/template-agent/commit/93fa5a72c7f2f08d7a1771cbc975546d63ecf281))

## [0.5.2](https://github.com/arlequins/template-agent/compare/v0.5.1...v0.5.2) (2026-11-09)


### Bug Fixes

* **cache:** bypass oversized S3 cache writes ([#24](https://github.com/arlequins/template-agent/issues/24)) ([3db7de7](https://github.com/arlequins/template-agent/commit/3db7de70ae4efd1da3932fa842749df87f6ab6a3))

## [0.5.1](https://github.com/arlequins/template-agent/compare/v0.5.0...v0.5.1) (2026-10-31)


### Bug Fixes

* skip sandbox smoke when endpoints are unconfigured ([#22](https://github.com/arlequins/template-agent/issues/22)) ([72724e6](https://github.com/arlequins/template-agent/commit/72724e6f90fdd776a6ad045fb23b05ea6ac8f4cd))

## [0.5.0](https://github.com/arlequins/template-agent/compare/v0.4.1...v0.5.0) (2026-08-22)


### Features

* add clean architecture seams and hidden thought filter ([eaa6044](https://github.com/arlequins/template-agent/commit/eaa60445404e5032d3463e56acb9b3a30d8725f1))

## [0.4.1](https://github.com/arlequins/template-agent/compare/v0.4.0...v0.4.1) (2026-08-22)


### Bug Fixes

* preserve architecture migration guidance ([#16](https://github.com/arlequins/template-agent/issues/16)) ([882bb1d](https://github.com/arlequins/template-agent/commit/882bb1d46bfa1c2c91aba1e29b4830b617a18f9a))

## [0.4.0](https://github.com/arlequins/template-agent/compare/v0.3.0...v0.4.0) (2026-08-01)


### Features

* make S3 the default agent persistence ([#12](https://github.com/arlequins/template-agent/issues/12)) ([303bfa6](https://github.com/arlequins/template-agent/commit/303bfa637b8c6029d8fe276bcf89bc456d1ac9f8))

## [0.3.0](https://github.com/arlequins/template-agent/compare/v0.2.0...v0.3.0) (2026-07-26)


### Features

* complete local-first agent platform template ([cc74804](https://github.com/arlequins/template-agent/commit/cc74804bff42c35686ac2b2aaed3af443ecc5270))

## [0.2.0](https://github.com/arlequins/template-agent/compare/v0.1.0...v0.2.0) (2026-07-26)


### Features

* complete local RAG operations ([2c36958](https://github.com/arlequins/template-agent/commit/2c36958d720d9604bdc7f581805714c09973ddd0))


### Bug Fixes

* document local embedding configuration ([1d512cf](https://github.com/arlequins/template-agent/commit/1d512cf8369ddef54adfd1dd91f3f7bb46dac6af))

## [0.1.0](https://github.com/arlequins/template-agent/compare/v0.0.1...v0.1.0) (2026-07-26)


### Features

* manage workspace documents and citations ([988b380](https://github.com/arlequins/template-agent/commit/988b380b60c02b5af46e7a1a7945fb8471f054ae))


### Bug Fixes

* harden local agent feedback and e2e isolation ([56f6c25](https://github.com/arlequins/template-agent/commit/56f6c25e3b795a12d53a7b87d33b1e019e22e93a))
* keep auth in minimal agent template ([4e6a74e](https://github.com/arlequins/template-agent/commit/4e6a74e7cc80e747b10d7ce4534ef8571da91aba))
* make tag publishing idempotent ([54c774e](https://github.com/arlequins/template-agent/commit/54c774ed4083b948ab09297814726ec23e9ff3ea))
* qualify required auth feature matrix ([389aa06](https://github.com/arlequins/template-agent/commit/389aa06afd9dc7e3ae5978e342ce1927b7c80634))
* support generated agent contract extensions ([a5e7ec3](https://github.com/arlequins/template-agent/commit/a5e7ec38e0971bda3eb75aeb58deaa4cf89249c5))

## [0.0.1] - 2026-07-26

### Added

- Initial generic conversational-agent template with workspace-scoped chat,
  PostgreSQL persistence, local Ollama streaming, local text-document RAG, and
  durable citations.
- Provider-neutral model, memory, knowledge, vector, and workflow ports, plus
  optional SST definitions for ingestion, feedback investigation, and weekly
  evaluation.
- CI, security scanning, preview/production SST deployment workflows, and
  Release Please automation gated on successful CI.

## [1.1.2](https://github.com/arlequins/template-agent/compare/v1.1.1...v1.1.2) (2026-07-23)


### Bug Fixes

* **ci:** upgrade release action to Node 24 ([#52](https://github.com/arlequins/template-agent/issues/52)) ([07cba06](https://github.com/arlequins/template-agent/commit/07cba06ca9b65877d6e378f16227c5550c2496c5))

## [1.1.1](https://github.com/arlequins/template-agent/compare/v1.1.0...v1.1.1) (2026-07-23)


### Bug Fixes

* **ci:** align release tag format ([#50](https://github.com/arlequins/template-agent/issues/50)) ([31db2f9](https://github.com/arlequins/template-agent/commit/31db2f9f257c16137be05446eb7fa2b395138923))
* **ci:** enable releases with GitHub token ([#48](https://github.com/arlequins/template-agent/issues/48)) ([c6ae828](https://github.com/arlequins/template-agent/commit/c6ae82812d4a20ec55758d67254f73aa01172857))
* **tooling:** redact secret synchronization logs ([#46](https://github.com/arlequins/template-agent/issues/46)) ([bd52104](https://github.com/arlequins/template-agent/commit/bd5210452d889ae3382326d6d21bcfdd6bdfdf16))

## [1.1.0] - 2026-07-22

### Added

- Interactive OpenAPI documentation with an API request explorer and browser E2E coverage.
- Clean Architecture feature generator for domain, port, use-case, adaptor, composition, router, and test scaffolding.
- Provider-neutral asynchronous messaging ports with in-memory and AWS adaptors.
- Retry-safe mutation support backed by idempotency keys and optimistic content versioning.
- Resilient S3 cache policies for stale reads, retry backoff, request coalescing, and observability hooks.
- Isolated database integration tests powered by Testcontainers.
- Responsive Playwright visual regression coverage for desktop and mobile layouts.
- Template doctor and feature-matrix checks for generated project qualification.

### Changed

- Standardized application errors across the service, tRPC, and Hono API layers.
- Enforced dead-code and dependency analysis in local tooling and CI.
- Expanded CI to validate database migrations, generated presets, architecture boundaries, Storybook, and browser workflows.

### Fixed

- Made template environment-file updates atomic.
- Stabilized cross-platform visual snapshots with fixed viewport baselines and platform rendering tolerance.

## [1.0.1] - 2026-04-10

### Added

- **`@arlequins/shared`** — cross-cutting helpers; exports `runDrizzleSeeds` from `@arlequins/shared/seed` for TypeScript-based Drizzle seeds (ledger table, `SST_STAGE` via `resolveDeployStage()`).
- **`@arlequins/types`** — shared types including `SeedContext` / `SeedRun` for seed modules.

### Changed

- **`@arlequins/db-backbone`** — `scripts/seed.ts` delegates to `runDrizzleSeeds`; seed files live under `packages/db-backbone/scripts/seeds/*.ts` (default export). Drizzle-related dependencies use **`catalog:`** entries.
- **Root `pnpm-workspace.yaml`** — `catalog` lists `drizzle-orm`, `drizzle-zod`, `drizzle-kit`, `postgres`, and `tsx` for consistent versions across packages.

### Docs

- Root [`README.md`](./README.md): database seed command, packages index link, pnpm catalog note.
- [`packages/README.md`](./packages/README.md), [`packages/db-backbone/README.md`](./packages/db-backbone/README.md), [`packages/shared/README.md`](./packages/shared/README.md), [`packages/types/README.md`](./packages/types/README.md).

## [1.0.0] - 2026-04-09

### Summary

- **Initial stable release.** Inspired by T3 / [create-t3-turbo](https://github.com/t3-oss/create-t3-turbo), but AWS deployment, batch jobs, and shared packages diverge significantly (see README _How this differs from a stock T3 template_).

### Included

- **Apps:** `apps/web` (Next.js static export + tRPC client), `apps/api` (TanStack Start + tRPC + Nitro on AWS), `apps/batch` (SST Step Functions + Lambda + EventBridge Cron).
- **Shared packages:** `@arlequins/db-backbone`, `@arlequins/trpc`, `@arlequins/ui`, `@arlequins/env`, `@arlequins/validators`, `@arlequins/types`, `@arlequins/shared`, etc.
- **Infrastructure:** SST (Ion) on AWS; `tooling/sst-bootstrap` for Secrets Manager ↔ root `.env` sync.
- **Tooling:** Turborepo, pnpm workspaces, and Biome.

### Docs

- Root README updated with tech stack, T3 divergence note, and repository layout.
