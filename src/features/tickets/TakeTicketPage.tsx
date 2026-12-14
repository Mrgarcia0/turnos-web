import { useMemo, useState, type FormEvent } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { messageForError, toApiRequestError } from '../../lib/api/errors'
import { useDocumentTitle } from '../../lib/useDocumentTitle'
import { TextField } from '../auth/TextField'
import { CustomerShell } from './CustomerShell'
import { usePublicQueue, useTakeTicket, useTicket } from './queries'
import { getStoredTicket, setStoredTicket } from './storage'
import { MAX_CUSTOMER_NAME_LENGTH, validateCustomerName } from './validation'

const QUEUE_NOT_FOUND_MESSAGE = 'Esta cola no existe o el enlace es incorrecto'
const QUEUE_PAUSED_NOTICE = 'Esta cola está pausada por ahora. Vuelve en un rato.'

function waitingLabel(count: number): string {
  if (count === 0) {
    return 'Nadie espera todavía'
  }

  return `${count} ${count === 1 ? 'persona esperando' : 'personas esperando'}`
}

export function TakeTicketPage() {
  const { queueId = '' } = useParams()
  const navigate = useNavigate()

  const publicQueue = usePublicQueue(queueId)
  const storedTicket = useMemo(() => getStoredTicket(queueId), [queueId])
  const storedTicketQuery = useTicket(storedTicket?.ticketId ?? null)

  const [customerName, setCustomerName] = useState('')
  const [nameError, setNameError] = useState<string | null>(null)
  const [formError, setFormError] = useState<string | null>(null)
  const takeTicket = useTakeTicket(queueId)

  useDocumentTitle(publicQueue.data?.name)

  const handleNameChange = (value: string) => {
    setCustomerName(value)

    if (nameError) {
      setNameError(null)
    }
  }

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setFormError(null)

    const validationError = validateCustomerName(customerName)
    setNameError(validationError)

    if (validationError) {
      return
    }

    try {
      const ticket = await takeTicket.mutateAsync(customerName.trim())
      setStoredTicket(queueId, { ticketId: ticket.id, number: ticket.number })
      navigate(`/t/${ticket.id}`)
    } catch (error) {
      setFormError(messageForError(error))
    }
  }

  if (publicQueue.isPending) {
    return (
      <CustomerShell>
        <p role="status" className="text-center text-lg text-slate-500">
          Cargando…
        </p>
      </CustomerShell>
    )
  }

  if (publicQueue.isError) {
    const error = toApiRequestError(publicQueue.error)
    const message =
      error.code === 'QUEUE_NOT_FOUND' ? QUEUE_NOT_FOUND_MESSAGE : messageForError(error)

    return (
      <CustomerShell>
        <p role="alert" className="text-center text-lg text-red-600">
          {message}
        </p>
      </CustomerShell>
    )
  }

  const queue = publicQueue.data
  const activeTicket = storedTicketQuery.data
  const hasActiveTicket = activeTicket?.status === 'WAITING' || activeTicket?.status === 'CALLED'
  const isCheckingTicket = storedTicket !== null && storedTicketQuery.isPending
  const isFormDisabled = queue.isPaused || takeTicket.isPending

  return (
    <CustomerShell>
      <header className="text-center">
        <p className="text-base font-medium text-slate-500">{queue.businessName}</p>
        <h1 className="mt-1 text-3xl font-bold text-slate-900">{queue.name}</h1>
        <p className="mt-2 text-lg text-slate-600">{waitingLabel(queue.waitingCount)}</p>
      </header>

      {isCheckingTicket && (
        <p role="status" className="text-center text-lg text-slate-500">
          Cargando…
        </p>
      )}

      {!isCheckingTicket && hasActiveTicket && storedTicket && activeTicket && (
        <div className="flex flex-col items-center gap-4 rounded-3xl border border-slate-200 bg-white p-6 text-center shadow-sm">
          <p className="text-2xl font-bold text-slate-900">
            Ya tienes el turno {activeTicket.number}
          </p>
          <Link
            to={`/t/${storedTicket.ticketId}`}
            className="w-full rounded-xl bg-slate-900 px-4 py-3 text-base font-medium text-white transition hover:bg-slate-800 focus:ring-2 focus:ring-slate-900/40 focus:ring-offset-2 focus:outline-none"
          >
            Ver mi turno
          </Link>
        </div>
      )}

      {!isCheckingTicket && !hasActiveTicket && (
        <>
          {queue.isPaused && (
            <p
              role="alert"
              className="rounded-2xl bg-amber-100 px-4 py-3 text-center text-base font-medium text-amber-800"
            >
              {QUEUE_PAUSED_NOTICE}
            </p>
          )}

          <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
            <TextField
              id="customer-name"
              label="Tu nombre"
              autoComplete="name"
              maxLength={MAX_CUSTOMER_NAME_LENGTH}
              disabled={isFormDisabled}
              value={customerName}
              error={nameError ?? undefined}
              onChange={handleNameChange}
            />

            <button
              type="submit"
              disabled={isFormDisabled}
              className="rounded-xl bg-slate-900 px-4 py-4 text-lg font-medium text-white transition hover:bg-slate-800 focus:ring-2 focus:ring-slate-900/40 focus:ring-offset-2 focus:outline-none disabled:cursor-not-allowed disabled:opacity-60"
            >
              Tomar turno
            </button>

            {formError && (
              <p role="alert" className="text-center text-base text-red-600">
                {formError}
              </p>
            )}
          </form>
        </>
      )}
    </CustomerShell>
  )
}
