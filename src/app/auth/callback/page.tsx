'use client'

import * as React from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { api, ApiError } from '@/lib/api'
import { setToken, setStoredUser } from '@/lib/auth'

function CallbackContent() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const [error, setError] = React.useState('')

  React.useEffect(() => {
    const token = searchParams.get('token')

    if (!token) {
      setError('Authentication failed. No token received.')
      return
    }

    setToken(token)

    api
      .me()
      .then((res) => {
        setStoredUser(res.data)
        if (!res.data.isPhoneVerified) {
          router.replace('/auth/phone')
        } else {
          router.replace('/')
        }
      })
      .catch((err: ApiError | unknown) => {
        const msg = err instanceof ApiError ? err.message : 'Authentication failed.'
        setError(msg)
      })
  }, [router, searchParams])

  if (error) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 px-4 text-center bg-[#F8F9FF]">
        <div className="rounded-lg bg-red-50 p-6 text-sm text-red-600 max-w-sm">
          <p className="font-semibold">Authentication Error</p>
          <p className="mt-1">{error}</p>
        </div>
        <a href="/auth/sign-in" className="text-sm text-[#4648D4] hover:underline">
          Back to Sign In
        </a>
      </div>
    )
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-[#F8F9FF]">
      <div className="flex size-10 items-center justify-center rounded-lg bg-[#4648D4] text-sm font-bold text-white">
        hub
      </div>
      <div className="flex flex-col items-center gap-2">
        <svg className="size-6 animate-spin text-[#4648D4]" viewBox="0 0 24 24" fill="none">
          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
        </svg>
        <p className="text-sm text-[#94A3B8]">Completing sign in...</p>
      </div>
    </div>
  )
}

export default function AuthCallbackPage() {
  return (
    <React.Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[#F8F9FF]">
          <svg className="size-6 animate-spin text-[#4648D4]" viewBox="0 0 24 24" fill="none">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
          </svg>
        </div>
      }
    >
      <CallbackContent />
    </React.Suspense>
  )
}
