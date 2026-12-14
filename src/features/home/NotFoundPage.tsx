import { Link } from 'react-router'
import { useDocumentTitle } from '../../lib/useDocumentTitle'

export function NotFoundPage() {
  useDocumentTitle('Página no encontrada')

  return (
    <main className="mx-auto flex min-h-svh w-full max-w-md flex-col items-center justify-center gap-4 px-4 py-10 text-center">
      <p className="text-5xl font-bold text-slate-300">404</p>
      <h1 className="text-2xl font-semibold text-slate-900">Página no encontrada</h1>
      <p className="text-base text-slate-600">
        La dirección que abriste no existe o cambió de lugar.
      </p>
      <Link
        to="/"
        className="rounded-xl bg-slate-900 px-4 py-3 text-base font-medium text-white transition hover:bg-slate-800 focus:ring-2 focus:ring-slate-900/40 focus:ring-offset-2 focus:outline-none"
      >
        Ir al inicio
      </Link>
    </main>
  )
}
