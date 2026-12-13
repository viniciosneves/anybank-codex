# Repository Guidelines

## Project Structure

Anybank is an online banking demo with an Angular 21 frontend, a Spring Boot 3.5 backend on Java 21, and PostgreSQL.

- `apps/frontend/src/app` contains routed pages, shared authentication in `core/auth`, and UI components grouped under `components/{atoms,molecules,organisms}`. Static assets live in `apps/frontend/public`. Unit tests sit beside the source, and Playwright tests live in `apps/frontend/e2e`.
- `apps/backend/src/main/java/com/anybank/backend` organizes Java code by feature, including `auth`, `user`, and `health`. Backend tests mirror the package structure under `src/test/java`. Add schema changes as new Flyway migrations under `src/main/resources/db/migration`, for example `V2__transactions.sql`.

## Build, Test, and Development

Run Make targets from the repository root.

- `make install` installs frontend dependencies. Run `make db-up` to start PostgreSQL, then `make dev` to serve Angular on port 4200 and Spring Boot on port 8080.
- `make build` builds both apps. The backend package step skips tests.
- `make test` runs both test suites. Start PostgreSQL first for the backend context test. Use `make test-frontend` or `make test-backend` to run one suite.
- `make test-e2e` starts PostgreSQL and runs the headed login flow. Playwright starts both apps as needed. Install Chromium once with `npx playwright install chromium` from `apps/frontend`.

## Coding Style and Naming

Use two-space indentation and single quotes in frontend TypeScript. Follow the frontend Prettier configuration, which sets a 100-character print width and uses the Angular parser for HTML. Give components kebab-case folders with matching `.ts` and `.html` names, such as `balance-card/balance-card.ts`. Follow existing standalone components with OnPush change detection and keep user-facing copy in Brazilian Portuguese. Match surrounding Java indentation and use PascalCase class names in lowercase feature packages.

## Testing Guidelines

Use Vitest with Angular TestBed in colocated `*.spec.ts` files. Use JUnit 5 for backend tests, following the `*Tests.java` example. Add Playwright specs under `e2e/` for browser flows. Cover changed behavior. The repository defines no coverage threshold.

## Commits and Pull Requests

The only existing commit uses a short Portuguese subject, `projeto inicial`. Keep subjects concise and specific. In pull requests, summarize the change and how you verified it, link any related issue, and include screenshots for visible UI changes.
