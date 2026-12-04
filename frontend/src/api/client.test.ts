import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { ApiError, api, subscribeToUnauthorized } from './client'

function createResponse(status: number, payload: unknown): Response {
  return {
    status,
    ok: status >= 200 && status < 300,
    json: vi.fn().mockResolvedValue(payload),
  } as unknown as Response
}

describe('API client authentication', () => {
  let fetchMock: ReturnType<typeof vi.fn<typeof fetch>>

  beforeEach(() => {
    fetchMock = vi.fn<typeof fetch>()
    vi.stubGlobal('fetch', fetchMock)
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('sends bearer tokens and notifies the auth layer when a token expires', async () => {
    fetchMock.mockResolvedValue(
      createResponse(401, { status: 401, message: 'Unauthorized' }),
    )
    const onUnauthorized = vi.fn()
    const unsubscribe = subscribeToUnauthorized(onUnauthorized)

    await expect(api.getCurrentUser('expired-token')).rejects.toBeInstanceOf(
      ApiError,
    )

    expect(onUnauthorized).toHaveBeenCalledTimes(1)
    const [url, options] = fetchMock.mock.calls[0] as [
      string,
      RequestInit & { headers: Headers },
    ]
    expect(url).toBe('/api/v1/users/me')
    expect(options.headers.get('Authorization')).toBe('Bearer expired-token')

    unsubscribe()
  })

  it('does not send an authorization header or emit a token-expired event for public requests', async () => {
    fetchMock.mockResolvedValue(
      createResponse(401, { status: 401, message: 'Unauthorized' }),
    )
    const onUnauthorized = vi.fn()
    const unsubscribe = subscribeToUnauthorized(onUnauthorized)

    await expect(api.getRooms()).rejects.toMatchObject({
      status: 401,
      message: 'Unauthorized',
    })

    const [, options] = fetchMock.mock.calls[0] as [
      string,
      RequestInit & { headers: Headers },
    ]
    expect(options.headers.has('Authorization')).toBe(false)
    expect(onUnauthorized).not.toHaveBeenCalled()

    unsubscribe()
  })
})
