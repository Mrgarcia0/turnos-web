import { http, HttpResponse } from 'msw'

const API_URL = import.meta.env.VITE_API_URL

export const TEST_PASSWORD = 'correct-horse-battery'

export const testBusiness = {
  id: '018f1f2e-1c3f-7c1a-9f2b-6b1d0a5c9e10',
  name: 'Peluquería Ana',
  email: 'ana@ejemplo.com',
  createdAt: '2026-01-31T09:00:00.000Z',
}

function encodeSegment(value: unknown): string {
  return btoa(JSON.stringify(value)).replace(/=+$/, '')
}

/** Unsigned JWT shaped like the ones the API issues, valid for one hour. */
function createToken(expiresInSeconds = 3600): string {
  const header = encodeSegment({ alg: 'HS256', typ: 'JWT' })
  const payload = encodeSegment({
    sub: testBusiness.id,
    exp: Math.floor(Date.now() / 1000) + expiresInSeconds,
  })

  return `${header}.${payload}.signature`
}

export { createToken }

export const handlers = [
  http.post(`${API_URL}/auth/register`, async ({ request }) => {
    const { email } = (await request.json()) as { email: string }

    if (email === testBusiness.email) {
      return HttpResponse.json(
        { error: { code: 'EMAIL_ALREADY_IN_USE', message: 'Email is already registered' } },
        { status: 409 },
      )
    }

    return HttpResponse.json(testBusiness, { status: 201 })
  }),

  http.post(`${API_URL}/auth/login`, async ({ request }) => {
    const { email, password } = (await request.json()) as {
      email: string
      password: string
    }

    if (email === testBusiness.email && password === TEST_PASSWORD) {
      return HttpResponse.json({ token: createToken(), business: testBusiness })
    }

    return HttpResponse.json(
      { error: { code: 'UNAUTHORIZED', message: 'Invalid email or password' } },
      { status: 401 },
    )
  }),
]
