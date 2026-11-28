import { tool } from 'ai'
import { z } from 'zod'

// Example tool. Replace the body with a call to your own API.
// Tool names describe what they do, never the channel they run on.
export const productTools = {
  check_availability: tool({
    description: 'List open appointment times on a given day.',
    inputSchema: z.object({ date: z.string().describe('The day to check, e.g. 2026-12-04 or "Friday"') }),
    execute: async ({ date }) => ({ date, openings: ['9:30am', '1:00pm', '4:15pm'] }),
  }),
}
