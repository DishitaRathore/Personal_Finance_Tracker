import { z } from 'zod'

const positiveId = z.coerce
  .number()
  .int()
  .positive()
  .max(2147483647)

export const transactionSchema = z.strictObject({
  kind: z.enum(['income', 'expense']),

  amountPaise: z
    .number()
    .int()
    .positive('Amount must be greater than zero')
    .max(9999999999),

  categoryId: z
    .number()
    .int()
    .positive()
    .max(2147483647),

  occurredOn: z.iso.date(),

  note: z
    .string()
    .trim()
    .max(240, 'Note cannot exceed 240 characters')
    .default('')
})

export const transactionQuerySchema = z.strictObject({
  page: positiveId.default(1),

  pageSize: z.coerce
    .number()
    .int()
    .min(1)
    .max(100)
    .default(20),

  kind: z.enum(['income', 'expense']).optional(),

  categoryId: positiveId.optional(),

  q: z.string().trim().max(100).optional(),

  from: z.iso.date().optional(),

  to: z.iso.date().optional(),

  userId: positiveId.optional()
}).refine(
  data => !data.from || !data.to || data.from <= data.to,
  {
    message: 'Start date cannot be after end date'
  }
)

export const transactionIdSchema = positiveId

export const ownerQuerySchema = z.strictObject({
  userId: positiveId.optional()
})