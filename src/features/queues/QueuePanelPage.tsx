import { useEffect, useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { Link, useParams } from 'react-router'
import { messageForError, toApiRequestError } from '../../lib/api/errors'
import type { QueueTicket } from '../../lib/api/types'
import { useDocumentTitle } from '../../lib/useDocumentTitle'
import { useAuth } from '../auth/useAuth'
import { publicQueueUrl } from './publicQueueUrl'
import { QueueQrDialog } from './QueueQrDialog'
import {
  invalidateQueueTickets,
  useCallNextTicket,
  useCompleteTicket,
  useQueues,
  useQueueTickets,
  useUpdateQueue,
} from './queries'

const QUEUE_NOT_FOUND_MESSAGE = 'Cola no encontrada'
const NOBODY_WAITING_MESSAGE = 'No hay nadie esperando'
const EMPTY_WAITING_MESSAGE = 'Nadie en espera por ahora'
const TICKET_UPDATED_MESSAGE = 'Este turno ya fue actualizado'

/** How often the relative "hace N min" labels recompute. */
const CLOCK_INTERVAL_MS = 30000

/** Ticks on a slow cadence so the relative times stay current between polls. */
function useNow(): number {
  const [now, setNow] = useState(() => Date.now())

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), CLOCK_INTERVAL_MS)

    return () => clearInterval(timer)
  }, [])

  return now
}

/** Whole minutes between an ISO instant and a reference time, never negative. */
function minutesBetween(fromIso: string, toMs: number): number {
  return Math.max(0, Math.floor((toMs - new Date(fromIso).getTime()) / 60000))
}

/** How long a waiting ticket has been waiting, e.g. "hace 3 min". */
function waitingForLabel(takenAt: string, nowMs: number): string {
  return `hace ${minutesBetween(takenAt, nowMs)} min`
}

/** How long a called ticket waited before being called, e.g. "Esperó 3 min". */
function waitedLabel(ticket: QueueTicket): string {
  if (!ticket.calledAt) {
    return ''
  }

  return `Esperó ${minutesBetween(ticket.takenAt, new Date(ticket.calledAt).getTime())} min`
}

export function QueuePanelPage() {
  const { queueId = '' } = useParams()
  const queryClient = useQueryClient()
  const { business } = useAuth()

  const queuesQuery = useQueues()
  const calledQuery = useQueueTickets(queueId, 'CALLED')
  const waitingQuery = useQueueTickets(queueId, 'WAITING')

  const updateQueue = useUpdateQueue()
  const callNext = useCallNextTicket(queueId)
  const completeTicket = useCompleteTicket(queueId)

  const [isQrOpen, setIsQrOpen] = useState(false)
  const [notice, setNotice] = useState<string | null>(null)
  const [actionError, setActionError] = useState<string | null>(null)

  const now = useNow()

  const queue = queuesQuery.data?.find((candidate) => candidate.id === queueId)
  const ticketsError = calledQuery.error ?? waitingQuery.error
  const isQueueMissing =
    ticketsError !== undefined && toApiRequestError(ticketsError).code === 'QUEUE_NOT_FOUND'

  useDocumentTitle(queue?.name)

  const handleActionError = async (error: unknown) => {
    if (toApiRequestError(error).code === 'INVALID_TICKET_STATE') {
      setActionError(TICKET_UPDATED_MESSAGE)
      await invalidateQueueTickets(queryClient, queueId)
      return
    }

    setActionError(messageForError(error))
  }

  const handleCallNext = async () => {
    setNotice(null)
    setActionError(null)

    try {
      const ticket = await callNext.mutateAsync()

      if (ticket === null) {
        setNotice(NOBODY_WAITING_MESSAGE)
      }
    } catch (error) {
      await handleActionError(error)
    }
  }

  const handleComplete = async (ticketId: string, outcome: 'SERVED' | 'ABSENT') => {
    setNotice(null)
    setActionError(null)

    try {
      await completeTicket.mutateAsync({ ticketId, outcome })
    } catch (error) {
      await handleActionError(error)
    }
  }

  const handleTogglePause = async () => {
    if (!queue) {
      return
    }

    setActionError(null)

    try {
      await updateQueue.mutateAsync({ id: queue.id, isPaused: !queue.isPaused })
    } catch (error) {
      setActionError(messageForError(error))
    }
  }

  if (isQueueMissing) {
    return (
      <div
        role="alert"
        className="flex flex-col items-start gap-3 rounded-2xl bg-red-50 px-4 py-3 text-sm text-red-700"
      >
        <p className="text-base font-medium">{QUEUE_NOT_FOUND_MESSAGE}</p>
        <Link
          to="/dashboard"
          className="rounded-lg border border-red-300 px-3 py-1.5 font-medium transition hover:bg-red-100 focus:ring-2 focus:ring-red-400/40 focus:outline-none"
        >
          Mis colas
        </Link>
      </div>
    )
  }

  const isPending = calledQuery.isPending || waitingQuery.isPending
  const isActionPending = callNext.isPending || completeTicket.isPending
  const called = calledQuery.data ?? []
  const waiting = waitingQuery.data ?? []

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-col gap-3">
        <Link
          to="/dashboard"
          className="self-start text-sm font-medium text-slate-600 transition hover:text-slate-900 focus:ring-2 focus:ring-slate-900/20 focus:outline-none"
        >
          ← Mis colas
        </Link>

        <div className="flex items-start justify-between gap-3">
          <h1 className="min-w-0 truncate text-2xl font-semibold text-slate-900">
            {queue ? queue.name : 'Cargando…'}
          </h1>

          {queue && (
            <span
              className={`shrink-0 rounded-full px-3 py-1 text-xs font-medium ${
                queue.isPaused ? 'bg-amber-100 text-amber-800' : 'bg-emerald-100 text-emerald-800'
              }`}
            >
              {queue.isPaused ? 'Pausada' : 'Activa'}
            </span>
          )}
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={handleTogglePause}
            disabled={!queue || updateQueue.isPending}
            className="rounded-xl border border-slate-300 px-4 py-3 text-sm font-medium text-slate-700 transition hover:bg-slate-100 focus:ring-2 focus:ring-slate-900/20 focus:outline-none disabled:cursor-not-allowed disabled:opacity-60"
          >
            {queue?.isPaused ? 'Reanudar' : 'Pausar'}
          </button>
          <button
            type="button"
            onClick={() => setIsQrOpen(true)}
            disabled={!queue}
            className="rounded-xl border border-slate-300 px-4 py-3 text-sm font-medium text-slate-700 transition hover:bg-slate-100 focus:ring-2 focus:ring-slate-900/20 focus:outline-none disabled:cursor-not-allowed disabled:opacity-60"
          >
            Ver QR
          </button>
        </div>
      </header>

      {isPending && (
        <p role="status" className="text-sm text-slate-500">
          Cargando turnos…
        </p>
      )}

      <section className="flex flex-col gap-3">
        <h2 className="text-sm font-semibold tracking-wide text-slate-500 uppercase">
          En atención
        </h2>

        {called.length === 0 ? (
          <p className="rounded-2xl border border-dashed border-slate-300 bg-white px-4 py-6 text-center text-sm text-slate-500">
            No hay turnos en atención
          </p>
        ) : (
          called.map((ticket) => (
            <article
              key={ticket.id}
              className="flex flex-col gap-4 rounded-2xl border border-emerald-200 bg-white p-5 shadow-sm"
            >
              <div className="flex items-center gap-4">
                <p className="text-6xl font-bold tabular-nums text-slate-900">{ticket.number}</p>
                <div className="min-w-0">
                  <p className="truncate text-lg font-semibold text-slate-900">
                    {ticket.customerName}
                  </p>
                  <p className="text-sm text-slate-600">{waitedLabel(ticket)}</p>
                </div>
              </div>

              <div className="flex flex-col gap-2 sm:flex-row">
                <button
                  type="button"
                  onClick={() => handleComplete(ticket.id, 'SERVED')}
                  disabled={isActionPending}
                  className="flex-1 rounded-xl bg-emerald-600 px-4 py-4 text-lg font-semibold text-white transition hover:bg-emerald-700 focus:ring-2 focus:ring-emerald-500/40 focus:ring-offset-2 focus:outline-none disabled:cursor-not-allowed disabled:opacity-60"
                >
                  Atendido
                </button>
                <button
                  type="button"
                  onClick={() => handleComplete(ticket.id, 'ABSENT')}
                  disabled={isActionPending}
                  className="flex-1 rounded-xl border border-slate-300 px-4 py-4 text-lg font-semibold text-slate-700 transition hover:bg-slate-100 focus:ring-2 focus:ring-slate-900/20 focus:outline-none disabled:cursor-not-allowed disabled:opacity-60"
                >
                  No llegó
                </button>
              </div>
            </article>
          ))
        )}
      </section>

      <div className="flex flex-col gap-2">
        <button
          type="button"
          onClick={handleCallNext}
          disabled={callNext.isPending}
          className="w-full rounded-2xl bg-slate-900 px-4 py-5 text-xl font-semibold text-white transition hover:bg-slate-800 focus:ring-2 focus:ring-slate-900/40 focus:ring-offset-2 focus:outline-none disabled:cursor-not-allowed disabled:opacity-60"
        >
          Llamar siguiente
        </button>

        {notice && (
          <p
            role="status"
            className="rounded-2xl bg-amber-100 px-4 py-3 text-center text-base font-medium text-amber-800"
          >
            {notice}
          </p>
        )}

        {actionError && (
          <p role="alert" className="text-center text-sm text-red-600">
            {actionError}
          </p>
        )}
      </div>

      <section className="flex flex-col gap-3">
        <h2 className="text-sm font-semibold tracking-wide text-slate-500 uppercase">
          En espera {waiting.length > 0 && `(${waiting.length})`}
        </h2>

        {waiting.length === 0 ? (
          <p className="rounded-2xl border border-dashed border-slate-300 bg-white px-4 py-6 text-center text-sm text-slate-500">
            {EMPTY_WAITING_MESSAGE}
          </p>
        ) : (
          <ul className="flex flex-col gap-2">
            {waiting.map((ticket) => (
              <li
                key={ticket.id}
                className="flex items-center gap-4 rounded-2xl border border-slate-200 bg-white px-4 py-3 shadow-sm"
              >
                <span className="text-2xl font-bold tabular-nums text-slate-900">
                  {ticket.number}
                </span>
                <span className="min-w-0 flex-1 truncate text-base text-slate-700">
                  {ticket.customerName}
                </span>
                <span className="shrink-0 text-sm text-slate-500">
                  {waitingForLabel(ticket.takenAt, now)}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>

      {isQrOpen && queue && (
        <QueueQrDialog
          businessName={business?.name ?? ''}
          queueName={queue.name}
          url={publicQueueUrl(queue.id)}
          onClose={() => setIsQrOpen(false)}
        />
      )}
    </div>
  )
}
