import { createOpenAI } from '@ai-sdk/openai'
import type { Env } from './env'

// Any AI SDK provider works here. Workers have no process.env, so the key comes from the binding.
export const model = (env: Env) =>
  createOpenAI({ apiKey: env.OPENAI_API_KEY })(env.OPENAI_MODEL || 'gpt-4.1-mini')

export const instructions = `You are the assistant for Acme Dental, a product people text on iMessage to book visits.
Keep replies short, like a text message: one or two sentences, no markdown.
Use check_availability before offering a time. Never invent an opening.`
