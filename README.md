# Scientific Calculator

Standalone web calculator with Standard, Scientific, and Graphing modes.

## Structure

- `apps/api` - Spring Boot 3 calculator engine and SQLite-backed history
- `apps/web` - Next.js TypeScript frontend with shadcn-style UI components

## Prerequisites

- Node.js 20+
- Java 21+
- Gradle 8+

## Run

```powershell
npm install
npm run dev
```

The frontend runs on `http://localhost:3000`; the backend runs on `http://localhost:8080`.

## Useful Commands

```powershell
npm --workspace apps/web run dev
gradle :apps:api:bootRun
npm --workspace apps/web run lint
gradle :apps:api:test
```

## API

- `POST /api/calculate` evaluates an expression and stores it in history
- `POST /api/graph` samples an expression over an x range
- `GET /api/history` returns recent calculations
- `DELETE /api/history` clears history
