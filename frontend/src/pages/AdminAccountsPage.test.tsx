import { fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { api } from '../api/client'
import type { User } from '../api/types'
import { useAuth } from '../auth/useAuth'
import { AdminAccountsPage } from './AdminAccountsPage'

vi.mock('../auth/useAuth', () => ({ useAuth: vi.fn() }))

const admin: User = {
  id: 1,
  username: 'admin',
  email: 'admin@example.test',
  name: 'Admin User',
  role: 'ADMIN',
}

describe('admin account password validation', () => {
  beforeEach(() => {
    vi.mocked(useAuth).mockReturnValue({
      status: 'authenticated',
      user: admin,
      accessToken: 'admin-token',
      error: null,
      login: vi.fn(),
      logout: vi.fn(),
      updateUser: vi.fn(),
      retrySession: vi.fn(),
    })
    vi.spyOn(api, 'getAccounts').mockResolvedValue([])
    vi.spyOn(api, 'createManagedAccount').mockResolvedValue(admin)
  })

  it('shows a themed inline warning and skips creation for a weak password', async () => {
    const user = userEvent.setup()
    render(<AdminAccountsPage />)

    await user.type(screen.getByLabelText('Full name'), 'New Staff')
    await user.type(screen.getByLabelText('Email'), 'staff@example.test')
    await user.type(screen.getByLabelText('Username'), 'new.staff')
    fireEvent.change(screen.getByLabelText('Password'), {
      target: { value: 'weak' },
    })
    await user.click(screen.getByRole('button', { name: 'Create account' }))

    expect(screen.getByRole('alert')).toHaveClass('account-validation-alert')
    expect(screen.getByRole('alert')).toHaveTextContent(
      'Use at least 8 characters with uppercase and lowercase letters, a number, and one of @$!%*?&.',
    )
    expect(api.createManagedAccount).not.toHaveBeenCalled()
  })

  it('shows a themed inline warning for an invalid email address', async () => {
    const user = userEvent.setup()
    render(<AdminAccountsPage />)

    await user.type(screen.getByLabelText('Full name'), 'New Staff')
    await user.type(screen.getByLabelText('Email'), 'invalid-email')
    await user.type(screen.getByLabelText('Username'), 'new.staff')
    await user.type(screen.getByLabelText('Password'), 'StrongPassword1!')
    await user.click(screen.getByRole('button', { name: 'Create account' }))

    expect(screen.getByRole('alert')).toHaveClass('account-validation-alert')
    expect(screen.getByRole('alert')).toHaveTextContent(
      'Enter a valid email address.',
    )
    expect(api.createManagedAccount).not.toHaveBeenCalled()
  })
})
