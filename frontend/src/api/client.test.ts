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

  it('creates and polls an authenticated checkout scan while allowing public scan acknowledgement', async () => {
    const session = {
      token: 'f04de6f8-0eec-47dc-8ba3-c473548f288f',
      expiresAt: '2030-06-15T02:05:00.000Z',
    }
    fetchMock
      .mockResolvedValueOnce(createResponse(201, session))
      .mockResolvedValueOnce(
        createResponse(200, { status: 'pending', expiresAt: session.expiresAt }),
      )
      .mockResolvedValueOnce(
        createResponse(200, { status: 'scanned', expiresAt: session.expiresAt }),
      )

    await expect(
      api.createCheckoutScanSession('customer-token'),
    ).resolves.toEqual(session)
    await expect(
      api.getCheckoutScanStatus('customer-token', session.token),
    ).resolves.toMatchObject({ status: 'pending' })
    await expect(
      api.acknowledgeCheckoutScan(session.token),
    ).resolves.toMatchObject({ status: 'scanned' })

    const [createUrl, createOptions] = fetchMock.mock.calls[0] as [
      string,
      RequestInit & { headers: Headers },
    ]
    expect(createUrl).toBe('/api/v1/checkout-scans')
    expect(createOptions.headers.get('Authorization')).toBe(
      'Bearer customer-token',
    )

    const [scanUrl, scanOptions] = fetchMock.mock.calls[2] as [
      string,
      RequestInit & { headers: Headers },
    ]
    expect(scanUrl).toBe(`/api/v1/checkout-scans/${session.token}/scan`)
    expect(scanOptions.headers.has('Authorization')).toBe(false)
  })
})
