# Running Oldtime on Replit

This repository is a pnpm workspace. The Replit preview runs the local web app
and API together from the repository root:

```bash
pnpm install --frozen-lockfile
PORT=5000 pnpm run dev
```

The app needs Node.js 22 or newer. Replit's web preview uses port 5000.

The local preview uses a SQLite database and media directory under `/tmp` and
loads preview-only sample data. It does not connect to production Cloudflare
D1 or R2, and it does not require production credentials. Preview data may be
reset when the environment is recreated. Cloudflare deployment and production
data changes are separate from this local run setup.
