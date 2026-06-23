# Contributing to OpenSub Haven

## Development setup

1. Fork and clone the repository
2. `npm install`
3. `docker compose up postgres redis -d`
4. `cp .env.example .env && npm run db:push && npm run db:seed`

## Running tests

| Command | Description |
|---------|-------------|
| `npm run test:unit` | Unit tests only — no Docker required |
| `npm run test:integration` | Integration tests — requires Docker for Testcontainers |
| `npm run test` | Full test suite |

Integration tests spin up ephemeral PostgreSQL and Redis containers via Testcontainers.

## Adding a new API route

1. Add Zod schema in `packages/shared/src/schemas/api.ts`
2. Implement service logic in `apps/api/src/services/`
3. Add route in `apps/api/src/routes/`
4. Write unit tests and an integration test in `apps/api/src/routes/__tests__/`

## Database migrations

```bash
# After changing prisma/schema.prisma
npm run db:migrate
npm run db:generate
```

## Code style

- TypeScript strict mode
- Match existing patterns in surrounding files
- Run `npm run lint` before opening a PR

## Pull requests

- Ensure CI passes (`lint`, `test:unit`, `test:integration`)
- Include tests for new behavior
- Update docs if adding public API surface
