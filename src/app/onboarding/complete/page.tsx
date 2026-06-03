'use client'

import * as React from 'react'
import { useRouter } from 'next/navigation'
import { MapPin, ArrowRight } from 'lucide-react'
import { toast } from 'sonner'
import { api, ApiError, type OnboardingStatus } from '@/lib/api'
import { getToken } from '@/lib/auth'
import { NearConnectLogo } from '@/components/auth/near-connect-logo'

const BG_COLORS: Record<string, string> = {
  male_01: '#E0E7FF', male_02: '#FEE2E2', male_03: '#D1FAE5', male_04: '#FEF3C7',
  male_05: '#E0F2FE', male_06: '#F3E8FF', male_07: '#FCE7F3', male_08: '#ECFDF5',
  female_01: '#FEE2E2', female_02: '#F3E8FF', female_03: '#D1FAE5', female_04: '#FEF3C7',
}
const BG_EMOJIS: Record<string, string> = {
  male_01: '😊', male_02: '🧑', male_03: '👨', male_04: '👦', male_05: '🤓', male_06: '😎',
  male_07: '🤗', male_08: '😄', female_01: '😊', female_02: '🧑', female_03: '👩',
}

function getAvatarStyle(avatarId: string | null): { bg: string; emoji: string } {
  if (!avatarId || avatarId === 'default') return { bg: '#EFECF8', emoji: '🧑' }
  return {
    bg: BG_COLORS[avatarId] ?? '#EFECF8',
    emoji: BG_EMOJIS[avatarId] ?? (avatarId.startsWith('male') ? '👨' : '👩'),
  }
}

export default function CompletePage() {
  const router = useRouter()

  const [profile, setProfile] = React.useState<OnboardingStatus | null>(null)
  const [count, setCount] = React.useState(0)
  const [loading, setLoading] = React.useState(false)

  React.useEffect(() => {
    if (!getToken()) {
      router.replace('/auth/welcome')
      return
    }
    api
      .onboardingStatus()
      .then((res) => setProfile(res.data))
      .catch(() => {})
  }, [router])

  // Count-up animation: 0 → 10000 over 800ms
  React.useEffect(() => {
    const duration = 800
    const steps = 60
    const increment = 10000 / steps
    let current = 0
    const interval = setInterval(() => {
      current += increment
      if (current >= 10000) {
        setCount(10000)
        clearInterval(interval)
      } else {
        setCount(Math.floor(current))
      }
    }, duration / steps)
    return () => clearInterval(interval)
  }, [])

  async function handleComplete() {
    setLoading(true)
    try {
      await api.completeOnboarding()
      router.push('/dashboard')
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : 'Something went wrong. Please try again.')
      setLoading(false)
    }
  }

  const avatar = getAvatarStyle(profile?.avatarId ?? null)
  const topInterests = (profile?.interests ?? []).slice(0, 4)

  return (
    <div className="flex min-h-screen flex-col bg-[#FCF8FF]">
      {/* Decorative blobs */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute -right-32 -top-32 size-[400px] rounded-full bg-[#4648D4] opacity-[0.05] blur-3xl" />
        <div className="absolute -bottom-32 -left-32 size-[400px] rounded-full bg-emerald-400 opacity-[0.04] blur-3xl" />
      </div>

      {/* Header — no back button on step 7 */}
      <header className="relative z-10 flex h-14 items-center justify-between border-b border-[#E9E6F3] bg-white px-4 sm:px-6">
        <div className="w-9" />
        <NearConnectLogo size="sm" />
        <span className="rounded-full bg-[#EFECF8] px-3 py-1 text-xs font-semibold text-[#464554]">
          Step 7/7
        </span>
      </header>
      {/* Full progress bar */}
      <div className="relative z-10 h-1 w-full bg-[#4648D4]" />

      <div className="relative z-10 mx-auto flex w-full max-w-lg flex-1 flex-col items-center justify-center px-4 py-12 sm:px-6">
        {/* Celebration header */}
        <div className="mb-8 flex flex-col items-center gap-4 text-center">
          <div className="flex size-20 items-center justify-center rounded-full bg-emerald-100">
            <span className="text-4xl">🎉</span>
          </div>
          <div>
            <h1 className="text-3xl font-bold text-[#1B1B23] sm:text-4xl">You&apos;re All Set!</h1>
            <p className="mt-2 text-base text-[#464554]">
              Your profile is ready. Let&apos;s start building connections.
            </p>
          </div>
          {/* Community count */}
          <div className="flex items-center gap-2 rounded-full border border-[#4648D4]/20 bg-white px-5 py-2 shadow-sm">
            <span className="size-2 animate-pulse rounded-full bg-emerald-400" />
            <span className="text-sm text-[#464554]">
              Join{' '}
              <span className="font-bold text-[#4648D4]">
                {count >= 10000 ? '10,000+' : count.toLocaleString()}
              </span>{' '}
              professionals already connected
            </span>
          </div>
        </div>

        {/* Profile summary card */}
        <div className="mb-8 w-full overflow-hidden rounded-2xl border border-[#C7C4D7] bg-white shadow-sm">
          {/* Card gradient header */}
          <div className="h-20 bg-gradient-to-r from-[#4648D4] to-[#6063EE]" />

          <div className="-mt-10 flex flex-col gap-5 px-6 pb-6 pt-0">
            {/* Avatar */}
            <div className="flex justify-center">
              <div
                className="flex size-20 items-center justify-center rounded-full border-4 border-white text-4xl shadow-lg"
                style={{ background: avatar.bg }}
              >
                {avatar.emoji}
              </div>
            </div>

            {/* Name / username / location */}
            <div className="flex flex-col items-center gap-1 text-center">
              <p className="text-xl font-semibold text-[#1B1B23]">
                {profile?.displayName ?? '—'}
              </p>
              <p className="text-sm text-[#464554]">@{profile?.username ?? '—'}</p>
              {(profile?.locationGranted && profile?.locationArea) ? (
                <div className="flex items-center gap-1 text-xs text-[#464554]">
                  <MapPin className="size-3" />
                  {profile.locationArea}
                </div>
              ) : (
                <p className="text-xs text-[#767586]">(Location not enabled)</p>
              )}
            </div>

            {/* Top interests */}
            {topInterests.length > 0 && (
              <div className="flex flex-col gap-2">
                <p className="text-center text-xs font-semibold uppercase tracking-widest text-[#767586]">
                  Top Interests
                </p>
                <div className="flex flex-wrap justify-center gap-2">
                  {topInterests.map((interest) => (
                    <span
                      key={interest}
                      className="rounded-full bg-[#F5F2FE] px-3 py-1 text-xs font-semibold text-[#4648D4]"
                    >
                      {interest}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Action buttons */}
        <div className="flex w-full flex-col gap-3">
          <button
            onClick={handleComplete}
            disabled={loading}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#4648D4] py-4 text-base font-semibold text-white shadow-sm transition-all hover:bg-[#3335b0] disabled:cursor-not-allowed disabled:opacity-60 active:scale-[0.98]"
          >
            {loading ? (
              <>
                <LoadingSpinner />
                Taking you in...
              </>
            ) : (
              <>
                Start discovering people
                <ArrowRight className="size-4" />
              </>
            )}
          </button>
          <button
            onClick={() => router.push('/onboarding/basic-info')}
            className="py-3 text-sm font-semibold text-[#4648D4] hover:underline"
          >
            Edit my profile summary
          </button>
        </div>
      </div>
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
