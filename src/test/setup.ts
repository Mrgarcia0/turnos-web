import '@testing-library/jest-dom/vitest'
import { cleanup } from '@testing-library/react'
import { afterAll, afterEach } from 'vitest'
import { server } from './msw/server'

// Start MSW while the setup file loads, before any test module imports the API
// client: openapi-fetch captures `globalThis.fetch` when the client is created,
// so the interceptor must be in place by then.
server.listen({ onUnhandledFrame: 'error' })

afterEach(() => {
  cleanup()
  server.resetHandlers()
  localStorage.clear()
})

afterAll(() => {
  server.close()
})
