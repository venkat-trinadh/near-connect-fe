'use client'

import * as React from 'react'
import { ArrowLeft } from 'lucide-react'
import { NearConnectLogo } from '@/components/auth/near-connect-logo'

interface OnboardingShellProps {
  step: number
  totalSteps?: number
  showBack?: boolean
  onBack?: () => void
  children: React.ReactNode
}

export function OnboardingShell({
  step,
  totalSteps = 7,
  showBack = true,
  onBack,
  children,
}: OnboardingShellProps) {
  const progress = Math.round((step / totalSteps) * 100)

  return (
    <div className="flex min-h-screen flex-col bg-[#FCF8FF]">
      {/* Sticky header */}
      <header className="sticky top-0 z-20 bg-white shadow-[0_1px_2px_rgba(0,0,0,0.05)]">
        <div className="flex h-14 items-center justify-between px-4 sm:px-6">
          {showBack ? (
            <button
              onClick={onBack}
              className="flex size-9 items-center justify-center rounded-full text-[#464554] transition-colors hover:bg-[#F8F9FF] active:scale-95"
              aria-label="Go back"
            >
              <ArrowLeft className="size-5" />
            </button>
          ) : (
            <div className="w-9" />
          )}
          <NearConnectLogo size="sm" />
          <div className="flex items-center justify-end">
            <span className="rounded-full bg-[#EFECF8] px-3 py-1 text-xs font-semibold text-[#464554]">
              Step {step}/{totalSteps}
            </span>
          </div>
        </div>
        {/* Progress bar */}
        <div className="h-1 w-full bg-[#E9E6F3]">
          <div
            className="h-full bg-[#4648D4] transition-all duration-500 ease-out"
            style={{ width: `${progress}%` }}
          />
        </div>
      </header>

      <main className="flex flex-1 flex-col">{children}</main>
    </div>
  )
}
