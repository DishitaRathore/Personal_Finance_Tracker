import { z } from 'zod'

const roleSchema = z.enum([
  'admin',
  'user',
  'read-only'
])

export const userIdSchema = z.coerce
  .number()
  .int()
  .positive()
  .max(2147483647)

export const adminCreateUserSchema = z.strictObject({

  email: z
    .string()
    .trim()
    .toLowerCase()
    .max(254)
    .pipe(z.email('Please enter a valid email address')),

  password: z
    .string()
    .min(8, 'Password must contain at least 8 characters')
    .max(128, 'Password is too long')
    .regex(/[A-Z]/, 'Include an uppercase letter')
    .regex(/[a-z]/, 'Include a lowercase letter')
    .regex(/[0-9]/, 'Include a number'),

  role: roleSchema.default('user')
})

export const adminUpdateUserSchema = z.strictObject({

  role: roleSchema.optional(),

  active: z.boolean().optional()

}).refine(
  data =>
    data.role !== undefined ||
    data.active !== undefined,
  {
    message: 'Provide a role or account status'
  }
)

export const adminUserQuerySchema = z.strictObject({

  page: z.coerce
    .number()
    .int()
    .min(1)
    .max(1000000)
    .default(1),

  pageSize: z.coerce
    .number()
    .int()
    .min(1)
    .max(100)
    .default(20),

  q: z
    .string()
    .trim()
    .max(100)
    .optional(),

  role: roleSchema.optional(),

  status: z.enum([
    'active',
    'inactive'
  ]).optional()
})