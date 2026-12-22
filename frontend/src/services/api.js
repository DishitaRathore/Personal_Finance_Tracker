const API_BASE_URL = '/api'

export async function apiRequest(
  endpoint,
  { method = 'GET', body, token } = {}
) {
  const headers = {}

  if (body !== undefined) {
    headers['Content-Type'] = 'application/json'
  }

  if (token) {
    headers.Authorization = `Bearer ${token}`
  }

  const response = await fetch(
    `${API_BASE_URL}${endpoint}`,
    {
      method,
      headers,
      body: body !== undefined
        ? JSON.stringify(body)
        : undefined
    }
  )

  if (response.status === 204) {
    return null
  }

  const data = await response.json().catch(() => ({}))

  if (!response.ok) {
    const error = new Error(
      data.message || 'Something went wrong'
    )

    error.status = response.status
    error.errors = data.errors

    throw error
  }

  return data
}