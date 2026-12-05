# Credit Samadhaan EMI Calculator

A loan EMI calculator: a TypeScript REST API that validates input and calculates the monthly EMI, total interest and repayment schedule, with a React client.

> Sample hiring assignment. Not an official Credit Samadhaan product.

| Part                              | Stack                               | Deploys to      |
| --------------------------------- | ----------------------------------- | --------------- |
| [`backend/`](backend/README.md)   | Node.js, Express 5, TypeScript, Zod | Render (Docker) |
| [`frontend/`](frontend/README.md) | React, TypeScript, Vite             | Vercel          |

## Quick start

Requires Node 22.18 or newer.

```bash
cd backend && npm install && npm run dev     # API on http://localhost:3000
cd frontend && npm install && npm run dev    # UI on http://localhost:5173
```

Run each in its own terminal. API docs are at <http://localhost:3000/docs>. To protect them, copy `backend/.env.example` to `backend/.env` and set `DOCS_PASSWORD`.

## Architecture

```
React client ──HTTPS──▶ Express API
                          │
                          ├─ request ID + structured logging
                          ├─ security headers (Helmet)
                          ├─ CORS → rate limit → origin guard
                          ├─ body limit → Zod validation
                          └─ route → controller → service
                                     (all errors end in one handler)
```

```
backend/src/
  config/         environment schema and logger
  errors/         typed application errors
  middleware/     logging, auth, origin guard, validation, errors
  modules/emi/    routes, controller, service, schema
  modules/health/
  docs/           OpenAPI document
```

## Decisions and trade-offs

| Decision                                     | Why                                               | Trade-off                                            |
| -------------------------------------------- | ------------------------------------------------- | ---------------------------------------------------- |
| Calculation and validation on the server     | One source of truth; the UI only displays results | Needs a network round trip                           |
| Feature modules with a pure service layer    | Business rules are testable without HTTP          | More files than a single script                      |
| Zod at the boundary, unknown fields rejected | Invalid data never reaches the service            | Clients must send exactly the documented shape       |
| Schedule computed in integer paise           | No floating-point drift across 360 instalments    | The last instalment differs slightly                 |
| Environment validated at startup             | A bad deploy fails immediately                    | Every new setting needs a schema entry               |
| Origin allow-list on `/api`                  | Other websites cannot use the API                 | Scripts can forge `Origin`; it is not authentication |
| In-memory rate limiting                      | No extra infrastructure                           | Valid for one instance; scaling out needs Redis      |
| No database                                  | There is nothing to persist                       | No calculation history                               |

## Calculation

Reducing balance: `EMI = P × r / (1 − (1 + r)^−n)`, where `P` is the principal, `r` the monthly rate and `n` the number of months. At 0% interest it is `P / n`. The implementation uses `log1p` and `expm1` to stay precise at very small rates.

The summary rounds only its final figures, while the schedule rounds every instalment, so their totals can differ slightly on long loans.

## Quality

- Unit and integration tests with coverage thresholds: `npm run check` in `backend/`.
- Strict TypeScript and type-aware ESLint on the backend.
- Husky: lint-staged before commit, Conventional Commits, full check before push.

## Deployment

1. **Render:** New → Blueprint, select this repository and set the Blueprint path to `backend/render.yaml`. Provide `CORS_ORIGINS` and `DOCS_PASSWORD`.
2. **Vercel:** import this repository, set the Root Directory to `frontend` and add `VITE_API_URL` with the Render URL.
3. Set `CORS_ORIGINS` on Render to the Vercel production URL and the API's own URL (for "Try it out" in the docs), comma-separated, then redeploy.

Vercel preview URLs are not in the allow-list, so they cannot call the API.

## What I would add next

- A shared rate-limit store before running more than one instance.
- A CI pipeline that runs the same checks as the Git hooks.
- Frontend tests for the form and schedule.
- Error tracking and metrics.
