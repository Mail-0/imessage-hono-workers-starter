# Working on this repo

This is a public starter: a Hono app on Cloudflare Workers that answers iMessage conversations through Keiki's external harness, with the model run by the Vercel AI SDK.

- Use only real `@onkeiki/*` exports. Check the package's types in `node_modules/@onkeiki/*` before using an API.
- Agent tools are channel-neutral (`check_availability`, `lookup_order`, `reply`, `send_file`), never named after a channel (`imessage_*`).
- Secrets live only in environment variables: Worker secrets in production, `.dev.vars` locally. `.env`, `.env*.local` and `.dev.vars` stay gitignored; `.env.example` lists every variable with no values.
- Keep the app small and readable: one file per concern, no frameworks beyond Hono, Workers and the AI SDK.
- README claims must match the code. Update the README in the same commit as the code it describes.
- Copy follows Keiki positioning: "Put your product in iMessage". Say "your product", not "your company" or "business". Don't name competitors, write comparison copy, or make unconfirmed claims.
- Before pushing, run `npm run typecheck` and `npm run build` (`wrangler deploy --dry-run`).
