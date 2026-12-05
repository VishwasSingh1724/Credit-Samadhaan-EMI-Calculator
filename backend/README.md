# Credit Samadhaan EMI API

A REST API that validates loan details and calculates the monthly EMI and total interest. Node.js, Express 5, TypeScript, Zod and Docker. A minimal React client lives in [`../frontend`](../frontend/README.md).

## Quick start

All commands run inside `backend/`. Requires Node 22.18 or newer.

```bash
npm install
npm run dev                  # http://localhost:3000
```

Or with Docker:

```bash
docker compose up --build
```

Swagger UI is at <http://localhost:3000/docs>. The OpenAPI document is served at `/openapi.json` and committed as [`openapi.json`](openapi.json).

## Scripts

| Command               | Purpose                                  |
| --------------------- | ---------------------------------------- |
| `npm run dev`         | Run with reload                          |
| `npm run check`       | Format check, lint, type-check and tests |
| `npm run build`       | Compile to `dist/`                       |
| `npm run docs:export` | Regenerate `openapi.json`                |
| `npm start`           | Run the compiled server                  |

## Architecture

```
src/
  config/          validated environment, logger
  errors/          typed application errors
  middleware/      request logging, body validation, error handling
  modules/emi/     routes → controller → service, with schema
  modules/health/  liveness
  docs/            OpenAPI document
  app.ts           app composition
  server.ts        startup and graceful shutdown
tests/
  unit/            schema and calculation
  integration/     HTTP behaviour
```

A request passes through logging and security headers, CORS, rate limiting, body parsing and schema validation before reaching the controller. The service is pure, with no knowledge of HTTP. All failures end in one error handler.

## API

### `POST /api/v1/emi`

```bash
curl -X POST http://localhost:3000/api/v1/emi \
  -H 'Content-Type: application/json' \
  -H 'Origin: http://localhost:5173' \
  -d '{"amount": 100000, "rate": 12, "tenure": 1, "tenureUnit": "years"}'
```

```json
{ "months": 12, "emi": 8884.88, "totalInterest": 6618.55, "totalPayment": 106618.55 }
```

| Field        | Rule                          |
| ------------ | ----------------------------- |
| `amount`     | 1,000 to 10,00,00,000         |
| `rate`       | 0 to 50 (% per year)          |
| `tenure`     | Adds up to 1–360 whole months |
| `tenureUnit` | `years` or `months`           |

Numeric strings with commas are accepted. Unknown fields are rejected.

Errors share one shape:

```json
{
  "error": {
    "code": "VALIDATION_FAILED",
    "message": "Validation failed",
    "details": { "rate": "Enter a rate from 0% to 50%." },
    "requestId": "…"
  }
}
```

Statuses: 400 malformed JSON, 403 origin not allowed, 404 unknown route, 413 body over 1 KB, 415 not JSON, 422 validation, 429 rate limited, 500 unexpected.

### `POST /api/v1/emi/schedule`

Takes the same body and returns the same summary plus a `schedule` array with one entry per month:

```json
{ "month": 1, "payment": 10746.95, "principal": 6371.95, "interest": 4375, "balance": 493628.05 }
```

The schedule is computed in whole paise, and the last instalment absorbs the rounding difference.

### `GET /health`

Liveness check used by Docker and Render.

## Configuration

See [`.env.example`](.env.example). The environment is validated at startup and the process exits if it is invalid.

## Security

- `/api` serves only the origins in `CORS_ORIGINS`; other requests get 403. In production an empty list blocks everything.
- Non-browser clients can forge the `Origin` header, so this is not authentication. A secret in a public frontend would not be either.
- Rate limiting, a 1 KB body limit, strict schema validation and Helmet headers limit abuse.
- `/docs` and `/openapi.json` need the `DOCS_PASSWORD` (any username). `/health` is public. To use "Try it out" in the deployed docs, add the API's own URL to `CORS_ORIGINS`.

## Deployment

See the [root README](../README.md#deployment).

## Design decisions

- **EMI formula:** reducing balance, `P × r / (1 − (1 + r)^−n)`; `P / n` at 0%.
- **Server-side validation only.** One source of truth; the UI displays the API's field errors.
- **No database.** The calculation has nothing to persist.
- **Rounding.** The summary rounds only its response; the schedule rounds every instalment, as lenders do, so their totals can differ by a few paise or rupees on long loans.
- **Rate limits are kept in memory,** which suits one instance. Scaling out needs a shared store.

## Git hooks

Installed by `npm install`: lint-staged before commit, Conventional Commits on the message, and the full check before push.
