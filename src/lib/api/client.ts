import createClient from 'openapi-fetch'
import { getToken } from '../session'
import type { paths } from './schema'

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
})
