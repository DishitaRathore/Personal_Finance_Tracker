import { z } from 'zod'

export const analyticsQuerySchema = z.strictObject({
  period: z.enum(['month', 'year']).default('month'),

  year: z.coerce
    .number()
    .int()
    .min(1900)
    .max(9998)
    .optional(),

  month: z.coerce
    .number()
    .int()
    .min(1)
    .max(12)
    .optional(),

  userId: z.coerce
    .number()
    .int()
    .positive()
    .max(2147483647)
    .optional()
})