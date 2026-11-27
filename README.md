# Appofficial

Oldtime installable web app, Cloudflare Pages Functions, Cloudflare API Worker source, database migrations, and the companion mobile wrapper.

## Architecture

The web app is served by Cloudflare Pages. Same-origin API requests pass through Pages Functions to the private oldtime-api Worker. Production data remains in Cloudflare D1 and R2. The Expo wrapper and shared libraries are included as source.

## Local checks

Use Node.js 22+ and the pnpm version in package.json. Install with pnpm install --frozen-lockfile. Build the web app with pnpm --filter @workspace/oldtimehive run build; run the API checks with pnpm --filter @workspace/api-server run typecheck and pnpm --filter @workspace/api-server run test.

## Secrets and production data

Provide runtime credentials through Cloudflare secret settings, never source control. This repository contains source and migrations, not production user records or uploaded media. Review the D1 migration journal and obtain release approval before applying migrations or publishing. No GitHub workflow is configured to deploy production automatically.
