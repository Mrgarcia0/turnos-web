import { http, HttpResponse } from 'msw'
import type { PublicQueue, Queue, QueueRecord, QueueTicket, Ticket } from '../../lib/api/types'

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

// The public customer pages read a queue's public view and the tickets taken
// from it. They live in mutable stores so taking a ticket and checking it back
// behave like the real API within a single test.
interface StoredPublicTicket extends Ticket {
  queueId: string
}

let publicQueues = new Map<string, PublicQueue>()
let publicTickets = new Map<string, StoredPublicTicket>()
let nextTicketNumber = new Map<string, number>()

export function resetPublicQueues(): void {
  publicQueues = new Map()
  publicTickets = new Map()
  nextTicketNumber = new Map()
}

export function setPublicQueue(queueId: string, queue: PublicQueue): void {
  publicQueues.set(queueId, queue)
}

export function addPublicTicket(ticketId: string, ticket: StoredPublicTicket): void {
  publicTickets.set(ticketId, ticket)
}

export function makePublicQueue(overrides: Partial<PublicQueue> = {}): PublicQueue {
  return {
    name: 'Corte de pelo',
    businessName: 'Peluquería Ana',
    isPaused: false,
    waitingCount: 3,
    ...overrides,
  }
}

export function makePublicTicket(overrides: Partial<StoredPublicTicket> = {}): StoredPublicTicket {
  return {
    queueId: '018f1f2e-1c3f-7c1a-9f2b-6b1d0a5c9e11',
    number: 5,
    status: 'WAITING',
    queueName: 'Corte de pelo',
    position: 2,
    ...overrides,
  }
}

// The business panel reads a queue's tickets by status and moves them along
// (call, serve, absent). It keeps its own store so it stays independent from
// the public customer pages within a single test.
let panelTickets = new Map<string, QueueTicket[]>()

export function resetPanelTickets(): void {
  panelTickets = new Map()
}

/** Seeds the tickets of a queue the way the panel would list them. */
export function setPanelQueue(queueId: string, tickets: QueueTicket[]): void {
  panelTickets.set(
    queueId,
    tickets.map((ticket) => ({ ...ticket })),
  )
}

export function makePanelTicket(overrides: Partial<QueueTicket> = {}): QueueTicket {
  return {
    id: '018f1f2e-1c3f-7c1a-9f2b-6b1d0a5c9a01',
    number: 1,
    customerName: 'Ana',
    status: 'WAITING',
    takenAt: '2026-02-01T10:00:00.000Z',
    calledAt: null,
    finishedAt: null,
    ...overrides,
  }
}

/** Completes a called ticket, the way serve and absent do. */
function completePanelTicket(ticketId: string, outcome: 'SERVED' | 'ABSENT') {
  const ticket = [...panelTickets.values()].flat().find((candidate) => candidate.id === ticketId)

  if (!ticket) {
    return HttpResponse.json(
      { error: { code: 'TICKET_NOT_FOUND', message: 'Ticket not found' } },
      { status: 404 },
    )
  }

  if (ticket.status !== 'CALLED') {
    return HttpResponse.json(
      { error: { code: 'INVALID_TICKET_STATE', message: 'Only a called ticket can be completed' } },
      { status: 409 },
    )
  }

  ticket.status = outcome
  ticket.finishedAt = '2026-02-01T10:10:00.000Z'

  return HttpResponse.json(ticket)
}

export const handlers = [
  http.post(`${API_URL}/auth/register`, async ({ request }) => {
    const { email } = (await request.json()) as { email: string }

    if (email === testBusiness.email) {
      return HttpResponse.json(
        {
          error: {
            code: 'EMAIL_ALREADY_IN_USE',
            message: 'Email is already registered',
          },
        },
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

  http.get(`${API_URL}/queues/:queueId/public`, ({ params }) => {
    const queue = publicQueues.get(String(params.queueId))

    if (!queue) {
      return HttpResponse.json(
        { error: { code: 'QUEUE_NOT_FOUND', message: 'Queue not found' } },
        { status: 404 },
      )
    }

    return HttpResponse.json(queue)
  }),

  http.post(`${API_URL}/queues/:queueId/tickets`, ({ params }) => {
    const queueId = String(params.queueId)
    const queue = publicQueues.get(queueId)

    if (!queue) {
      return HttpResponse.json(
        { error: { code: 'QUEUE_NOT_FOUND', message: 'Queue not found' } },
        { status: 404 },
      )
    }

    if (queue.isPaused) {
      return HttpResponse.json(
        { error: { code: 'QUEUE_PAUSED', message: 'Queue is paused' } },
        { status: 409 },
      )
    }

    const number = (nextTicketNumber.get(queueId) ?? 0) + 1
    nextTicketNumber.set(queueId, number)

    const id = `018f1f2e-1c3f-7c1a-9f2b-6b1d0a5c9${String(number).padStart(2, '0')}`

    publicTickets.set(id, {
      queueId,
      number,
      status: 'WAITING',
      queueName: queue.name,
      position: 0,
    })

    return HttpResponse.json({ id, number, status: 'WAITING', position: 0 }, { status: 201 })
  }),

  http.get(`${API_URL}/tickets/:id`, ({ params }) => {
    const ticket = publicTickets.get(String(params.id))

    if (!ticket) {
      return HttpResponse.json(
        { error: { code: 'TICKET_NOT_FOUND', message: 'Ticket not found' } },
        { status: 404 },
      )
    }

    return HttpResponse.json({
      number: ticket.number,
      status: ticket.status,
      queueName: ticket.queueName,
      position: ticket.position,
    })
  }),

  http.get(`${API_URL}/queues/:queueId/tickets`, ({ params, request }) => {
    const tickets = panelTickets.get(String(params.queueId))

    if (!tickets) {
      return HttpResponse.json(
        { error: { code: 'QUEUE_NOT_FOUND', message: 'Queue not found' } },
        { status: 404 },
      )
    }

    const status = new URL(request.url).searchParams.get('status')

    return HttpResponse.json(
      status ? tickets.filter((ticket) => ticket.status === status) : tickets,
    )
  }),

  http.post(`${API_URL}/queues/:queueId/call-next`, ({ params }) => {
    const tickets = panelTickets.get(String(params.queueId))

    if (!tickets) {
      return HttpResponse.json(
        { error: { code: 'QUEUE_NOT_FOUND', message: 'Queue not found' } },
        { status: 404 },
      )
    }

    const next = tickets.find((ticket) => ticket.status === 'WAITING')

    if (!next) {
      return new HttpResponse(null, { status: 204 })
    }

    next.status = 'CALLED'
    next.calledAt = '2026-02-01T10:05:00.000Z'

    return HttpResponse.json(next)
  }),

  http.patch(`${API_URL}/tickets/:id/serve`, ({ params }) =>
    completePanelTicket(String(params.id), 'SERVED'),
  ),

  http.patch(`${API_URL}/tickets/:id/absent`, ({ params }) =>
    completePanelTicket(String(params.id), 'ABSENT'),
  ),
]
