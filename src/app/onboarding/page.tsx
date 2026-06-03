'use client'

import * as React from 'react'
import { useRouter } from 'next/navigation'
import { api, ApiError } from '@/lib/api'
import { getToken } from '@/lib/auth'

const STEP_RESUME_ROUTES: Record<number, string> = {
  2: '/onboarding/avatar',
  3: '/onboarding/interests',
  4: '/onboarding/location',
  5: '/onboarding/username',
  6: '/onboarding/complete',
}

const FEATURES = [
  {
    icon: '🎭',
    title: 'Choose avatar',
    desc: 'Personalize how you appear to others in the network.',
  },
  {
    icon: '✨',
    title: 'Pick interests',
    desc: "We'll show you content and people based on what you love.",
  },
  {
    icon: '📍',
    title: 'Share location',
    desc: "Discover what's happening in your immediate neighborhood.",
  },
]

export default function OnboardingWelcomePage() {
  const router = useRouter()
  const [checking, setChecking] = React.useState(true)

  React.useEffect(() => {
    if (!getToken()) {
      router.replace('/auth/welcome')
      return
    }

    api
      .onboardingStatus()
      .then((res) => {
        const { isOnboardingComplete, onboardingStep } = res.data

        if (isOnboardingComplete) {
          router.replace('/dashboard')
          return
        }

        const resumeRoute = STEP_RESUME_ROUTES[onboardingStep]
        if (resumeRoute) {
          router.replace(resumeRoute)
          return
        }

        setChecking(false)
      })
      .catch((err) => {
        if (err instanceof ApiError && err.statusCode === 401) {
          router.replace('/auth/sign-in')
          return
        }
        setChecking(false)
      })
  }, [router])

  if (checking) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#FCF8FF]">
        <svg className="size-6 animate-spin text-[#4648D4]" viewBox="0 0 24 24" fill="none">
          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
        </svg>
      </div>
    )
  }

  return (
    <div className="flex min-h-screen flex-col bg-[#FCF8FF]">
      {/* Decorative blobs */}
      <div className="pointer-events-none fixed -top-32 left-1/2 -translate-x-1/2 size-[500px] rounded-full bg-[#4648D4] opacity-[0.04] blur-3xl" />

      {/* Header */}
      <header className="flex h-14 items-center justify-center border-b border-[#E9E6F3] bg-white px-4">
        <div className="flex items-center gap-2">
          <div className="flex size-7 items-center justify-center rounded-lg bg-[#4648D4] text-xs font-bold text-white">
            hub
          </div>
          <span className="text-base font-semibold text-[#4648D4]">NearConnect</span>
        </div>
      </header>

      {/* Progress bar — 14% for step 1 */}
      <div className="h-1 w-full bg-[#E9E6F3]">
        <div className="h-full bg-[#4648D4]" style={{ width: '14%' }} />
      </div>

      {/* Content */}
      <div className="flex flex-1 flex-col items-center justify-center px-4 py-12 sm:px-6">
        <div className="w-full max-w-sm">
          {/* Heading */}
          <div className="mb-10 flex flex-col gap-3 text-center">
            <h1 className="text-3xl font-bold text-[#111827] sm:text-4xl">
              Welcome to NearConnect
            </h1>
            <p className="text-base leading-relaxed text-[#464554]">
              Join a community of professionals and neighbors. Let&apos;s get your profile ready in
              just a few steps.
            </p>
          </div>

          {/* Feature cards */}
          <div className="mb-10 flex flex-col gap-3">
            {FEATURES.map((f) => (
              <div
                key={f.title}
                className="flex items-start gap-4 rounded-xl border border-[#E4E1ED] bg-white p-5 shadow-[0_1px_2px_rgba(0,0,0,0.05)]"
              >
                <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-[#4648D4]/10 text-xl">
                  {f.icon}
                </div>
                <div className="flex flex-col gap-0.5">
                  <p className="text-sm font-semibold text-[#111827]">{f.title}</p>
                  <p className="text-sm leading-snug text-[#464554]">{f.desc}</p>
                </div>
              </div>
            ))}
          </div>

          {/* CTA */}
          <div className="flex flex-col gap-3">
            <button
              onClick={() => router.push('/onboarding/basic-info')}
              className="flex w-full items-center justify-center gap-2 rounded-full bg-[#4648D4] py-4 text-sm font-semibold text-white shadow-lg shadow-[#4648D4]/30 transition-all hover:bg-[#3335b0] active:scale-[0.98]"
            >
              Get Started
              <svg className="size-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
              </svg>
            </button>
            <p className="text-center text-xs text-[#767586]">
              By continuing, you agree to our{' '}
              <span className="font-medium text-[#4648D4]">Terms</span> and{' '}
              <span className="font-medium text-[#4648D4]">Privacy Policy</span>.
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}
