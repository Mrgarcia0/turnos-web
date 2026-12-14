import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it } from 'vitest'
import { setStoredSession } from '../../lib/session'
import {
  createToken,
  makePanelTicket,
  makeQueue,
  resetPanelTickets,
  resetQueues,
  setPanelQueue,
  testBusiness,
} from '../../test/msw/handlers'
import { renderApp } from '../../test/render-app'

const QUEUE_ID = '018f1f2e-1c3f-7c1a-9f2b-6b1d0a5c9e11'
const TICKET_ID = '018f1f2e-1c3f-7c1a-9f2b-6b1d0a5c9a01'
const PANEL_URL = `/dashboard/queues/${QUEUE_ID}`

/** Drops a valid session so the protected panel route renders. */
function signIn() {
  setStoredSession({ token: createToken(), business: testBusiness })
}

/** The session plus a queue the panel header can read. */
function signInWithQueue() {
  signIn()
  resetQueues([makeQueue({ id: QUEUE_ID, name: 'Corte de pelo' })])
}

beforeEach(() => {
  resetPanelTickets()
  resetQueues()
})

describe('queue panel', () => {
  it('calls the next waiting ticket into attention', async () => {
    const user = userEvent.setup()
    signInWithQueue()
    setPanelQueue(QUEUE_ID, [makePanelTicket({ id: TICKET_ID, number: 1, customerName: 'Ana' })])
    renderApp([PANEL_URL])

    await screen.findByText('Ana')
    await user.click(screen.getByRole('button', { name: 'Llamar siguiente' }))

    expect(await screen.findByRole('button', { name: 'Atendido' })).toBeInTheDocument()
    expect(screen.getByText('Esperó 5 min')).toBeInTheDocument()
  })

  it('shows a notice when nobody is waiting', async () => {
    const user = userEvent.setup()
    signInWithQueue()
    setPanelQueue(QUEUE_ID, [])
    renderApp([PANEL_URL])

    await user.click(await screen.findByRole('button', { name: 'Llamar siguiente' }))

    expect(await screen.findByText('No hay nadie esperando')).toBeInTheDocument()
  })

  it('removes a ticket from attention when it is served', async () => {
    const user = userEvent.setup()
    signInWithQueue()
    setPanelQueue(QUEUE_ID, [
      makePanelTicket({
        id: TICKET_ID,
        number: 4,
        customerName: 'Luis',
        status: 'CALLED',
        calledAt: '2026-02-01T10:05:00.000Z',
      }),
    ])
    renderApp([PANEL_URL])

    await user.click(await screen.findByRole('button', { name: 'Atendido' }))

    expect(await screen.findByText('No hay turnos en atención')).toBeInTheDocument()
  })

  it('removes a ticket from attention when the customer does not show up', async () => {
    const user = userEvent.setup()
    signInWithQueue()
    setPanelQueue(QUEUE_ID, [
      makePanelTicket({
        id: TICKET_ID,
        number: 4,
        customerName: 'Luis',
        status: 'CALLED',
        calledAt: '2026-02-01T10:05:00.000Z',
      }),
    ])
    renderApp([PANEL_URL])

    await user.click(await screen.findByRole('button', { name: 'No llegó' }))

    expect(await screen.findByText('No hay turnos en atención')).toBeInTheDocument()
  })

  it('shows a message when another employee already updated the ticket', async () => {
    const user = userEvent.setup()
    signInWithQueue()
    setPanelQueue(QUEUE_ID, [
      makePanelTicket({
        id: TICKET_ID,
        number: 4,
        customerName: 'Luis',
        status: 'CALLED',
        calledAt: '2026-02-01T10:05:00.000Z',
      }),
    ])
    renderApp([PANEL_URL])

    await screen.findByRole('button', { name: 'Atendido' })

    // Someone else finished the ticket before this click reached the API.
    setPanelQueue(QUEUE_ID, [
      makePanelTicket({
        id: TICKET_ID,
        number: 4,
        customerName: 'Luis',
        status: 'SERVED',
        calledAt: '2026-02-01T10:05:00.000Z',
        finishedAt: '2026-02-01T10:10:00.000Z',
      }),
    ])

    await user.click(screen.getByRole('button', { name: 'Atendido' }))

    expect(await screen.findByText('Este turno ya fue actualizado')).toBeInTheDocument()
  })

  it('shows a not-found message when the queue does not exist', async () => {
    signIn()
    renderApp([PANEL_URL])

    expect(await screen.findByText('Cola no encontrada')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Mis colas' })).toBeInTheDocument()
  })
})
