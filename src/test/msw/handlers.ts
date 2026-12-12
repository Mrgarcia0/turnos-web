import { http, HttpResponse } from 'msw'
import type { Queue, QueueRecord } from '../../lib/api/types'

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

// Queues live in a mutable store so create and update handlers behave like the
// real API within a single test. Tests reset it through resetQueues().
let queues: Queue[] = []
let nextQueueId = 1

export function resetQueues(initial: Queue[] = []): void {
  queues = initial.map((queue) => ({ ...queue }))
  nextQueueId = initial.length + 1
}

export function makeQueue(overrides: Partial<Queue> = {}): Queue {
  return {
    id: '018f1f2e-1c3f-7c1a-9f2b-6b1d0a5c9e11',
    name: 'Corte de pelo',
    isPaused: false,
    createdAt: '2026-01-31T09:00:00.000Z',
    waitingCount: 3,
    ...overrides,
  }
}

/** Strips the list-only fields, mirroring what create and update return. */
function toQueueRecord(queue: Queue): QueueRecord {
  return {
    id: queue.id,
    name: queue.name,
    isPaused: queue.isPaused,
    createdAt: queue.createdAt,
  }
}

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

  http.get(`${API_URL}/queues`, () => HttpResponse.json(queues)),

  http.post(`${API_URL}/queues`, async ({ request }) => {
    const { name } = (await request.json()) as { name: string }

    const queue: Queue = {
      id: `018f1f2e-1c3f-7c1a-9f2b-6b1d0a5c9${String(nextQueueId).padStart(2, '0')}`,
      name,
      isPaused: false,
      createdAt: '2026-02-01T10:00:00.000Z',
      waitingCount: 0,
    }

    nextQueueId += 1
    queues.push(queue)

    return HttpResponse.json(toQueueRecord(queue), { status: 201 })
  }),

  http.patch(`${API_URL}/queues/:id`, async ({ request, params }) => {
    const queue = queues.find((candidate) => candidate.id === String(params.id))

    if (!queue) {
      return HttpResponse.json(
        { error: { code: 'QUEUE_NOT_FOUND', message: 'Queue not found' } },
        { status: 404 },
      )
    }

    const body = (await request.json()) as { name?: string; isPaused?: boolean }

    if (typeof body.name === 'string') {
      queue.name = body.name
    }

    if (typeof body.isPaused === 'boolean') {
      queue.isPaused = body.isPaused
    }

    return HttpResponse.json(toQueueRecord(queue))
  }),
]
