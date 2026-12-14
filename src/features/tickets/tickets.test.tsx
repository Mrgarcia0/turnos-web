import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it } from 'vitest'
import type { TicketStatus } from '../../lib/api/types'
import {
  addPublicTicket,
  makePublicQueue,
  makePublicTicket,
  resetPublicQueues,
  setPublicQueue,
} from '../../test/msw/handlers'
import { renderApp } from '../../test/render-app'
import { setStoredTicket } from './storage'

const QUEUE_ID = '018f1f2e-1c3f-7c1a-9f2b-6b1d0a5c9e11'
// Matches the id the take-ticket handler mints for the first ticket of a queue.
const TAKEN_TICKET_ID = '018f1f2e-1c3f-7c1a-9f2b-6b1d0a5c901'
const STORED_TICKET_ID = '018f1f2e-1c3f-7c1a-9f2b-6b1d0a5c9b01'

beforeEach(() => {
  resetPublicQueues()
})

describe('take ticket page', () => {
  it('takes a ticket and goes to the ticket page', async () => {
    const user = userEvent.setup()
    setPublicQueue(QUEUE_ID, makePublicQueue())
    const router = renderApp([`/q/${QUEUE_ID}`])

    expect(await screen.findByRole('heading', { name: 'Corte de pelo' })).toBeInTheDocument()
    expect(screen.getByText('Peluquería Ana')).toBeInTheDocument()

    await user.type(screen.getByLabelText('Tu nombre'), 'Ana')
    await user.click(screen.getByRole('button', { name: 'Tomar turno' }))

    await waitFor(() => {
      expect(router.state.location.pathname).toBe(`/t/${TAKEN_TICKET_ID}`)
    })
    expect(await screen.findByText('¡Eres el siguiente!')).toBeInTheDocument()
  })

  it('disables the form when the queue is paused', async () => {
    setPublicQueue(QUEUE_ID, makePublicQueue({ isPaused: true }))
    renderApp([`/q/${QUEUE_ID}`])

    expect(
      await screen.findByText('Esta cola está pausada por ahora. Vuelve en un rato.'),
    ).toBeInTheDocument()
    expect(screen.getByLabelText('Tu nombre')).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Tomar turno' })).toBeDisabled()
  })

  it('shows the message when the queue does not exist', async () => {
    renderApp([`/q/${QUEUE_ID}`])

    expect(
      await screen.findByText('Esta cola no existe o el enlace es incorrecto'),
    ).toBeInTheDocument()
  })

  it('shows the ticket already taken instead of the form', async () => {
    setPublicQueue(QUEUE_ID, makePublicQueue())
    addPublicTicket(STORED_TICKET_ID, makePublicTicket({ queueId: QUEUE_ID, number: 7 }))
    setStoredTicket(QUEUE_ID, { ticketId: STORED_TICKET_ID, number: 7 })

    renderApp([`/q/${QUEUE_ID}`])

    expect(await screen.findByText('Ya tienes el turno 7')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Ver mi turno' })).toHaveAttribute(
      'href',
      `/t/${STORED_TICKET_ID}`,
    )
    expect(screen.queryByRole('button', { name: 'Tomar turno' })).not.toBeInTheDocument()
  })

  it('lets the customer take a new ticket when the stored one is finished', async () => {
    setPublicQueue(QUEUE_ID, makePublicQueue())
    addPublicTicket(
      STORED_TICKET_ID,
      makePublicTicket({ queueId: QUEUE_ID, number: 7, status: 'SERVED' }),
    )
    setStoredTicket(QUEUE_ID, { ticketId: STORED_TICKET_ID, number: 7 })

    renderApp([`/q/${QUEUE_ID}`])

    expect(await screen.findByRole('button', { name: 'Tomar turno' })).toBeEnabled()
    expect(screen.queryByText(/Ya tienes el turno/)).not.toBeInTheDocument()
  })
})

describe('ticket page', () => {
  it('shows the message when the ticket does not exist', async () => {
    renderApp([`/t/${STORED_TICKET_ID}`])

    expect(await screen.findByText('No encontramos este turno')).toBeInTheDocument()
  })

  const cases: [TicketStatus, number | null, string][] = [
    ['WAITING', 2, 'Te faltan 2 personas'],
    ['WAITING', 1, 'Te faltan 1 persona'],
    ['WAITING', 0, '¡Eres el siguiente!'],
    ['CALLED', null, '¡Es tu turno! Acércate al local'],
    ['SERVED', null, 'Gracias por tu visita'],
    ['ABSENT', null, 'Tu turno fue marcado como ausente'],
  ]

  it.each(cases)('shows the message for a %s ticket', async (status, position, message) => {
    addPublicTicket(
      STORED_TICKET_ID,
      makePublicTicket({ queueId: QUEUE_ID, number: 12, status, position }),
    )

    renderApp([`/t/${STORED_TICKET_ID}`])

    expect(await screen.findByText(message)).toBeInTheDocument()
  })

  it('names the tab after the turn', async () => {
    addPublicTicket(
      STORED_TICKET_ID,
      makePublicTicket({ queueId: QUEUE_ID, number: 12, status: 'WAITING', position: 0 }),
    )

    renderApp([`/t/${STORED_TICKET_ID}`])

    expect(await screen.findByText('¡Eres el siguiente!')).toBeInTheDocument()
    expect(document.title).toBe('Turno 12 · Turnos')
  })

  it('announces the called turn in the tab title', async () => {
    addPublicTicket(
      STORED_TICKET_ID,
      makePublicTicket({ queueId: QUEUE_ID, number: 12, status: 'CALLED' }),
    )

    renderApp([`/t/${STORED_TICKET_ID}`])

    expect(await screen.findByText('¡Es tu turno! Acércate al local')).toBeInTheDocument()
    expect(document.title).toBe('¡Es tu turno! · Turnos')
  })
})
