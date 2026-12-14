import { messageForError } from '../../lib/api/errors'
import { useDocumentTitle } from '../../lib/useDocumentTitle'
import { useAuth } from '../auth/useAuth'
import { CreateQueueForm } from './CreateQueueForm'
import { QueueCard } from './QueueCard'
import { useQueues } from './queries'

export function QueuesListPage() {
  const { business } = useAuth()
  const { data: queues, isPending, isError, error, refetch } = useQueues()

  useDocumentTitle('Mis colas')

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-semibold text-slate-900">Mis colas</h1>
        <p className="mt-1 text-sm text-slate-600">Crea, pausa y comparte el QR de tus colas.</p>
      </div>

      <CreateQueueForm />

      {isPending && (
        <p role="status" className="text-sm text-slate-500">
          Cargando colas…
        </p>
      )}

      {isError && (
        <div
          role="alert"
          className="flex flex-col items-start gap-3 rounded-2xl bg-red-50 px-4 py-3 text-sm text-red-700"
        >
          <p>{messageForError(error)}</p>
          <button
            type="button"
            onClick={() => refetch()}
            className="rounded-lg border border-red-300 px-3 py-1.5 font-medium transition hover:bg-red-100 focus:ring-2 focus:ring-red-400/40 focus:outline-none"
          >
            Reintentar
          </button>
        </div>
      )}

      {queues && queues.length === 0 && (
        <p className="rounded-2xl border border-dashed border-slate-300 bg-white px-4 py-10 text-center text-sm text-slate-600">
          Todavía no tienes colas. Crea la primera para empezar a recibir turnos
        </p>
      )}

      {queues && queues.length > 0 && (
        <ul className="flex flex-col gap-3">
          {queues.map((queue) => (
            <QueueCard key={queue.id} queue={queue} businessName={business?.name ?? ''} />
          ))}
        </ul>
      )}
    </div>
  )
}
