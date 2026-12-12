import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it } from 'vitest'
import { setStoredSession } from '../../lib/session'
import {
  createToken,
  makeQueue,
  resetQueues,
  testBusiness,
} from '../../test/msw/handlers'
import { renderApp } from '../../test/render-app'

/** Drops a valid session so the protected /dashboard route renders. */
function signIn() {
  setStoredSession({ token: createToken(), business: testBusiness })
}

beforeEach(() => {
  resetQueues()
})

describe('queues list', () => {
  it('lists the queues with their state and waiting count', async () => {
    resetQueues([makeQueue({ name: 'Corte de pelo', waitingCount: 3 })])
    signIn()
    renderApp(['/dashboard'])

    expect(
      await screen.findByRole('heading', { name: 'Corte de pelo' }),
    ).toBeInTheDocument()
    expect(screen.getByText('3 personas esperando')).toBeInTheDocument()
    expect(screen.getByText('Activa')).toBeInTheDocument()
  })

  it('adds a queue after creating it', async () => {
    const user = userEvent.setup()
    signIn()
    renderApp(['/dashboard'])

    await screen.findByText(
      'Todavía no tienes colas. Crea la primera para empezar a recibir turnos',
    )

    await user.type(screen.getByLabelText('Nombre de la cola'), 'Caja')
    await user.click(screen.getByRole('button', { name: 'Crear cola' }))

    expect(await screen.findByRole('heading', { name: 'Caja' })).toBeInTheDocument()
    expect(
      screen.queryByText(
        'Todavía no tienes colas. Crea la primera para empezar a recibir turnos',
      ),
    ).not.toBeInTheDocument()
  })

  it('pauses a queue', async () => {
    const user = userEvent.setup()
    resetQueues([makeQueue({ name: 'Corte de pelo', isPaused: false })])
    signIn()
    renderApp(['/dashboard'])

    await screen.findByRole('heading', { name: 'Corte de pelo' })
    await user.click(screen.getByRole('button', { name: 'Pausar' }))

    expect(await screen.findByText('Pausada')).toBeInTheDocument()
  })

  it('shows the empty state when there are no queues', async () => {
    signIn()
    renderApp(['/dashboard'])

    expect(
      await screen.findByText(
        'Todavía no tienes colas. Crea la primera para empezar a recibir turnos',
      ),
    ).toBeInTheDocument()
  })
})
