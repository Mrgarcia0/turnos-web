import { Link } from 'react-router'
import { useDocumentTitle } from '../../lib/useDocumentTitle'
import { useAuth } from '../auth/useAuth'

const PRIMARY_LINK_CLASS =
  'rounded-xl bg-slate-900 px-4 py-3 text-center text-base font-medium text-white transition hover:bg-slate-800 focus:ring-2 focus:ring-slate-900/40 focus:ring-offset-2 focus:outline-none'

const SECONDARY_LINK_CLASS =
  'rounded-xl border border-slate-300 bg-white px-4 py-3 text-center text-base font-medium text-slate-700 transition hover:bg-slate-100 focus:ring-2 focus:ring-slate-900/20 focus:outline-none'

/** The three steps that explain the product, in the order a business lives them. */
const STEPS = [
  {
    title: 'El negocio crea su cola e imprime el QR',
    description: 'En minutos tienes tu primera cola lista para recibir clientes.',
  },
  {
    title: 'El cliente escanea el QR y toma turno',
    description: 'No instala nada: escribe su nombre y ya está en la fila desde el celular.',
  },
  {
    title: 'El negocio llama al siguiente y el cliente recibe el aviso',
    description: 'El aviso llega a su pantalla, así no tiene que esperar de pie en el local.',
  },
]

export function HomePage() {
  const { isAuthenticated } = useAuth()

  useDocumentTitle()

  return (
    <main className="mx-auto flex min-h-svh w-full max-w-md flex-col gap-10 px-4 py-10 sm:max-w-2xl">
      <header className="flex flex-col gap-3">
        <p className="text-sm font-semibold tracking-wide text-slate-500 uppercase">Turnos</p>
        <h1 className="text-3xl font-bold text-slate-900 sm:text-4xl">
          La fila de tu negocio, sin filas
        </h1>
        <p className="text-base text-slate-600 sm:text-lg">
          Tus clientes toman turno escaneando un código QR y ven desde el celular cuántas personas
          tienen adelante, sin esperar de pie en el local.
        </p>
      </header>

      {isAuthenticated ? (
        <Link to="/dashboard" className={PRIMARY_LINK_CLASS}>
          Ir a mis colas
        </Link>
      ) : (
        <div className="flex flex-col gap-3">
          <Link to="/register" className={PRIMARY_LINK_CLASS}>
            Crear cuenta
          </Link>
          <Link to="/login" className={SECONDARY_LINK_CLASS}>
            Entrar
          </Link>
        </div>
      )}

      <section className="flex flex-col gap-4">
        <h2 className="text-lg font-semibold text-slate-900">Cómo funciona</h2>

        <ol className="flex flex-col gap-3">
          {STEPS.map((step, index) => (
            <li
              key={step.title}
              className="flex gap-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm"
            >
              <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-slate-900 text-sm font-semibold text-white">
                {index + 1}
              </span>
              <div>
                <p className="font-medium text-slate-900">{step.title}</p>
                <p className="mt-1 text-sm text-slate-600">{step.description}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>

      <p className="rounded-2xl border border-dashed border-slate-300 bg-white px-4 py-4 text-center text-sm text-slate-600">
        ¿Eres cliente? Escanea el QR del local para tomar turno
      </p>
    </main>
  )
}
