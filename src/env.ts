// Worker bindings. Set secrets with `wrangler secret put`, or in .dev.vars for `wrangler dev`.
export type Env = {
  OPENAI_API_KEY: string
  OPENAI_MODEL?: string
  KEIKI_SIGNING_SECRET?: string
}
