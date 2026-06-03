'use client'

import * as React from 'react'
import { useRouter } from 'next/navigation'
import { Search } from 'lucide-react'
import { toast } from 'sonner'
import { api, ApiError } from '@/lib/api'
import { getToken } from '@/lib/auth'
import { OnboardingShell } from '@/components/onboarding/onboarding-shell'

const MAX_INTERESTS = 10
const MIN_INTERESTS = 3

const CATEGORIES = [
  {
    name: 'Tech & Innovation',
    emoji: '💡',
    tags: [
      { label: 'Coding', emoji: '🚀' },
      { label: 'AI & Robotics', emoji: '🤖' },
      { label: 'Gadgets', emoji: '📱' },
      { label: 'Web3', emoji: '⛓️' },
      { label: 'Startups', emoji: '🌱' },
      { label: 'Cloud Computing', emoji: '☁️' },
    ],
  },
  {
    name: 'Sports & Fitness',
    emoji: '⚡',
    tags: [
      { label: 'Tennis', emoji: '🎾' },
      { label: 'Running', emoji: '🏃' },
      { label: 'Yoga', emoji: '🧘' },
      { label: 'Basketball', emoji: '🏀' },
      { label: 'Cycling', emoji: '🚴' },
      { label: 'Swimming', emoji: '🏊' },
      { label: 'Football', emoji: '⚽' },
      { label: 'Cricket', emoji: '🏏' },
    ],
  },
  {
    name: 'Arts & Culture',
    emoji: '🎨',
    tags: [
      { label: 'Painting', emoji: '🎨' },
      { label: 'Photography', emoji: '📸' },
      { label: 'Theater', emoji: '🎭' },
      { label: 'Classical Music', emoji: '🎻' },
      { label: 'Dance', emoji: '💃' },
      { label: 'Writing', emoji: '✍️' },
    ],
  },
  {
    name: 'Food & Drink',
    emoji: '🍜',
    tags: [
      { label: 'Specialty Coffee', emoji: '☕' },
      { label: 'Sushi', emoji: '🍣' },
      { label: 'Wine Tasting', emoji: '🍷' },
      { label: 'Pizza Making', emoji: '🍕' },
      { label: 'Street Food', emoji: '🌮' },
      { label: 'Baking', emoji: '🧁' },
    ],
  },
  {
    name: 'Travel & Outdoors',
    emoji: '🌍',
    tags: [
      { label: 'Hiking', emoji: '🥾' },
      { label: 'Backpacking', emoji: '🎒' },
      { label: 'Road Trips', emoji: '🚗' },
      { label: 'Camping', emoji: '⛺' },
      { label: 'Beach Life', emoji: '🏖️' },
    ],
  },
  {
    name: 'Business & Finance',
    emoji: '📊',
    tags: [
      { label: 'Investing', emoji: '📈' },
      { label: 'Entrepreneurship', emoji: '💼' },
      { label: 'Marketing', emoji: '📣' },
      { label: 'Real Estate', emoji: '🏠' },
      { label: 'Personal Finance', emoji: '💰' },
    ],
  },
  {
    name: 'Health & Wellness',
    emoji: '🌿',
    tags: [
      { label: 'Meditation', emoji: '🧘' },
      { label: 'Nutrition', emoji: '🥗' },
      { label: 'Mental Health', emoji: '🫶' },
      { label: 'Fitness', emoji: '💪' },
      { label: 'Skincare', emoji: '✨' },
    ],
  },
  {
    name: 'Entertainment',
    emoji: '🎮',
    tags: [
      { label: 'Gaming', emoji: '🎮' },
      { label: 'Movies', emoji: '🎬' },
      { label: 'Anime', emoji: '🎌' },
      { label: 'Podcasts', emoji: '🎙️' },
      { label: 'Books', emoji: '📚' },
      { label: 'Music Production', emoji: '🎵' },
    ],
  },
]

export default function InterestsPage() {
  const router = useRouter()

  const [selected, setSelected] = React.useState<string[]>([])
  const [search, setSearch] = React.useState('')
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
        if (res.data.interests?.length) setSelected(res.data.interests)
      })
      .catch(() => {})
      .finally(() => setPrefilling(false))
  }, [router])

  function toggleInterest(label: string) {
    setSelected((prev) => {
      if (prev.includes(label)) return prev.filter((i) => i !== label)
      if (prev.length >= MAX_INTERESTS) return prev
      return [...prev, label]
    })
  }

  const filteredCategories = search.trim()
    ? CATEGORIES.map((cat) => ({
        ...cat,
        tags: cat.tags.filter((t) =>
          t.label.toLowerCase().includes(search.toLowerCase()),
        ),
      })).filter((cat) => cat.tags.length > 0)
    : CATEGORIES

  async function handleContinue() {
    if (selected.length < MIN_INTERESTS) return
    setLoading(true)
    try {
      await api.saveInterests({ interests: selected })
      router.push('/onboarding/location')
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

  const atMax = selected.length >= MAX_INTERESTS
  const canContinue = selected.length >= MIN_INTERESTS

  return (
    <OnboardingShell step={4} onBack={() => router.push('/onboarding/avatar')}>
      <div className="mx-auto w-full max-w-lg px-4 py-8 sm:px-6">
        {/* Heading */}
        <div className="mb-6 flex flex-col gap-2">
          <h1 className="text-2xl font-bold text-[#1B1B23] sm:text-3xl">What are you into?</h1>
          <p className="text-base text-[#464554]">
            Select at least 3 interests to help us find the best local connections for you.
          </p>
        </div>

        {/* Search */}
        <div className="relative mb-6">
          <Search className="absolute left-4 top-1/2 size-4 -translate-y-1/2 text-[#767586]" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search for interests..."
            className="w-full rounded-xl border-0 bg-[#F5F2FE] py-3 pl-11 pr-4 text-sm text-[#1B1B23] placeholder:text-[#767586] outline-none transition-all focus:ring-2 focus:ring-[#4648D4]/30"
          />
        </div>

        {/* Categories */}
        <div className="flex flex-col gap-8 pb-28">
          {filteredCategories.map((cat) => (
            <div key={cat.name} className="flex flex-col gap-3">
              <div className="flex items-center gap-2">
                <span className="text-lg">{cat.emoji}</span>
                <h3 className="text-base font-semibold text-[#1B1B23]">{cat.name}</h3>
              </div>
              <div className="flex flex-wrap gap-2">
                {cat.tags.map((tag) => {
                  const isSelected = selected.includes(tag.label)
                  const isDisabled = atMax && !isSelected
                  return (
                    <button
                      key={tag.label}
                      onClick={() => toggleInterest(tag.label)}
                      disabled={isDisabled}
                      className={[
                        'flex items-center gap-1.5 rounded-full border px-4 py-2 text-sm font-semibold transition-all active:scale-95',
                        isSelected
                          ? 'border-[#4648D4] bg-[#4648D4] text-white'
                          : 'border-transparent bg-[#EFECF8] text-[#1B1B23] hover:border-[#4648D4]/30',
                        isDisabled && 'cursor-not-allowed opacity-40',
                      ].join(' ')}
                    >
                      <span>{tag.emoji}</span>
                      {tag.label}
                    </button>
                  )
                })}
              </div>
            </div>
          ))}

          {filteredCategories.length === 0 && (
            <div className="py-12 text-center text-sm text-[#767586]">
              No interests found for &quot;{search}&quot;
            </div>
          )}
        </div>
      </div>

      {/* Fixed footer action bar */}
      <div className="fixed bottom-0 left-0 right-0 border-t border-[#E4E1ED] bg-white/80 px-4 py-4 backdrop-blur-md sm:px-6">
        <div className="mx-auto flex max-w-lg items-center justify-between gap-4">
          <div className="flex flex-col">
            <span className="text-sm font-semibold text-[#1B1B23]">
              {selected.length} selected
            </span>
            <span className="text-xs text-[#767586]">
              {selected.length < MIN_INTERESTS
                ? `Min ${MIN_INTERESTS} required`
                : atMax
                  ? 'Maximum reached'
                  : `${MAX_INTERESTS - selected.length} more available`}
            </span>
          </div>
          <button
            onClick={handleContinue}
            disabled={!canContinue || loading}
            className="flex items-center gap-2 rounded-xl bg-[#4648D4] px-8 py-3 text-sm font-semibold text-white shadow-sm transition-all hover:bg-[#3335b0] disabled:cursor-not-allowed disabled:opacity-50 active:scale-[0.98]"
          >
            {loading ? (
              <>
                <LoadingSpinner />
                Saving...
              </>
            ) : (
              'Continue'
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
