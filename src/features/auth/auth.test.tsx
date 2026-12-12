import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { TEST_PASSWORD, testBusiness } from '../../test/msw/handlers'
import { renderApp } from '../../test/render-app'

describe('business auth flow', () => {
  it('redirects to the dashboard after a successful login', async () => {
    const user = userEvent.setup()
    renderApp(['/login'])

    await user.type(
      screen.getByLabelText('Correo electrónico'),
      testBusiness.email,
    )
    await user.type(screen.getByLabelText('Contraseña'), TEST_PASSWORD)
    await user.click(screen.getByRole('button', { name: 'Entrar' }))

    expect(
      await screen.findByRole('heading', { name: 'Mis colas' }),
    ).toBeInTheDocument()
    expect(screen.getByText(testBusiness.name)).toBeInTheDocument()
  })

  it('shows a generic message when the login fails', async () => {
    const user = userEvent.setup()
    renderApp(['/login'])

    await user.type(
      screen.getByLabelText('Correo electrónico'),
      testBusiness.email,
    )
    await user.type(screen.getByLabelText('Contraseña'), 'wrong-password')
    await user.click(screen.getByRole('button', { name: 'Entrar' }))

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Correo o contraseña incorrectos',
    )
  })

  it('shows the error when registering an email that already exists', async () => {
    const user = userEvent.setup()
    renderApp(['/register'])

    await user.type(
      screen.getByLabelText('Nombre del negocio'),
      'Otra Peluquería',
    )
    await user.type(
      screen.getByLabelText('Correo electrónico'),
      testBusiness.email,
    )
    await user.type(screen.getByLabelText('Contraseña'), TEST_PASSWORD)
    await user.click(screen.getByRole('button', { name: 'Crear cuenta' }))

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Ese correo ya está registrado',
    )
  })

  it('redirects to the login page when opening a protected route without a session', async () => {
    renderApp(['/dashboard'])

    expect(
      await screen.findByRole('heading', { name: 'Iniciar sesión' }),
    ).toBeInTheDocument()
  })
})
