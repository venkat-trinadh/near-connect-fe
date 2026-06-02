'use client'

import * as React from 'react'
import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import { Mail, ArrowLeft } from 'lucide-react'

import { api } from '@/lib/api'
import { NearConnectLogo } from '@/components/auth/near-connect-logo'

export default function CheckEmailPage() {
  const searchParams = useSearchParams()
  const email = searchParams.get('email') ?? ''
  const [resent, setResent] = React.useState(false)
  const [resending, setResending] = React.useState(false)

  async function handleResend() {
    if (!email || resending) return
    setResending(true)
    try {
      await api.resendVerification({ email })
      setResent(true)
    } finally {
      setResending(false)
    }
  }

  function handleOpenEmail() {
    // Attempt to open default mail client
    window.location.href = 'mailto:'
  }

  return (
    <div className="flex min-h-screen flex-col bg-[#F8F9FF]">
      {/* Header */}
      <header className="flex items-center justify-between border-b border-[#E2E8F0] bg-white px-4 py-3 sm:px-6">
        <Link
          href="/auth/forgot-password"
          className="flex size-9 items-center justify-center rounded-full text-[#464554] transition-colors hover:bg-[#F8F9FF]"
          aria-label="Go back"
        >
          <ArrowLeft className="size-5" />
        </Link>
        <NearConnectLogo size="sm" />
        <div className="w-9" />
      </header>

      {/* Content */}
      <main className="flex flex-1 items-center justify-center px-4 py-10 sm:px-6">
        <div className="flex w-full max-w-md flex-col items-center gap-6 text-center">
          {/* Icon */}
          <div className="flex size-20 items-center justify-center rounded-2xl bg-[#4648D4]/10">
            <Mail className="size-10 text-[#4648D4]" />
          </div>

          {/* Heading */}
          <div>
            <h1 className="text-2xl font-bold text-[#0B1C30]">Check Your Email</h1>
            <p className="mt-2 text-sm text-[#94A3B8]">
              We&apos;ve sent password reset instructions to your email.
            </p>
          </div>

          {/* Info card */}
          <div className="w-full rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-sm">
            <div className="flex items-center gap-3">
              <div className="flex size-10 shrink-0 items-center justify-center rounded-full bg-emerald-50">
                <Mail className="size-5 text-emerald-500" />
              </div>
              <div className="text-left">
                <p className="text-sm font-semibold text-[#0B1C30]">Link Sent Successfully</p>
                {email && (
                  <p className="text-xs text-[#94A3B8]">To: {email}</p>
                )}
              </div>
            </div>
            <div className="mt-4 rounded-lg bg-[#F8F9FF] px-3 py-2 text-xs leading-relaxed text-[#94A3B8]">
              If you don&apos;t see it, check your spam or junk folder. The link expires in 60 minutes.
            </div>
          </div>

          {/* CTA */}
          <div className="flex w-full flex-col gap-3">
            <button
              type="button"
              onClick={handleOpenEmail}
              className="flex items-center justify-center gap-2 rounded-lg bg-[#4648D4] py-3 text-sm font-semibold text-white shadow-sm shadow-[#4648D4]/30 transition-all hover:bg-[#3335b0] active:scale-[0.98]"
            >
              <Mail className="size-4" />
              Open Email App
            </button>

            {resent ? (
              <p className="text-sm text-emerald-600 font-medium">
                ✓ Resent successfully
              </p>
            ) : (
              <button
                type="button"
                onClick={handleResend}
                disabled={resending || !email}
                className="text-sm font-medium text-[#4648D4] hover:underline disabled:cursor-not-allowed disabled:opacity-60"
              >
                {resending ? 'Resending...' : 'Resend link'}
              </button>
            )}
          </div>

          <Link
            href="/auth/sign-in"
            className="text-sm text-[#94A3B8] hover:text-[#4648D4] hover:underline"
          >
            ← Back to Login
          </Link>
        </div>
      </main>
    </div>
  )
}
