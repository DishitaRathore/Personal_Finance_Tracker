const str = { type: 'string' }
const int = { type: 'integer' }
const bool = { type: 'boolean' }
const num = { type: 'number' }
const date = { ...str, format: 'date' }
const time = { ...str, format: 'date-time' }
const id = { ...int, minimum: 1, maximum: 2147483647 }
const choice = (...values) => ({ ...str, enum: values })
const role = choice('admin', 'user', 'read-only')
const kind = choice('income', 'expense')
const obj = properties => ({ type: 'object', properties })
const arr = items => ({ type: 'array', items })
const ref = name => ({ $ref: '#/components/schemas/' + name })
const input = (properties, required = Object.keys(properties)) => ({
  ...obj(properties), additionalProperties: false, required
})
const email = { ...str, format: 'email', maxLength: 254, example: 'viewer@finsight.test' }
const password = { ...str, format: 'password', minLength: 1, maxLength: 128, writeOnly: true }
const signup = {
  email: { ...email, example: 'new@example.test' },
  password: { ...password, minLength: 8, description: 'Include uppercase, lowercase and a digit.' }
}
const fields = {
  kind, categoryId: id, amountPaise: { ...int, minimum: 1, maximum: 9999999999, example: 35000 },
  occurredOn: date, note: { ...str, maxLength: 240 }
}
const amounts = { income: int, expenses: int }
const schemas = {
  Login: input({ email, password }),
  Register: input(signup),
  CreateUser: input({ ...signup, role }, ['email','password']),
  EditUser: { ...obj({ role, active: bool }), minProperties: 1, additionalProperties: false },
  User: obj({ id, email: { ...str, format: 'email' }, role, active: bool, createdAt: time,
    created_at: time, transactionCount: int }),
  TransactionInput: input(fields, ['kind','categoryId','amountPaise','occurredOn']),
  Transaction: obj({ ...fields, id, userId: id, categoryName: str, createdAt: time,
    amountPaise: { ...str, example: '35000' } }),
  Pagination: obj({ page: int, pageSize: int, total: int, totalPages: int }),
  Error: obj({ success: { ...bool, example: false }, message: str }),
  Analytics: obj({
    period: choice('month','year'), year: int, month: { ...int, nullable: true },
    currency: choice('INR'), unit: choice('paise'),
    summary: obj({ totalIncome: int, totalExpenses: int, netSavings: int,
      savingsRate: { ...num, nullable: true }, transactionCount: int }),
    categoryBreakdown: arr(obj({ categoryId: id, categoryName: str, amount: int,
      percentage: num, transactionCount: int })),
    monthlyTrends: arr(obj({ month: str, monthNumber: int, ...amounts, savings: int })),
    dailyTrends: arr(obj({ day: int, ...amounts })),
    review: obj({ total: int, checked: int, flagged: int, items: arr(obj({
      id, category: str, date, amount: int, samples: int, q1: num, q3: num, threshold: int
    })) })
  })
}

const paths = {}
const content = schema => ({ 'application/json': { schema } })
const errors = { 400: 'Invalid input', 401: 'Invalid credentials or token', 403: 'Access denied',
  404: 'Record unavailable', 409: 'Conflict', 413: 'Body exceeds 16 KB', 429: 'Rate limit reached',
  500: 'Internal error' }
const query = (name, schema, description = name) => ({ name, in: 'query', schema, description })
const owner = query('userId', id, 'Only admins may supply this. Defaults to the authenticated account.')
const paging = [query('page', { ...id, default: 1 }),
  query('pageSize', { ...int, minimum: 1, maximum: 100, default: 20 }),
  query('q', { ...str, maxLength: 100 }, 'Search text')]
const user = { user: ref('User') }
const transaction = { transaction: ref('Transaction') }
const pagination = ref('Pagination')
function route(method, path, tag, summary, data, options = {}) {
  const { body, params = [], status = 200, publicRoute, cache, failures = [] } = options
  const parameters = path.includes('{id}')
    ? [{ name: 'id', in: 'path', required: true, schema: id }, ...params] : params
  const responses = { [status]: { description: summary } }
  if (data) responses[status].content = content(obj({ success: bool, ...data }))
  if (cache) responses[status].headers = { 'X-Cache': { schema: str, description: cache } }
  for (const code of [500, ...failures, ...(body ? [413] : []), ...(publicRoute ? [] : [401])]) {
    responses[code] = { description: errors[code], content: content(ref('Error')) }
  }
  paths[path] ??= {}
  paths[path][method] = {
    tags: [tag], summary, parameters, responses,
    ...(publicRoute && { security: [] }),
    ...(body && { requestBody: { required: true, content: content(ref(body)) } })
  }
}
const health = content(obj({ ok: bool, postgres: str, redis: str }))
paths['/health'] = { get: { tags: ['Health'], security: [], summary: 'Check PostgreSQL and Redis',
  responses: { 200: { description: 'Ready', content: health },
    503: { description: 'Dependency unavailable', content: health } } } }
route('post','/auth/login','Authentication','Sign in and copy the token',
  { token: str, ...user }, { publicRoute: true, body: 'Login', failures: [400,401,429] })
route('post','/auth/register','Authentication','Register a regular user', user,
  { publicRoute: true, body: 'Register', status: 201, failures: [400,409,429] })
route('get','/me','Authentication','View your profile', user)
route('get','/categories','Categories','List categories', { categories: arr(obj({ id, name: str })) },
  { cache: 'Category cache, 1 hour' })
const tx = { params: [owner], failures: [400,403,404,429] }
route('get','/transactions','Transactions','Search your transactions',
  { transactions: arr(ref('Transaction')), pagination }, { ...tx,
    params: [...paging, owner, query('kind',kind), query('categoryId',id), query('from',date), query('to',date)] })
route('get','/transactions/{id}','Transactions','View a transaction', transaction, tx)
route('post','/transactions','Transactions','Add a transaction', transaction,
  { ...tx, body: 'TransactionInput', status: 201 })
route('put','/transactions/{id}','Transactions','Replace a transaction', transaction,
  { ...tx, body: 'TransactionInput' })
route('delete','/transactions/{id}','Transactions','Delete a transaction', null, { ...tx, status: 204 })
route('get','/analytics','Analytics','View totals, trends and unusual expenses',
  { analytics: ref('Analytics') }, { ...tx, cache: 'Analytics cache, 15 minutes',
    params: [query('period', { ...choice('month','year'), default: 'month' }),
      query('year',{ ...int, minimum: 1900, maximum: 9998, example: 2026 }),
      query('month',{ ...int, minimum: 1, maximum: 12, example: 9 }), owner] })
const admin = { failures: [400,403,404] }
route('get','/admin/statistics','Administration','View platform statistics',
  { statistics: obj({ totalUsers: int, activeUsers: int, inactiveUsers: int, administrators: int,
    regularUsers: int, readOnlyUsers: int, totalTransactions: int, incomeTransactions: int,
    expenseTransactions: int }) }, { failures: [403] })
route('get','/users','Administration','Search accounts', { users: arr(ref('User')), pagination },
  { ...admin, params: [query('page',{ ...id, maximum: 1000000 }), ...paging.slice(1),
    query('role',role), query('status',choice('active','inactive'))] })
route('get','/users/{id}','Administration','View one account', user, admin)
route('post','/users','Administration','Create an account', user,
  { body: 'CreateUser', status: 201, failures: [400,403,409] })
route('patch','/users/{id}','Administration','Change another account’s role or active status',
  user, { body: 'EditUser', failures: [...admin.failures,409] })

export const spec = {
  openapi: '3.0.3',
  info: { title: 'FinSight API', version: '1.0.0',
    description: 'Sign in with POST /auth/login, then paste the token alone into Authorize. Tokens expire after one hour. Try it out sends real requests. Use demo accounts. Amounts are INR paise (35000 = ₹350).' },
  servers: [{ url: '/api' }],
  tags: [
    { name: 'Authentication', description: 'Five login or registration attempts per IP every 15 minutes.' },
    { name: 'Transactions', description: '100 requests per hour per account. Read-only accounts can only view transactions. Search by note and use inclusive ISO dates.' },
    { name: 'Analytics', description: '50 requests per hour per account. Each month compares expenses with the preceding six full months.' },
    { name: 'Administration', description: 'Admin only.' }
  ],
  security: [{ bearerAuth: [] }],
  components: { securitySchemes: { bearerAuth: { type: 'http', scheme: 'bearer', bearerFormat: 'JWT' } }, schemas },
  paths
}
