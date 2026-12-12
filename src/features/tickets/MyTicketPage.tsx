import { useEffect } from 'react'
import { useParams } from 'react-router'
import { messageForError, toApiRequestError } from '../../lib/api/errors'
import type { Ticket } from '../../lib/api/types'
import { CustomerShell } from './CustomerShell'
import { useTicket } from './queries'

const BASE_TITLE = 'Tu turno'
const CALLED_TITLE = '¡Es tu turno! · Tu turno'
const TICKET_NOT_FOUND_MESSAGE = 'No encontramos este turno'
const CALLED_VIBRATION_PATTERN = [200, 100, 200]

/** The line the customer reads, driven by the ticket status. */
function statusMessage(ticket: Ticket): string {
  switch (ticket.status) {
    case 'WAITING': {
      const ahead = ticket.position ?? 0

      return ahead === 0
        ? '¡Eres el siguiente!'
        : `Te faltan ${ahead} ${ahead === 1 ? 'persona' : 'personas'}`
    }
    case 'CALLED':
      return '¡Es tu turno! Acércate al local'
    case 'SERVED':
      return 'Gracias por tu visita'
    case 'ABSENT':
      return 'Tu turno fue marcado como ausente'
  }
}

export function MyTicketPage() {
  const { ticketId } = useParams()
  const ticketQuery = useTicket(ticketId ?? null)
  const status = ticketQuery.data?.status

  // Announce the turn in the tab title, and reset it when leaving the page.
  useEffect(() => {
    document.title = status === 'CALLED' ? CALLED_TITLE : BASE_TITLE

    return () => {
      document.title = BASE_TITLE
    }
  }, [status])

  useEffect(() => {
    if (status === 'CALLED' && typeof navigator.vibrate === 'function') {
      navigator.vibrate(CALLED_VIBRATION_PATTERN)
    }
  }, [status])

  if (ticketQuery.isPending) {
    return (
      <CustomerShell>
        <p role="status" className="text-center text-lg text-slate-500">
          Cargando…
        </p>
      </CustomerShell>
    )
  }

  if (ticketQuery.isError) {
    const error = toApiRequestError(ticketQuery.error)
    const message =
      error.code === 'TICKET_NOT_FOUND' ? TICKET_NOT_FOUND_MESSAGE : messageForError(error)

    return (
      <CustomerShell>
        <p role="alert" className="text-center text-lg text-red-600">
          {message}
        </p>
      </CustomerShell>
    )
  }

  const ticket = ticketQuery.data

  return (
    <CustomerShell>
      <p className="text-center text-base font-medium text-slate-500">{ticket.queueName}</p>

      <p className="text-center text-8xl font-bold tabular-nums text-slate-900">
        {ticket.number}
      </p>

      <p
        className={`rounded-3xl px-4 py-6 text-center text-2xl font-semibold ${
          ticket.status === 'CALLED'
            ? 'bg-emerald-500 text-white'
            : 'bg-white text-slate-800 shadow-sm'
        }`}
      >
        {statusMessage(ticket)}
      </p>
    </CustomerShell>
  )
}
