import { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import { api } from '../api/client'
import { ErrorState, LoadingState } from '../components/States'

type ScanPageState =
  | { token: string; status: 'success' }
  | { token: string; status: 'error'; message: string }

function getErrorMessage(error: unknown) {
  return error instanceof Error
    ? error.message
    : 'Unable to confirm this checkout scan.'
}

export function CheckoutScanPage() {
  const { token } = useParams()
  const [scanState, setScanState] = useState<ScanPageState | null>(null)
  const currentState =
    scanState && scanState.token === token
      ? scanState
      : { status: 'loading' as const }

  useEffect(() => {
    if (!token) return

    const controller = new AbortController()
    let active = true

    api
      .acknowledgeCheckoutScan(token, controller.signal)
      .then(() => {
        if (active) setScanState({ token, status: 'success' })
      })
      .catch((error: unknown) => {
        if (active && !controller.signal.aborted) {
          setScanState({
            token,
            status: 'error',
            message: getErrorMessage(error),
          })
        }
      })

    return () => {
      active = false
      controller.abort()
    }
  }, [token])

  if (currentState.status === 'loading') {
    return (
      <main className="checkout-scan-page">
        <LoadingState label="Confirming checkout scan" />
      </main>
    )
  }

  if (currentState.status === 'error') {
    return (
      <main className="checkout-scan-page">
        <ErrorState message={currentState.message} />
      </main>
    )
  }

  return (
    <main className="checkout-scan-page">
      <section className="payment-card payment-result" role="status">
        <p className="card-kicker">QR SCAN CONFIRMED</p>
        <h1>Return to your checkout</h1>
        <p>
          Checkout is continuing on your other device. No payment has been
          processed or verified.
        </p>
      </section>
    </main>
  )
}
