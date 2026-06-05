'use client'

import * as React from 'react'
import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import { CheckCircle2, XCircle } from 'lucide-react'
import { NearConnectLogo } from '@/components/auth/near-connect-logo'

type Status = 'loading' | 'success' | 'error'

function VerifyEmailContent() {
  const searchParams = useSearchParams()
  const token = searchParams.get('token') ?? ''
  const [status, setStatus] = React.useState<Status>('loading')
  const [message, setMessage] = React.useState('')

  React.useEffect(() => {
    if (!token) {
      setStatus('error')
      setMessage('Verification link is invalid or has expired.')
      return
    }

    fetch(
      `${process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3000/api/v1'}/auth/verify-email?token=${token}`,
    )
      .then((r) => r.json())
      .then((json) => {
        if (json.success) {
          setStatus('success')
          setMessage(json.message)
        } else {
          setStatus('error')
          setMessage(json.message)
        }
      })
      .catch(() => {
        setStatus('error')
        setMessage('Something went wrong. Please try again.')
      })
  }, [token])

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#F8F9FF] px-4 py-10">
      <div className="flex w-full max-w-md flex-col items-center gap-8 text-center">
        <NearConnectLogo />

        {status === 'loading' && (
          <>
            <svg className="size-10 animate-spin text-[#4648D4]" viewBox="0 0 24 24" fill="none">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
            </svg>
            <p className="text-sm text-[#94A3B8]">Verifying your email...</p>
          </>
        )}

        {status === 'success' && (
          <>
            <div className="flex size-20 items-center justify-center rounded-full bg-emerald-50">
              <CheckCircle2 className="size-10 text-emerald-500" strokeWidth={1.5} />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-[#0B1C30]">Email Verified!</h1>
              <p className="mt-2 text-sm text-[#94A3B8]">{message}</p>
            </div>
            <Link
              href="/auth/sign-in"
              className="flex w-full items-center justify-center rounded-lg bg-[#4648D4] py-3 text-sm font-semibold text-white shadow-sm shadow-[#4648D4]/30 transition-all hover:bg-[#3335b0]"
            >
              Continue to Sign In
            </Link>
          </>
        )}

        {status === 'error' && (
          <>
            <div className="flex size-20 items-center justify-center rounded-full bg-red-50">
              <XCircle className="size-10 text-red-500" strokeWidth={1.5} />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-[#0B1C30]">Verification Failed</h1>
              <p className="mt-2 text-sm text-[#94A3B8]">{message}</p>
            </div>
            <div className="flex w-full flex-col gap-3">
              <Link
                href="/auth/sign-in"
                className="flex items-center justify-center rounded-lg bg-[#4648D4] py-3 text-sm font-semibold text-white shadow-sm shadow-[#4648D4]/30 transition-all hover:bg-[#3335b0]"
              >
                Back to Sign In
              </Link>
            </div>
          </>
        )}
      </div>
    </div>
  )
}

export default function VerifyEmailPage() {
  return (
    <React.Suspense fallback={<div className="flex min-h-screen items-center justify-center bg-[#F8F9FF]" />}>
      <VerifyEmailContent />
    </React.Suspense>
  )
}
