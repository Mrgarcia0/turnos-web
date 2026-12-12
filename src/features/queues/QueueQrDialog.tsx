import { useEffect, useState } from 'react'

interface QueueQrDialogProps {
  businessName: string
  queueName: string
  url: string
  onClose: () => void
}

const QR_SIZE_PX = 512

export function QueueQrDialog({
  businessName,
  queueName,
  url,
  onClose,
}: QueueQrDialogProps) {
  const [qrDataUrl, setQrDataUrl] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let isActive = true

    const generateQr = async () => {
      try {
        // Loaded on demand: the package ships a Node build we do not need in the
        // browser, and this keeps the QR code out of the initial bundle.
        const { toDataURL } = await import('qrcode')
        const dataUrl = await toDataURL(url, { width: QR_SIZE_PX, margin: 2 })

        if (isActive) {
          setQrDataUrl(dataUrl)
        }
      } catch {
        if (isActive) {
          setError('No se pudo generar el código QR. Intenta de nuevo.')
        }
      }
    }

    generateQr()

    return () => {
      isActive = false
    }
  }, [url])

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose()
      }
    }

    window.addEventListener('keydown', handleKeyDown)

    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [onClose])

  const handleDownload = () => {
    if (!qrDataUrl) {
      return
    }

    const link = document.createElement('a')
    link.href = qrDataUrl
    link.download = `qr-${queueName.trim().replace(/\s+/g, '-').toLowerCase()}.png`
    link.click()
  }

  return (
    <div
      role="presentation"
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="queue-qr-title"
        onClick={(event) => event.stopPropagation()}
        className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-lg"
      >
        <div data-print-area className="flex flex-col items-center gap-4 text-center">
          <div>
            <p className="text-sm font-medium text-slate-500">{businessName}</p>
            <h2 id="queue-qr-title" className="text-xl font-semibold text-slate-900">
              {queueName}
            </h2>
          </div>

          {qrDataUrl ? (
            <img
              src={qrDataUrl}
              alt={`Código QR para tomar turno en ${queueName}`}
              className="h-56 w-56"
            />
          ) : (
            <div className="flex h-56 w-56 items-center justify-center rounded-xl bg-slate-100 px-4 text-sm text-slate-500">
              {error ?? 'Generando el código QR…'}
            </div>
          )}

          <p className="text-sm text-slate-600">Escanea para tomar un turno.</p>
        </div>

        <div className="mt-6 flex flex-col gap-2">
          <button
            type="button"
            onClick={() => window.print()}
            disabled={!qrDataUrl}
            className="w-full rounded-xl bg-slate-900 px-4 py-3 text-sm font-medium text-white transition hover:bg-slate-800 focus:ring-2 focus:ring-slate-900/40 focus:ring-offset-2 focus:outline-none disabled:cursor-not-allowed disabled:opacity-60"
          >
            Imprimir
          </button>
          <button
            type="button"
            onClick={handleDownload}
            disabled={!qrDataUrl}
            className="w-full rounded-xl border border-slate-300 px-4 py-3 text-sm font-medium text-slate-700 transition hover:bg-slate-100 focus:ring-2 focus:ring-slate-900/20 focus:outline-none disabled:cursor-not-allowed disabled:opacity-60"
          >
            Descargar imagen
          </button>
          <button
            type="button"
            onClick={onClose}
            className="w-full rounded-xl px-4 py-2 text-sm font-medium text-slate-500 transition hover:text-slate-700 focus:ring-2 focus:ring-slate-900/20 focus:outline-none"
          >
            Cerrar
          </button>
        </div>
      </div>
    </div>
  )
}
