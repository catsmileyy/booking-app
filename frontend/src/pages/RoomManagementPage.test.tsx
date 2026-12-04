import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { api } from '../api/client'
import type { Room } from '../api/types'
import { useAuth } from '../auth/useAuth'
import { RoomManagementPage } from './RoomManagementPage'

vi.mock('../auth/useAuth', () => ({ useAuth: vi.fn() }))

const createdRoom: Room = {
  id: 42,
  name: 'Cedar Meeting Room',
  description: 'Team meeting space',
  capacity: 8,
  hourlyRate: '45.00',
  amenities: ['Whiteboard', 'Projector'],
  createdAt: '2030-01-01T00:00:00.000Z',
  updatedAt: '2030-01-01T00:00:00.000Z',
}

describe('staff room form', () => {
  beforeEach(() => {
    vi.mocked(useAuth).mockReturnValue({
      status: 'authenticated',
      user: {
        id: 8,
        username: 'staff',
        email: null,
        name: 'Staff User',
        role: 'STAFF',
      },
      accessToken: 'staff-token',
      error: null,
      login: vi.fn(),
      logout: vi.fn(),
      updateUser: vi.fn(),
      retrySession: vi.fn(),
    })
    vi.spyOn(api, 'getRooms').mockResolvedValue([])
    vi.spyOn(api, 'createRoom').mockResolvedValue(createdRoom)
  })

  it('rejects duplicate amenities, then submits a valid room and reports success', async () => {
    const user = userEvent.setup()
    render(<RoomManagementPage />)
    await screen.findByRole('heading', { name: 'Add a room' })

    await user.type(screen.getByLabelText('Room name'), 'Cedar Meeting Room')
    await user.type(
      screen.getByLabelText('Description'),
      'Team meeting space',
    )
    fireEvent.change(screen.getByLabelText('Capacity'), {
      target: { value: '8' },
    })
    fireEvent.change(screen.getByLabelText('Hourly rate ($)'), {
      target: { value: '45' },
    })
    await user.type(
      screen.getByLabelText('Amenities'),
      'Whiteboard\nWhiteboard',
    )
    await user.click(screen.getByRole('button', { name: 'Create room' }))

    expect(screen.getByRole('alert')).toHaveTextContent(
      'Remove duplicate amenities before saving.',
    )
    expect(api.createRoom).not.toHaveBeenCalled()

    fireEvent.change(screen.getByLabelText('Amenities'), {
      target: { value: 'Whiteboard\nProjector' },
    })
    await user.click(screen.getByRole('button', { name: 'Create room' }))

    await waitFor(() =>
      expect(api.createRoom).toHaveBeenCalledWith('staff-token', {
        name: 'Cedar Meeting Room',
        description: 'Team meeting space',
        capacity: 8,
        hourlyRate: 45,
        amenities: ['Whiteboard', 'Projector'],
      }),
    )
    expect(screen.getByRole('status')).toHaveTextContent(
      'Cedar Meeting Room has been added.',
    )
  })
})
