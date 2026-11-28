# iMessage bot on Cloudflare Workers with Hono

Put your product in iMessage with Keiki from a Hono app on Cloudflare Workers, in about 100 lines of code. Your code, your model, your servers. Keiki only handles the channels.

**Text it now:** text `K-XXXX` to the Keiki test line: [sms:+1XXXXXXXXXX?&body=K-XXXX](sms:+1XXXXXXXXXX?&body=K-XXXX)

<!-- YouTube demo: replace VIDEO_ID once the clip is uploaded -->
[![Demo: texting the bot on iMessage](https://img.youtube.com/vi/VIDEO_ID/maxresdefault.jpg)](https://www.youtube.com/watch?v=VIDEO_ID)

Template page: [onkeiki.com/templates/imessage-hono-workers-starter](https://onkeiki.com/templates/imessage-hono-workers-starter?ref=gh-imessage-hono-workers-starter) · Guide: [How do I run an iMessage bot on Cloudflare Workers?](https://onkeiki.com/content/how-do-i-run-an-imessage-bot-on-cloudflare-workers?ref=gh-imessage-hono-workers-starter) · Docs: [External harness](https://onkeiki.com/docs/external-harness)

## Deploy

[![Deploy to Cloudflare](https://deploy.workers.cloudflare.com/button)](https://deploy.workers.cloudflare.com/?url=https://github.com/Mail-0/imessage-hono-workers-starter)

Or from a clone: `npm install && npx wrangler deploy`. Then connect the Worker to a Keiki agent from the project folder:

```sh
npx @onkeiki/cli init --dispatch-url https://your-app.example.com/keiki/turn --skip-install
```

`init` signs you in, points your agent's dispatch URL at the Worker and writes `KEIKI_SIGNING_SECRET` to `.dev.vars`. `--skip-install` keeps it from adding packages this starter does not use, and it leaves the existing `src/keiki.ts` alone. Store both secrets on the Worker:

```sh
npx wrangler secret put KEIKI_SIGNING_SECRET
npx wrangler secret put OPENAI_API_KEY
```

[Attach an iMessage line](https://onkeiki.com/docs/channels#imessage-lines) to the agent, or use the test line above, and text it.

Run it locally:

```sh
npm install
cp .env.example .dev.vars    # add OPENAI_API_KEY and KEIKI_SIGNING_SECRET
npm run dev                  # http://localhost:8787
npx @onkeiki/cli dev --port 8787   # public tunnel URL; set <url>/keiki/turn as the dispatch URL
```

## The code

The channel layer is one Hono handler, [`src/keiki.ts`](src/keiki.ts). It verifies the signed request with `verifyKeikiRequest` from [`@onkeiki/channels`](https://www.npmjs.com/package/@onkeiki/channels), answers `202`, and hands the turn to `waitUntil`:

```ts
const rawBody = await c.req.text()
let request
try {
  request = verifyKeikiRequest({ rawBody, headers: c.req.raw.headers }, { signingSecret })
} catch (error) {
  if (error instanceof KeikiSignatureError) return c.json({ error: error.code }, 401)
  throw error
}

if (request.kind === 'turn') c.executionCtx.waitUntil(runTurn(request.turn, request.turnToken, c.env))
return c.json({ accepted: true }, 202)
```

[`src/turn.ts`](src/turn.ts) then runs `generateText` with your model and sends the answer back through a `createTurnClient` from the same package:

```ts
const result = await generateText({
  model: model(env),
  instructions: [instructions, turn.instructions].filter(Boolean).join('\n\n'),
  messages: [...history, { role: 'user', content: keikiMessagesPrompt(turn.messages) }],
  tools: productTools,
  stopWhen: stepCountIs(6),
})
await client.message(result.text, { idempotencyKey: `${turn.turnId}:reply` })
```

| File | What it does |
|---|---|
| [`src/index.ts`](src/index.ts) | The Hono app: `POST /keiki/turn` and a health check on `/` |
| [`src/keiki.ts`](src/keiki.ts) | Verifies Keiki's signature, acknowledges, schedules the turn with `waitUntil` |
| [`src/turn.ts`](src/turn.ts) | Calls the model, delivers the reply, completes the turn |
| [`src/agent.ts`](src/agent.ts) | The model and your bot's instructions |
| [`src/tools.ts`](src/tools.ts) | Your tools. `check_availability` is a stub to replace with your API |
| [`src/env.ts`](src/env.ts) | The Worker's environment bindings |

## How it works

1. Someone texts your agent's iMessage line.
2. Keiki POSTs a signed `keiki.turn` to `/keiki/turn` with the new messages, recent history, Keiki's instructions and a short-lived turn token.
3. The Worker checks the HMAC signature against the raw body. Anything unsigned or tampered with gets `401`.
4. It answers `202` straight away and passes the turn to `c.executionCtx.waitUntil`, so the Worker keeps running while the model thinks.
5. `generateText` runs on Cloudflare with your key, your instructions and your tools. `keikiMessagesPrompt` turns the inbound messages into the prompt, including Keiki's screening note on flagged messages.
6. The reply goes back through the turn client, Keiki delivers it in the iMessage thread, and `completeWithRetry` settles the turn with its token usage. Errors complete the turn as failed, so the reason shows in the trace.

Messages that arrive while a turn is running are acknowledged and left unconsumed, so Keiki answers them in the next turn.

## FAQ

### How do I run an iMessage bot on Cloudflare Workers?

Deploy this Worker, run `npx @onkeiki/cli init` with the Worker's `/keiki/turn` URL, store the signing secret and your model key as Worker secrets, and attach an iMessage line to the agent in Keiki. Keiki receives each text and posts it to your Worker; your Worker writes the answer.

### Why answer with 202 and use `waitUntil`?

Keiki wants the request acknowledged quickly, and a model call with a tool step takes a few seconds. `c.executionCtx.waitUntil` lets the Worker send the `202` first and finish the turn afterwards. Cloudflare limits how long work can continue after the response, so keep turns short or move long jobs to a Queue or Durable Object.

### What does Keiki see from my Worker?

Only what the Worker sends back: the reply text, the turn result and token counts. The model call, the prompt and `OPENAI_API_KEY` stay on Cloudflare. Keiki sends the Worker the conversation and a turn token that only works for that one turn.

### How do I connect the bot to my own data?

Edit `src/tools.ts`. Each tool is an AI SDK `tool()` with a zod schema and an `execute` function that can call your API with `fetch`. Give it a name that says what it does, like `check_availability` or `lookup_order`, not one tied to the channel, so it keeps working when the same agent picks up WhatsApp or Slack.

### Can I use a different model provider?

Yes. Install the AI SDK provider package, build it from the Worker's env in `src/agent.ts`, and add its key with `wrangler secret put`. The rest of the code does not change.

### Is Hono required?

No, but it keeps routing and the `executionCtx` binding tidy. The Keiki part is `verifyKeikiRequest` and `createTurnClient`, which take a plain raw body, headers and fetch, so the same code works in a bare `fetch` handler.

## Links

- Template page: [onkeiki.com/templates/imessage-hono-workers-starter](https://onkeiki.com/templates/imessage-hono-workers-starter?ref=gh-imessage-hono-workers-starter)
- Guide: [How do I run an iMessage bot on Cloudflare Workers?](https://onkeiki.com/content/how-do-i-run-an-imessage-bot-on-cloudflare-workers?ref=gh-imessage-hono-workers-starter)
- Docs: [External harness](https://onkeiki.com/docs/external-harness), [CLI](https://onkeiki.com/docs/cli), [AI SDK](https://onkeiki.com/docs/ai-sdk)
- Next.js version: [imessage-ai-sdk-starter](https://github.com/Mail-0/imessage-ai-sdk-starter)

## License

MIT
