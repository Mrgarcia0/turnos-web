import { useState, type FormEvent } from 'react'
import { Link, useLocation, useNavigate } from 'react-router'
import {
  GENERIC_LOGIN_ERROR_MESSAGE,
  NETWORK_ERROR_MESSAGE,
  RATE_LIMITED_ERROR_MESSAGE,
  toApiRequestError,
} from '../../lib/api/errors'
import { useDocumentTitle } from '../../lib/useDocumentTitle'
import { TextField } from './TextField'
import { useAuth } from './useAuth'
import { validateLogin } from './validation'

interface RedirectState {
  from?: { pathname?: string }
  message?: string
}

function readRedirectState(state: unknown): RedirectState {
  return typeof state === 'object' && state !== null ? (state as RedirectState) : {}
}

export function LoginPage() {
  const { login } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const redirectState = readRedirectState(location.state)

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)

  useDocumentTitle('Iniciar sesión')

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setFormError(null)

    const errors = validateLogin({ email, password })
    setFieldErrors(errors)

    if (Object.keys(errors).length > 0) {
      return
    }

    setIsSubmitting(true)

    try {
      await login(email.trim(), password)
      navigate(redirectState.from?.pathname ?? '/dashboard', { replace: true })
    } catch (error) {
      // Credentials errors stay generic so we never reveal which field was wrong,
      // but a network failure must not read as a wrong password.
      const code = toApiRequestError(error).code

      if (code === 'NETWORK_ERROR') {
        setFormError(NETWORK_ERROR_MESSAGE)
      } else if (code === 'RATE_LIMITED') {
        setFormError(RATE_LIMITED_ERROR_MESSAGE)
      } else {
        setFormError(GENERIC_LOGIN_ERROR_MESSAGE)
      }

      setIsSubmitting(false)
    }
  }

  return (
    <main className="flex min-h-svh items-center justify-center bg-slate-50 px-4 py-10">
      <div className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-sm">
        <h1 className="text-2xl font-semibold text-slate-900">Iniciar sesión</h1>
        <p className="mt-1 text-sm text-slate-600">Entra para atender las colas de tu negocio.</p>

        {redirectState.message && (
          <p role="alert" className="mt-4 rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-800">
            {redirectState.message}
          </p>
        )}

        <form className="mt-6 flex flex-col gap-4" onSubmit={handleSubmit} noValidate>
          <TextField
            id="login-email"
            label="Correo electrónico"
            type="email"
            autoComplete="email"
            value={email}
            error={fieldErrors.email}
            onChange={setEmail}
          />
          <TextField
            id="login-password"
            label="Contraseña"
            type="password"
            autoComplete="current-password"
            value={password}
            error={fieldErrors.password}
            onChange={setPassword}
          />

          {formError && (
            <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">
              {formError}
            </p>
          )}

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full rounded-xl bg-slate-900 px-4 py-3 text-base font-medium text-white transition hover:bg-slate-800 focus:ring-2 focus:ring-slate-900/40 focus:ring-offset-2 focus:outline-none disabled:cursor-not-allowed disabled:opacity-60"
          >
            Entrar
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-slate-600">
          ¿No tienes cuenta?{' '}
          <Link to="/register" className="font-medium text-slate-900 underline underline-offset-4">
            Regístrate
          </Link>
        </p>
      </div>
    </main>
  )
}
