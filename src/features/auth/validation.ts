const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export const MIN_PASSWORD_LENGTH = 8

export interface LoginFormValues {
  email: string
  password: string
}

export interface RegisterFormValues {
  name: string
  email: string
  password: string
}

/** Mirrors the email rule enforced by the API. */
export function validateEmail(email: string): string | null {
  const value = email.trim()

  if (!value) {
    return 'Escribe tu correo electrónico'
  }

  if (!EMAIL_PATTERN.test(value)) {
    return 'Escribe un correo electrónico válido'
  }

  return null
}

export function validateLogin(values: LoginFormValues): Record<string, string> {
  const errors: Record<string, string> = {}
  const emailError = validateEmail(values.email)

  if (emailError) {
    errors.email = emailError
  }

  if (!values.password) {
    errors.password = 'Escribe tu contraseña'
  }

  return errors
}

export function validateRegister(
  values: RegisterFormValues,
): Record<string, string> {
  const errors: Record<string, string> = {}

  if (!values.name.trim()) {
    errors.name = 'Escribe el nombre de tu negocio'
  }

  const emailError = validateEmail(values.email)

  if (emailError) {
    errors.email = emailError
  }

  if (values.password.length < MIN_PASSWORD_LENGTH) {
    errors.password = `La contraseña debe tener al menos ${MIN_PASSWORD_LENGTH} caracteres`
  }

  return errors
}
