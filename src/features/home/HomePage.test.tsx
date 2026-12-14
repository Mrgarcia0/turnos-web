import { screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { setStoredSession } from '../../lib/session'
import { createToken, testBusiness } from '../../test/msw/handlers'
import { renderApp } from '../../test/render-app'

describe('home page', () => {
  it('invites a visitor to create an account or sign in', () => {
    renderApp(['/'])

    expect(screen.getByRole('heading', { name: 'La fila de tu negocio, sin filas' })).toBeVisible()
    expect(screen.getByRole('link', { name: 'Crear cuenta' })).toHaveAttribute('href', '/register')
    expect(screen.getByRole('link', { name: 'Entrar' })).toHaveAttribute('href', '/login')
    expect(screen.queryByRole('link', { name: 'Ir a mis colas' })).not.toBeInTheDocument()
  })

  it('sends a signed-in business straight to its queues', () => {
    setStoredSession({ token: createToken(), business: testBusiness })

    renderApp(['/'])

    expect(screen.getByRole('link', { name: 'Ir a mis colas' })).toHaveAttribute(
      'href',
      '/dashboard',
    )
    expect(screen.queryByRole('link', { name: 'Crear cuenta' })).not.toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'Entrar' })).not.toBeInTheDocument()
  })

  it('explains the product in three steps', () => {
    renderApp(['/'])

    expect(screen.getByRole('heading', { name: 'Cómo funciona' })).toBeVisible()
    expect(screen.getAllByRole('listitem')).toHaveLength(3)
    expect(screen.getByText('El negocio crea su cola e imprime el QR')).toBeVisible()
    expect(screen.getByText('El cliente escanea el QR y toma turno')).toBeVisible()
    expect(
      screen.getByText('El negocio llama al siguiente y el cliente recibe el aviso'),
    ).toBeVisible()
  })

  it('still makes sense to a customer who lands here by mistake', () => {
    renderApp(['/'])

    expect(
      screen.getByText('¿Eres cliente? Escanea el QR del local para tomar turno'),
    ).toBeVisible()
  })
})

describe('not found page', () => {
  it('answers an unknown address with the 404 and a way back home', () => {
    renderApp(['/esta-ruta-no-existe'])

    expect(screen.getByRole('heading', { name: 'Página no encontrada' })).toBeVisible()
    expect(screen.getByRole('link', { name: 'Ir al inicio' })).toHaveAttribute('href', '/')
  })
})
