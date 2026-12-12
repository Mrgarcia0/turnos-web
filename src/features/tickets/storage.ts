const TICKETS_KEY = 'turnos.tickets'

export interface StoredTicket {
  ticketId: string
  number: number
}

/** Map of queue id to the ticket the customer is holding in that queue. */
type StoredTickets = Record<string, StoredTicket>

function readAll(): StoredTickets {
  const raw = localStorage.getItem(TICKETS_KEY)

  if (!raw) {
    return {}
  }

  try {
    return JSON.parse(raw) as StoredTickets
  } catch {
    return {}
  }
}

/** The ticket already taken in a queue, or null when there is none. */
export function getStoredTicket(queueId: string): StoredTicket | null {
  return readAll()[queueId] ?? null
}

/** Remembers the ticket taken in a queue, keyed by that queue's id. */
export function setStoredTicket(queueId: string, ticket: StoredTicket): void {
  const next = { ...readAll(), [queueId]: ticket }
  localStorage.setItem(TICKETS_KEY, JSON.stringify(next))
}
