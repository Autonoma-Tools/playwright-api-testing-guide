# Playwright API Testing: A Complete Guide

Companion code for the Autonoma blog post **[Playwright API Testing: A Complete Guide](https://getautonoma.com/blog/playwright-api-testing-guide)**.

## What's Inside

Five self-contained Playwright spec files covering every major API-testing pattern, plus a GitHub Actions CI workflow.

```
.
├── playwright.config.js            # Playwright configuration with baseURL
├── package.json                    # Dependencies (@playwright/test)
├── src/
│   ├── 01-request-context.spec.js  # GET, POST, PUT, DELETE with request.newContext()
│   ├── 02-auth-flow.spec.js        # Bearer tokens, storageState, HTTP Basic auth
│   ├── 03-intercept.spec.js        # route.fulfill(), route.abort(), route.continue()
│   ├── 04-graphql.spec.js          # GraphQL queries, variables, and error handling
│   └── 05-wait-patterns.spec.js    # waitForResponse, waitForRequest, Promise.all
├── examples/
│   ├── run-tests.sh                # Run the full suite with report
│   └── run-single-spec.sh          # Run one spec file at a time
├── .github/workflows/
│   └── api.yml                     # CI: Node 18/20 matrix, Chromium-only, caching
├── .gitignore
└── LICENSE
```

## Requirements

- **Node.js 18+** and npm

## Quickstart

```bash
# Install dependencies
npm install

# Install the Chromium browser for Playwright
npx playwright install chromium

# Run all tests
npx playwright test
```

To run a specific spec:

```bash
npx playwright test src/01-request-context.spec.js
```

To open the interactive HTML report after a test run:

```bash
npx playwright show-report
```

## Spec Overview

| File | What It Covers |
|------|----------------|
| `01-request-context.spec.js` | Creating an `APIRequestContext`, making GET/POST/PUT/DELETE requests, asserting `response.ok()` and `response.json()` |
| `02-auth-flow.spec.js` | Bearer token capture and reuse, `storageState` serialization to file, HTTP Basic auth via `httpCredentials` |
| `03-intercept.spec.js` | `page.route()` with `route.fulfill()` (mock responses), `route.abort()` (simulate failures), `route.continue()` (rewrite bodies) |
| `04-graphql.spec.js` | Sending GraphQL POST requests with `query` and `variables`, asserting `data` and checking `errors`, invalid-query handling |
| `05-wait-patterns.spec.js` | `Promise.all` + `waitForResponse` (start before trigger), predicate-form response matching, `waitForRequest` with `postDataJSON()` |

## Public APIs Used

All tests run against free, publicly available APIs — no keys or accounts required:

- [JSONPlaceholder](https://jsonplaceholder.typicode.com) — REST
- [Reqres](https://reqres.in) — Auth endpoints
- [httpbin](https://httpbin.org) — HTTP Basic auth
- [Countries GraphQL](https://countries.trevorblades.com/graphql) — GraphQL

## License

MIT
