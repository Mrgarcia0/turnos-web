/**
 * Public URL a customer opens to take a ticket in this queue.
 *
 * Uses VITE_PUBLIC_APP_URL when set (useful to point the QR at a LAN IP while
 * testing from a phone) and falls back to the origin the app runs on.
 */
export function publicQueueUrl(queueId: string): string {
  const base = import.meta.env.VITE_PUBLIC_APP_URL || window.location.origin

  return `${base.replace(/\/+$/, '')}/q/${queueId}`
}
