'use client'

import * as React from 'react'
import { useRouter } from 'next/navigation'
import { ArrowLeft, MessageSquare } from 'lucide-react'

import { api, ApiError } from '@/lib/api'
import { getToken, setStoredUser } from '@/lib/auth'
import { OtpInput } from '@/components/auth/otp-input'
import { NearConnectLogo } from '@/components/auth/near-connect-logo'

const RESEND_SECONDS = 60

export default function VerifyOtpPage() {
  const router = useRouter()
  const [otp, setOtp] = React.useState('')
  const [error, setError] = React.useState('')
  const [loading, setLoading] = React.useState(false)
  const [resending, setResending] = React.useState(false)
  const [countdown, setCountdown] = React.useState(RESEND_SECONDS)

  React.useEffect(() => {
    if (!getToken()) router.replace('/auth/sign-in')
  }, [router])

  // Countdown timer
  React.useEffect(() => {
    if (countdown <= 0) return
    const t = setTimeout(() => setCountdown((c) => c - 1), 1000)
    return () => clearTimeout(t)
  }, [countdown])

  const formatted = String(Math.floor(countdown / 60)).padStart(2, '0') +
    ':' +
    String(countdown % 60).padStart(2, '0')

  async function handleVerify() {
    if (otp.replace(/\D/g, '').length !== 6) {
      setError('Please enter the complete 6-digit code.')
      return
    }
    setError('')
    setLoading(true)
    try {
      await api.verifyOtp({ code: otp.replace(/\s/g, '') })
      // Refresh user data
      const meRes = await api.me()
      setStoredUser(meRes.data)
      router.push('/auth/account-created')
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message)
      } else {
        setError('Something went wrong. Please try again.')
      }
    } finally {
      setLoading(false)
    }
  }

  async function handleResend() {
    setError('')
    setResending(true)
    try {
      // Re-send OTP using stored phone — backend resends if OTP exists
      // User needs to go back to phone page if they want to change number
      router.push('/auth/phone')
    } catch {
      setError('Failed to resend code. Please try again.')
    } finally {
      setResending(false)
    }
  }

  return (
    <div className="flex min-h-screen flex-col bg-[#F8F9FF]">
      {/* Header */}
      <header className="flex items-center justify-between border-b border-[#E2E8F0] bg-white px-4 py-3 sm:px-6">
        <button
          onClick={() => router.back()}
          className="flex size-9 items-center justify-center rounded-full text-[#464554] transition-colors hover:bg-[#F8F9FF]"
          aria-label="Go back"
        >
          <ArrowLeft className="size-5" />
        </button>
        <NearConnectLogo size="sm" />
        <div className="w-9" />
      </header>

      {/* Content */}
      <main className="flex flex-1 items-center justify-center px-4 py-10 sm:px-6">
        <div className="w-full max-w-md">
          {/* Icon + heading */}
          <div className="mb-8 flex flex-col items-center gap-4 text-center">
            <div className="flex size-16 items-center justify-center rounded-2xl bg-[#4648D4]/10">
              <MessageSquare className="size-8 text-[#4648D4]" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-[#0B1C30]">OTP Verification</h1>
              <p className="mt-1 text-sm text-[#94A3B8]">
                Enter the 6-digit code we sent to your phone.
              </p>
            </div>
          </div>

          {/* OTP input */}
          <div className="flex flex-col items-center gap-6">
            <OtpInput value={otp} onChange={setOtp} disabled={loading} error={error} />

            {/* Resend timer */}
            <div className="text-center">
              {countdown > 0 ? (
                <p className="text-sm text-[#94A3B8]">
                  Resend code in{' '}
                  <span className="font-semibold text-[#0B1C30]">{formatted}</span>
                </p>
              ) : (
                <button
                  type="button"
                  onClick={handleResend}
                  disabled={resending}
                  className="text-sm font-semibold text-[#4648D4] hover:underline disabled:opacity-60"
                >
                  {resending ? 'Resending...' : 'Resend Code'}
                </button>
              )}
            </div>

            <button
              type="button"
              onClick={handleVerify}
              disabled={loading || otp.replace(/\D/g, '').length < 6}
              className="w-full rounded-lg bg-[#4648D4] py-3 text-sm font-semibold text-white shadow-sm shadow-[#4648D4]/30 transition-all hover:bg-[#3335b0] disabled:cursor-not-allowed disabled:opacity-60 active:scale-[0.98]"
            >
              {loading ? (
                <span className="flex items-center justify-center gap-2">
                  <LoadingSpinner />
                  Verifying...
                </span>
              ) : (
                'Verify'
              )}
            </button>
          </div>
        </div>
      </main>
    </div>
  )
}

function LoadingSpinner() {
  return (
    <svg className="size-4 animate-spin" viewBox="0 0 24 24" fill="none">
      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
    </svg>
  )
}
