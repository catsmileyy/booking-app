import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { api } from '../api/client'
import type { User } from '../api/types'
import { useAuth } from '../auth/useAuth'
import { AccountProfileForm } from './AccountProfileForm'

vi.mock('../auth/useAuth', () => ({ useAuth: vi.fn() }))

const customer: User = {
  id: 12,
  username: 'jordan',
  email: 'jordan@example.test',
  name: 'Jordan Customer',
  role: 'CUSTOMER',
}

describe('customer account form', () => {
  const updateUser = vi.fn()

  beforeEach(() => {
    vi.mocked(useAuth).mockReturnValue({
      status: 'authenticated',
      user: customer,
      accessToken: 'customer-token',
      error: null,
      login: vi.fn(),
      logout: vi.fn(),
      updateUser,
      retrySession: vi.fn(),
    })
    vi.spyOn(api, 'updateOwnCustomerProfile').mockResolvedValue(customer)
  })

  it('reports mismatched password confirmation and saves a matching password', async () => {
    const user = userEvent.setup()
    render(<AccountProfileForm />)

    await user.click(screen.getByRole('button', { name: 'Change password' }))
    await user.type(
      screen.getByLabelText('New password'),
      'NewPassword42!',
    )
    await user.type(
      screen.getByLabelText('Confirm new password'),
      'DifferentPassword42!',
    )
    await user.click(screen.getByRole('button', { name: 'Save changes' }))

    expect(
      screen.getByRole('alert'),
    ).toHaveTextContent('The new password and confirmation do not match.')
    expect(api.updateOwnCustomerProfile).not.toHaveBeenCalled()

    fireEvent.change(screen.getByLabelText('Confirm new password'), {
      target: { value: 'NewPassword42!' },
    })
    await user.click(screen.getByRole('button', { name: 'Save changes' }))

    await waitFor(() =>
      expect(api.updateOwnCustomerProfile).toHaveBeenCalledWith(
        'customer-token',
        { password: 'NewPassword42!' },
      ),
    )
    expect(updateUser).toHaveBeenCalledWith(customer)
    expect(screen.getByRole('status')).toHaveTextContent(
      'Your account details have been updated.',
    )
  })
})
