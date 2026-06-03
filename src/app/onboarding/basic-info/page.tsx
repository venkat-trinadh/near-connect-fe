'use client'

import * as React from 'react'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'
import { api, ApiError } from '@/lib/api'
import { getToken } from '@/lib/auth'
import { OnboardingShell } from '@/components/onboarding/onboarding-shell'

type Gender = 'MALE' | 'FEMALE' | 'PREFER_NOT_TO_SAY'

const GENDERS: { value: Gender; label: string; emoji: string }[] = [
  { value: 'MALE', label: 'Male', emoji: '👨' },
  { value: 'FEMALE', label: 'Female', emoji: '👩' },
  { value: 'PREFER_NOT_TO_SAY', label: 'Other', emoji: '🧑' },
]

const MAX_NAME = 40
const MAX_BIO = 150

export default function BasicInfoPage() {
  const router = useRouter()

  const [displayName, setDisplayName] = React.useState('')
  const [bio, setBio] = React.useState('')
  const [gender, setGender] = React.useState<Gender | null>(null)
  const [genderVisible, setGenderVisible] = React.useState(true)
  const [nameTyped, setNameTyped] = React.useState(false)
  const [bioTyped, setBioTyped] = React.useState(false)
  const [loading, setLoading] = React.useState(false)
  const [prefilling, setPrefilling] = React.useState(true)

  // Pre-fill from backend if user is resuming
  React.useEffect(() => {
    if (!getToken()) {
      router.replace('/auth/welcome')
      return
    }
    api
      .onboardingStatus()
      .then((res) => {
        const d = res.data
        if (d.displayName) setDisplayName(d.displayName)
        if (d.bio) setBio(d.bio)
        if (d.gender) setGender(d.gender)
        setGenderVisible(d.genderVisible)
      })
      .catch(() => {})
      .finally(() => setPrefilling(false))
  }, [router])

  const canContinue = displayName.trim().length > 0 && gender !== null

  const namePercent = (displayName.length / MAX_NAME) * 100
  const bioPercent = (bio.length / MAX_BIO) * 100
  const nameCountColor =
    namePercent >= 100
      ? 'text-red-500'
      : namePercent >= 90
        ? 'text-amber-500'
        : 'text-[#767586]'
  const bioCountColor =
    bioPercent >= 100
      ? 'text-red-500'
      : bioPercent >= 90
        ? 'text-amber-500'
        : 'text-[#767586]'

  async function handleContinue() {
    if (!canContinue) return
    setLoading(true)
    try {
      await api.saveBasicInfo({
        displayName: displayName.trim(),
        bio: bio.trim() || undefined,
        gender: gender!,
        genderVisible,
      })
      router.push('/onboarding/avatar')
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : 'Something went wrong. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  if (prefilling) {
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
    <OnboardingShell step={2} onBack={() => router.push('/onboarding')}>
      <div className="mx-auto w-full max-w-lg px-4 py-8 sm:px-6">
        {/* Heading */}
        <div className="mb-8 flex flex-col gap-2 text-center">
          <h1 className="text-2xl font-bold text-[#111827] sm:text-3xl">Tell us about yourself</h1>
          <p className="text-base text-[#464554]">
            Help others in the community get to know you better with a few basic details.
          </p>
        </div>

        <div className="flex flex-col gap-6">
          {/* Display Name */}
          <div className="flex flex-col gap-1.5">
            <div className="flex items-center justify-between">
              <label className="text-sm font-semibold text-[#111827]">
                Display Name <span className="text-[#4648D4]">*</span>
              </label>
              <span className="text-xs text-[#767586]">Required</span>
            </div>
            <div className="relative">
              <input
                value={displayName}
                onChange={(e) => {
                  setDisplayName(e.target.value.slice(0, MAX_NAME))
                  setNameTyped(true)
                }}
                placeholder="How should we call you?"
                className="w-full rounded-xl border border-[#C7C4D7] bg-white px-4 py-3 text-sm text-[#111827] placeholder:text-[#6B7280] outline-none transition-all focus:border-[#4648D4] focus:ring-2 focus:ring-[#4648D4]/20"
              />
            </div>
            {nameTyped && (
              <p className={`text-right text-xs ${nameCountColor}`}>
                {displayName.length}/{MAX_NAME}
              </p>
            )}
          </div>

          {/* Bio */}
          <div className="flex flex-col gap-1.5">
            <div className="flex items-center justify-between">
              <label className="text-sm font-semibold text-[#111827]">Short Bio</label>
              <span className="text-xs text-[#464554]">Optional</span>
            </div>
            <textarea
              value={bio}
              onChange={(e) => {
                setBio(e.target.value.slice(0, MAX_BIO))
                setBioTyped(true)
              }}
              placeholder="Share a little bit about your interests or what brings you here..."
              rows={3}
              className="w-full resize-none rounded-xl border border-[#C7C4D7] bg-white px-4 py-3 text-sm text-[#111827] placeholder:text-[#6B7280] outline-none transition-all focus:border-[#4648D4] focus:ring-2 focus:ring-[#4648D4]/20"
            />
            {bioTyped && (
              <p className={`text-right text-xs ${bioCountColor}`}>
                {bio.length}/{MAX_BIO}
              </p>
            )}
          </div>

          {/* Gender */}
          <div className="flex flex-col gap-3">
            <label className="text-sm font-semibold text-[#111827]">Gender</label>
            <div className="grid grid-cols-3 gap-3">
              {GENDERS.map((g) => (
                <button
                  key={g.value}
                  onClick={() => setGender(g.value)}
                  className={[
                    'flex flex-col items-center gap-2 rounded-xl border-2 py-5 transition-all active:scale-95',
                    gender === g.value
                      ? 'border-[#4648D4] bg-[#4648D4]/5'
                      : 'border-[#C7C4D7] bg-white hover:border-[#4648D4]/40 hover:bg-[#FCF8FF]',
                  ].join(' ')}
                >
                  <span className="text-2xl">{g.emoji}</span>
                  <span
                    className={`text-sm font-semibold ${gender === g.value ? 'text-[#4648D4]' : 'text-[#464554]'}`}
                  >
                    {g.label}
                  </span>
                </button>
              ))}
            </div>
          </div>

          {/* Gender visibility toggle */}
          <div className="flex items-center justify-between rounded-xl bg-[#EFECF8] px-5 py-4">
            <div className="flex flex-col gap-0.5">
              <p className="text-sm font-semibold text-[#111827]">Show my gender on profile</p>
              <p className="text-xs text-[#464554]">Publicly visible to other community members</p>
            </div>
            <button
              onClick={() => setGenderVisible((v) => !v)}
              className={[
                'relative inline-flex h-7 w-12 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 focus:outline-none',
                genderVisible ? 'bg-[#4648D4]' : 'bg-[#C7C4D7]',
              ].join(' ')}
              role="switch"
              aria-checked={genderVisible}
            >
              <span
                className={[
                  'pointer-events-none inline-block size-6 rounded-full bg-white shadow-lg transition-transform duration-200',
                  genderVisible ? 'translate-x-5' : 'translate-x-0',
                ].join(' ')}
              />
            </button>
          </div>

          {/* Continue button */}
          <button
            onClick={handleContinue}
            disabled={!canContinue || loading}
            className="mt-2 flex w-full items-center justify-center gap-2 rounded-xl bg-[#4648D4] py-4 text-sm font-semibold text-white shadow-sm transition-all hover:bg-[#3335b0] disabled:cursor-not-allowed disabled:opacity-50 active:scale-[0.98]"
          >
            {loading ? (
              <>
                <LoadingSpinner />
                Saving...
              </>
            ) : (
              'Continue to Step 3'
            )}
          </button>
        </div>
      </div>
    </OnboardingShell>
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
