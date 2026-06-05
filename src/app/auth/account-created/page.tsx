'use client'

import * as React from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { CheckCircle, Settings } from 'lucide-react'

import { getStoredUser, getToken } from '@/lib/auth'
import { NearConnectLogo } from '@/components/auth/near-connect-logo'

export default function AccountCreatedPage() {
  const router = useRouter()
  const user = getStoredUser()

  React.useEffect(() => {
    if (!getToken()) router.replace('/auth/sign-in')
  }, [router])

  const initials = user?.fullName
    ?.split(' ')
    .map((n) => n[0])
    .join('')
    .toUpperCase()
    .slice(0, 2) ?? '?'

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#F8F9FF] px-4 py-10">
      {/* Confetti-like decoration */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        {[...Array(8)].map((_, i) => (
          <div
            key={i}
            className="absolute size-2 rounded-full bg-[#4648D4] opacity-20"
            style={{
              top: `${10 + i * 10}%`,
              left: `${5 + i * 12}%`,
              transform: `rotate(${i * 45}deg)`,
            }}
          />
        ))}
      </div>

      <div className="relative flex w-full max-w-md flex-col items-center gap-8">
        {/* Header logo */}
        <NearConnectLogo />

        {/* Success icon */}
        <div className="relative">
          <div className="flex size-24 items-center justify-center rounded-full bg-emerald-50">
            <CheckCircle className="size-12 text-emerald-500" strokeWidth={1.5} />
          </div>
          <div className="absolute -right-1 -top-1 flex size-6 items-center justify-center rounded-full bg-[#4648D4]">
            <span className="text-[10px] font-bold text-white">✓</span>
          </div>
        </div>

        {/* Heading */}
        <div className="text-center">
          <h1 className="text-2xl font-bold text-[#0B1C30]">Account Created!</h1>
          <p className="mt-2 text-sm text-[#94A3B8]">
            Welcome to NearConnect. Your profile is ready.
          </p>
        </div>

        {/* Profile card */}
        <div className="w-full rounded-2xl border border-[#E2E8F0] bg-white p-6 shadow-sm">
          <div className="flex items-center gap-4">
            <div className="flex size-14 shrink-0 items-center justify-center rounded-full bg-[#4648D4] text-lg font-bold text-white">
              {initials}
            </div>
            <div className="flex flex-col gap-1">
              <div className="flex items-center gap-2">
                <p className="font-semibold text-[#0B1C30]">{user?.fullName ?? 'Your Name'}</p>
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-600">
                  <span className="size-1.5 rounded-full bg-emerald-500" />
                  VERIFIED
                </span>
              </div>
              <p className="text-sm text-[#94A3B8]">{user?.email ?? ''}</p>
            </div>
          </div>

          <div className="mt-4 border-t border-[#E2E8F0] pt-4">
            <div className="flex items-center gap-3 text-sm text-[#94A3B8]">
              <span className="flex size-6 items-center justify-center rounded-full bg-emerald-50 text-emerald-500 text-xs">✓</span>
              Email verified
            </div>
          </div>
        </div>

        {/* CTAs */}
        <div className="flex w-full flex-col gap-3">
          <Link
            href="/onboarding"
            className="flex items-center justify-center rounded-lg bg-[#4648D4] py-3 text-sm font-semibold text-white shadow-sm shadow-[#4648D4]/30 transition-all hover:bg-[#3335b0] active:scale-[0.98]"
          >
            Set Up Your Profile
          </Link>
          <Link
            href="/settings/preferences"
            className="flex items-center justify-center gap-2 rounded-lg border border-[#E2E8F0] bg-white py-3 text-sm font-semibold text-[#464554] transition-all hover:bg-[#F8F9FF] active:scale-[0.98]"
          >
            <Settings className="size-4" />
            Set up your preferences
          </Link>
        </div>
      </div>
    </div>
  )
}
