export const MAX_QUEUE_NAME_LENGTH = 50

/** Mirrors the queue name rule enforced by the API. */
export function validateQueueName(name: string): string | null {
  const value = name.trim()

  if (!value) {
    return 'Escribe el nombre de la cola'
  }

  if (value.length > MAX_QUEUE_NAME_LENGTH) {
    return `El nombre no puede tener más de ${MAX_QUEUE_NAME_LENGTH} caracteres`
  }

  return null
}
