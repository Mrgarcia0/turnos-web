import { useEffect } from 'react'
import { useParams } from 'react-router'
import { messageForError, toApiRequestError } from '../../lib/api/errors'
import type { Ticket, TicketStatus } from '../../lib/api/types'
import { useDocumentTitle } from '../../lib/useDocumentTitle'
import { CustomerShell } from './CustomerShell'
import { useTicket } from './queries'

const TICKET_NOT_FOUND_MESSAGE = 'No encontramos este turno'
const CALLED_VIBRATION_PATTERN = [200, 100, 200]

/** The tab title: the turn number while waiting, a shout once it is called. */
function tabTitle(
  status: TicketStatus | undefined,
  number: number | undefined,
): string | undefined {
  if (status === 'CALLED') {
    return '¡Es tu turno!'
  }

  return number === undefined ? undefined : `Turno ${number}`
}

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

  // Name the tab after the turn, and shout in it once the turn is called.
  useDocumentTitle(tabTitle(status, ticketQuery.data?.number))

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

      <p className="text-center text-8xl font-bold tabular-nums text-slate-900">{ticket.number}</p>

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
