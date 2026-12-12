import type { ApiError } from './types'

export const UNEXPECTED_ERROR_MESSAGE = 'Ocurrió un error, intenta de nuevo'
export const GENERIC_LOGIN_ERROR_MESSAGE = 'Correo o contraseña incorrectos'
export const RATE_LIMITED_ERROR_MESSAGE = 'Demasiados intentos, espera un minuto'
export const SESSION_EXPIRED_MESSAGE = 'Tu sesión expiró, inicia sesión de nuevo'
export const NETWORK_ERROR_MESSAGE =
  'No se pudo conectar con el servidor. Revisa tu conexión e intenta de nuevo'

/** Spanish copy for the stable error codes returned by the API. */
const ERROR_MESSAGES: Record<string, string> = {
  EMAIL_ALREADY_IN_USE: 'Ese correo ya está registrado',
  RATE_LIMITED: RATE_LIMITED_ERROR_MESSAGE,
  VALIDATION_ERROR: 'Revisa los datos ingresados',
  UNAUTHORIZED: GENERIC_LOGIN_ERROR_MESSAGE,
  NETWORK_ERROR: NETWORK_ERROR_MESSAGE,
  NOT_FOUND: 'No encontramos lo que buscabas',
  QUEUE_NOT_FOUND: 'No encontramos esa cola',
  QUEUE_PAUSED: 'La cola está pausada',
}

/** Field-level copy, keyed by the `path` reported in the API error details. */
const FIELD_ERROR_MESSAGES: Record<string, string> = {
  name: 'Escribe el nombre del negocio',
  email: 'Escribe un correo electrónico válido',
  password: 'La contraseña debe tener al menos 8 caracteres',
}

export class ApiRequestError extends Error {
  readonly code: string
  readonly details: ApiError['details']

  constructor(error: ApiError) {
    super(error.message)
    this.name = 'ApiRequestError'
    this.code = error.code
    this.details = error.details
  }
}

function isApiError(value: unknown): value is ApiError {
  return (
    typeof value === 'object' &&
    value !== null &&
    'code' in value &&
    typeof (value as { code: unknown }).code === 'string'
  )
}

/** Normalizes whatever openapi-fetch hands back on a failed request. */
export function toApiRequestError(error: unknown): ApiRequestError {
  if (error instanceof ApiRequestError) {
    return error
  }

  if (typeof error === 'object' && error !== null && 'error' in error) {
    const body = (error as { error: unknown }).error

    if (isApiError(body)) {
      return new ApiRequestError(body)
    }
  }

  // A request that never reached the server (offline, ERR_CONNECTION_REFUSED, ...)
  // rejects with a TypeError rather than an HTTP error body.
  if (error instanceof TypeError) {
    return new ApiRequestError({
      code: 'NETWORK_ERROR',
      message: NETWORK_ERROR_MESSAGE,
    })
  }

  return new ApiRequestError({
    code: 'UNKNOWN',
    message: UNEXPECTED_ERROR_MESSAGE,
  })
}

export function messageForError(error: unknown): string {
  return ERROR_MESSAGES[toApiRequestError(error).code] ?? UNEXPECTED_ERROR_MESSAGE
}

export function fieldErrorsForError(error: unknown): Record<string, string> {
  const fieldErrors: Record<string, string> = {}

  for (const detail of toApiRequestError(error).details ?? []) {
    fieldErrors[detail.path] = FIELD_ERROR_MESSAGES[detail.path] ?? 'Revisa este campo'
  }

  return fieldErrors
}
