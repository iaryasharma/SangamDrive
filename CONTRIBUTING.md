# Contributing to SangamDrive

Thanks for helping improve SangamDrive. This repo is a monorepo — please keep changes focused and match existing patterns.

## Ways to contribute

- Bug reports and reproducible issues
- Documentation fixes (`docs/`, root `README.md`)
- UI / accessibility polish
- Tests and security hardening
- Self-host / deploy script improvements

## Development setup

1. Fork and clone the repo
2. Follow the **Self-host → Quick start** section in [`README.md`](README.md)
3. Copy env templates (never commit filled `.env` / `.env.local` files):

```bash
cp .env.example .env
cp web/.env.example web/.env.local
cp upload-service/.env.example upload-service/.env
```

4. Run both services (`npm run dev:web`, `npm run dev:upload`)

## Before you open a PR

- [ ] `npm test` passes
- [ ] You did not commit secrets, tokens, or real connection strings
- [ ] UI changes still match [`docs/DESIGN.md`](docs/DESIGN.md) when relevant
- [ ] Product/architecture drift is reflected in `docs/` in the same PR
- [ ] New API routes call session/auth helpers (do not leave `/api/*` open)

## Pull request guidelines

- One concern per PR when practical
- Describe **problem → approach → how you verified**
- Link related issues
- Credit [9Drive](https://github.com/zenhosta/9drive) inspiration stays in the README — do not remove it

## Security

Do **not** open public issues for vulnerabilities that expose user data or tokens. See [`SECURITY.md`](SECURITY.md).

## Code of conduct

Be respectful. See [`CODE_OF_CONDUCT.md`](CODE_OF_CONDUCT.md).
