import { useState } from 'react'
import { Link } from 'react-router'
import { messageForError } from '../../lib/api/errors'
import type { Queue } from '../../lib/api/types'
import { publicQueueUrl } from './publicQueueUrl'
import { QueueQrDialog } from './QueueQrDialog'
import { useUpdateQueue } from './queries'

interface QueueCardProps {
  queue: Queue
  businessName: string
}

function waitingLabel(count: number): string {
  return `${count} ${count === 1 ? 'persona esperando' : 'personas esperando'}`
}

export function QueueCard({ queue, businessName }: QueueCardProps) {
  const [isQrOpen, setIsQrOpen] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const updateQueue = useUpdateQueue()

  const handleTogglePause = async () => {
    setError(null)

    try {
      await updateQueue.mutateAsync({ id: queue.id, isPaused: !queue.isPaused })
    } catch (caught) {
      setError(messageForError(caught))
    }
  }

  return (
    <li className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="truncate text-lg font-semibold text-slate-900">
            {queue.name}
          </h2>
          <p className="mt-1 text-sm text-slate-600">{waitingLabel(queue.waitingCount)}</p>
        </div>

        <span
          className={`shrink-0 rounded-full px-3 py-1 text-xs font-medium ${
            queue.isPaused
              ? 'bg-amber-100 text-amber-800'
              : 'bg-emerald-100 text-emerald-800'
          }`}
        >
          {queue.isPaused ? 'Pausada' : 'Activa'}
        </span>
      </div>

      <div className="mt-4 flex flex-wrap gap-2">
        <Link
          to={`/dashboard/queues/${queue.id}`}
          className="rounded-xl bg-slate-900 px-4 py-2 text-sm font-medium text-white transition hover:bg-slate-800 focus:ring-2 focus:ring-slate-900/40 focus:ring-offset-2 focus:outline-none"
        >
          Atender
        </Link>
        <button
          type="button"
          onClick={() => setIsQrOpen(true)}
          className="rounded-xl border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-100 focus:ring-2 focus:ring-slate-900/20 focus:outline-none"
        >
          Ver QR
        </button>
        <button
          type="button"
          onClick={handleTogglePause}
          disabled={updateQueue.isPending}
          className="rounded-xl border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-100 focus:ring-2 focus:ring-slate-900/20 focus:outline-none disabled:cursor-not-allowed disabled:opacity-60"
        >
          {queue.isPaused ? 'Reanudar' : 'Pausar'}
        </button>
      </div>

      {error && (
        <p role="alert" className="mt-2 text-sm text-red-600">
          {error}
        </p>
      )}

      {isQrOpen && (
        <QueueQrDialog
          businessName={businessName}
          queueName={queue.name}
          url={publicQueueUrl(queue.id)}
          onClose={() => setIsQrOpen(false)}
        />
      )}
    </li>
  )
}
