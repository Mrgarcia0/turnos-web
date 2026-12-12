import createClient from 'openapi-fetch'
import { getToken } from '../session'
import type { paths } from './schema'

type UnauthorizedHandler = () => void

let unauthorizedHandler: UnauthorizedHandler | null = null

/**
 * Registers the callback run when an authenticated request comes back 401,
 * so the auth feature can clear the session and redirect to the login page.
 */
export function setUnauthorizedHandler(handler: UnauthorizedHandler | null): void {
  unauthorizedHandler = handler
}

export const api = createClient<paths>({
  baseUrl: import.meta.env.VITE_API_URL,
})

api.use({
  onRequest({ request }) {
    const token = getToken()

    if (token) {
      request.headers.set('Authorization', `Bearer ${token}`)
    }

    return request
  },
  onResponse({ request, response }) {
    // Only a 401 on a request that carried a token means the session is gone;
    // a 401 from /auth/login is just wrong credentials.
    if (response.status === 401 && request.headers.has('Authorization')) {
      unauthorizedHandler?.()
    }
  },
})
