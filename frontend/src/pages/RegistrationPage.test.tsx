import { fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { api } from '../api/client'
import type { User } from '../api/types'
import { useAuth } from '../auth/useAuth'
import { RegistrationPage } from './RegistrationPage'

vi.mock('../auth/useAuth', () => ({ useAuth: vi.fn() }))

const createdUser: User = {
  id: 21,
  username: 'new.customer',
  email: 'new@example.test',
  name: 'New Customer',
  role: 'CUSTOMER',
}

describe('customer registration password validation', () => {
  beforeEach(() => {
    vi.mocked(useAuth).mockReturnValue({
      status: 'anonymous',
      user: null,
      accessToken: null,
      error: null,
      login: vi.fn(),
      logout: vi.fn(),
      updateUser: vi.fn(),
      retrySession: vi.fn(),
    })
    vi.spyOn(api, 'registerCustomer').mockResolvedValue(createdUser)
  })

  it('shows a themed inline warning for a password that does not meet the policy', async () => {
    const user = userEvent.setup()
    render(
      <MemoryRouter>
        <RegistrationPage />
      </MemoryRouter>,
    )

    await user.type(screen.getByLabelText('Full name'), 'New Customer')
    await user.type(screen.getByLabelText('Email'), 'new@example.test')
    await user.type(screen.getByLabelText('Username'), 'new.customer')
    fireEvent.change(screen.getByLabelText('Password'), {
      target: { value: 'weak' },
    })
    await user.click(screen.getByRole('button', { name: 'Create account' }))

    expect(screen.getByRole('alert')).toHaveClass('account-validation-alert')
    expect(screen.getByRole('alert')).toHaveTextContent(
      'Use at least 8 characters with uppercase and lowercase letters, a number, and one of @$!%*?&.',
    )
    expect(api.registerCustomer).not.toHaveBeenCalled()
  })

  it('shows a themed inline warning for an invalid email address', async () => {
    const user = userEvent.setup()
    render(
      <MemoryRouter>
        <RegistrationPage />
      </MemoryRouter>,
    )

    await user.type(screen.getByLabelText('Full name'), 'New Customer')
    await user.type(screen.getByLabelText('Email'), 'invalid-email')
    await user.type(screen.getByLabelText('Username'), 'new.customer')
    await user.type(screen.getByLabelText('Password'), 'StrongPassword1!')
    await user.click(screen.getByRole('button', { name: 'Create account' }))

    expect(screen.getByRole('alert')).toHaveClass('account-validation-alert')
    expect(screen.getByRole('alert')).toHaveTextContent(
      'Enter a valid email address.',
    )
    expect(api.registerCustomer).not.toHaveBeenCalled()
  })
})
