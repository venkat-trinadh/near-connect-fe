'use client'

import * as React from 'react'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'
import { api, ApiError } from '@/lib/api'
import { getToken } from '@/lib/auth'
import { OnboardingShell } from '@/components/onboarding/onboarding-shell'

type GenderTab = 'male' | 'female'

const BG_COLORS = [
  '#E0E7FF', '#FEE2E2', '#D1FAE5', '#FEF3C7', '#E0F2FE',
  '#F3E8FF', '#FCE7F3', '#ECFDF5', '#FFF7ED', '#EDE9FE',
  '#FDF2F8', '#F0FDF4', '#FFFBEB', '#EFF6FF', '#FEF9C3',
  '#F1F5F9', '#F7FEE7', '#FFF1F2', '#F0F9FF', '#FEFCE8',
  '#F5F0FF',
]

const MALE_EMOJIS = [
  '😊','🧑','👨','👦','🧔','🤓','😎','🤗','😄','🙃',
  '👨‍💼','👨‍💻','👨‍🎨','👨‍🔬','👨‍🏫','👨‍🚀','🧑‍💻','🧑‍🎨','👨‍🍳','🧑‍🚀','👨‍🎤',
]

const FEMALE_EMOJIS = [
  '😊','🧑','👩','👧','💁','🤓','😎','🤗','😄','🙃',
  '👩‍💼','👩‍💻','👩‍🎨','👩‍🔬','👩‍🏫','👩‍🚀','🧑‍💻','🧑‍🎨','👩‍🍳','🧑‍🚀','👩‍🎤',
]

const MALE_AVATARS = Array.from({ length: 21 }, (_, i) => ({
  id: `male_${String(i + 1).padStart(2, '0')}`,
  bg: BG_COLORS[i],
  emoji: MALE_EMOJIS[i],
}))

const FEMALE_AVATARS = Array.from({ length: 21 }, (_, i) => ({
  id: `female_${String(i + 1).padStart(2, '0')}`,
  bg: BG_COLORS[i],
  emoji: FEMALE_EMOJIS[i],
}))

export default function AvatarPage() {
  const router = useRouter()

  const [gender, setGender] = React.useState<'MALE' | 'FEMALE' | 'PREFER_NOT_TO_SAY' | null>(null)
  const [activeTab, setActiveTab] = React.useState<GenderTab>('male')
  const [selectedId, setSelectedId] = React.useState<string>('male_01')
  const [loading, setLoading] = React.useState(false)
  const [prefilling, setPrefilling] = React.useState(true)

  React.useEffect(() => {
    if (!getToken()) {
      router.replace('/auth/welcome')
      return
    }
    api
      .onboardingStatus()
      .then((res) => {
        const d = res.data
        if (d.gender) {
          setGender(d.gender)
          if (d.gender === 'FEMALE') {
            setActiveTab('female')
            setSelectedId(d.avatarId ?? 'female_01')
          } else {
            setActiveTab('male')
            setSelectedId(d.avatarId ?? 'male_01')
          }
        } else {
          if (d.avatarId) setSelectedId(d.avatarId)
        }
      })
      .catch(() => {})
      .finally(() => setPrefilling(false))
  }, [router])

  const displayedAvatars =
    gender === 'FEMALE' || (gender === 'PREFER_NOT_TO_SAY' && activeTab === 'female')
      ? FEMALE_AVATARS
      : MALE_AVATARS

  const selectedAvatar =
    [...MALE_AVATARS, ...FEMALE_AVATARS].find((a) => a.id === selectedId) ?? MALE_AVATARS[0]

  async function handleConfirm(avatarId: string) {
    setLoading(true)
    try {
      await api.saveAvatar({ avatarId })
      router.push('/onboarding/interests')
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : 'Something went wrong. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  async function handleSkip() {
    setLoading(true)
    try {
      await api.saveAvatar({ avatarId: 'default' })
      router.push('/onboarding/interests')
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : 'Something went wrong.')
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
    <OnboardingShell step={3} onBack={() => router.push('/onboarding/basic-info')}>
      <div className="mx-auto w-full max-w-lg px-4 py-8 sm:px-6">
        {/* Heading */}
        <div className="mb-6 flex flex-col gap-2 text-center">
          <h1 className="text-2xl font-bold text-[#111827] sm:text-3xl">Choose your identity</h1>
          <p className="text-base text-[#464554]">
            Pick a character that represents you best in the community.
          </p>
        </div>

        {/* Selected avatar preview */}
        <div className="mb-6 flex flex-col items-center gap-3">
          <div className="relative">
            <div className="absolute -inset-3 rounded-full bg-[#4648D4]/10 blur-xl" />
            <div
              className="relative flex size-28 items-center justify-center rounded-full border-4 border-[#4648D4] text-5xl shadow-xl"
              style={{ background: selectedAvatar.bg }}
            >
              {selectedAvatar.emoji}
            </div>
          </div>
          <span className="rounded-full bg-[#4648D4] px-4 py-1 text-xs font-semibold text-white">
            Ready to Connect
          </span>
        </div>

        {/* Avatar selector card */}
        <div className="rounded-xl border border-[#E4E1ED] bg-white shadow-[0_1px_2px_rgba(0,0,0,0.05)]">
          <div className="flex items-center justify-between border-b border-[#E4E1ED] px-5 py-4">
            <h2 className="text-base font-semibold text-[#1B1B23]">Change avatar</h2>
            <button
              onClick={handleSkip}
              className="text-sm font-medium text-[#4648D4] hover:underline"
            >
              Upload photo
            </button>
          </div>

          {/* Gender tabs — only for PREFER_NOT_TO_SAY */}
          {gender === 'PREFER_NOT_TO_SAY' && (
            <div className="flex gap-2 border-b border-[#E4E1ED] px-5 py-3">
              {(['male', 'female'] as const).map((tab) => (
                <button
                  key={tab}
                  onClick={() => {
                    setActiveTab(tab)
                    setSelectedId(tab === 'male' ? 'male_01' : 'female_01')
                  }}
                  className={[
                    'rounded-full px-4 py-1.5 text-xs font-semibold capitalize transition-all',
                    activeTab === tab
                      ? 'bg-[#4648D4] text-white'
                      : 'bg-[#EFECF8] text-[#464554] hover:bg-[#E4E1ED]',
                  ].join(' ')}
                >
                  {tab}
                </button>
              ))}
            </div>
          )}

          {/* Avatar grid */}
          <div className="grid grid-cols-5 gap-3 p-5 sm:grid-cols-6">
            {displayedAvatars.map((avatar) => (
              <button
                key={avatar.id}
                onClick={() => setSelectedId(avatar.id)}
                className={[
                  'relative flex aspect-square items-center justify-center rounded-full text-2xl transition-all active:scale-90',
                  selectedId === avatar.id
                    ? 'ring-4 ring-[#4648D4] ring-offset-2 scale-105'
                    : 'hover:scale-105 hover:ring-2 hover:ring-[#4648D4]/40 hover:ring-offset-1',
                ].join(' ')}
                style={{ background: avatar.bg }}
              >
                {avatar.emoji}
                {selectedId === avatar.id && (
                  <span className="absolute -bottom-0.5 -right-0.5 flex size-5 items-center justify-center rounded-full bg-[#4648D4] text-[10px] text-white">
                    ✓
                  </span>
                )}
              </button>
            ))}
          </div>

          <p className="pb-4 text-center text-xs text-[#464554]">
            Scroll for more 3D characters
          </p>
        </div>

        {/* Action buttons */}
        <div className="mt-5 flex flex-col gap-3">
          <button
            onClick={() => handleConfirm(selectedId)}
            disabled={loading}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#4648D4] py-4 text-sm font-semibold text-white shadow-sm transition-all hover:bg-[#3335b0] disabled:cursor-not-allowed disabled:opacity-60 active:scale-[0.98]"
          >
            {loading ? (
              <>
                <LoadingSpinner />
                Saving...
              </>
            ) : (
              'Confirm Selection'
            )}
          </button>
          <button
            onClick={handleSkip}
            className="py-2 text-sm font-medium text-[#4648D4] hover:underline"
          >
            I&apos;ll do this later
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
