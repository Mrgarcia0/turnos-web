export const MAX_CUSTOMER_NAME_LENGTH = 50

/** Mirrors the customer name rule enforced by the API. */
export function validateCustomerName(name: string): string | null {
  const value = name.trim()

  if (!value) {
    return 'Escribe tu nombre'
  }

  if (value.length > MAX_CUSTOMER_NAME_LENGTH) {
    return `El nombre no puede tener más de ${MAX_CUSTOMER_NAME_LENGTH} caracteres`
  }

  return null
}
