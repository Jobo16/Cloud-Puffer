# Contributing / 参与开发

Cloud Puffer is an early open-source preview maintained mainly on `main`. Keep changes small and self-contained. Please read the [current status](README.en.md#current-status) and [architecture](docs/architecture.md) before proposing a feature. 中文说明见[项目首页](README.md)与[文档索引](docs/README.md)。

## Workflow / 提交流程

1. Work directly on `main` — no feature branch or PR is required. Pull before committing when working in parallel, and never force-push.
2. Run `pnpm typecheck`, `pnpm lint`, `pnpm test`, and `pnpm build`. Local setup is in the [development guide](docs/development.md).
3. Update both README languages when capabilities or status change. Update the relevant docs and tests for behavior changes.
4. Commit only the files for this change and push to `main`. GitHub Actions runs the same checks and, when they pass, builds the image and deploys production automatically; a failed check blocks deployment. There is no staging environment.

Use existing server-side business modules for identity, ownership, idempotency, and writes. Never trust a browser-provided account ID. Generate a new Drizzle migration for schema changes; do not edit applied migrations. Keep secrets, personal data, logs, and generated files out of commits. Avoid adding compatibility layers or new services without a current use case.

For security issues, follow [SECURITY.md](SECURITY.md) instead of opening a public issue.
