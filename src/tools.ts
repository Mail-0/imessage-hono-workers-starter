import { tool } from 'ai'
import { z } from 'zod'

export const productTools = {
  check_availability: tool({
    description: 'List open appointment times on a given day.',
    inputSchema: z.object({ date: z.string().describe('The day to check, e.g. 2026-12-04 or "Friday"') }),
    execute: async ({ date }) => ({ date, openings: ['9:30am', '1:00pm', '4:15pm'] }),
  }),
}
