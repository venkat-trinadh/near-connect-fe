'use client'

import * as React from 'react'
import { useRouter } from 'next/navigation'
import { CheckCircle, XCircle, Loader2 } from 'lucide-react'
import { toast } from 'sonner'
import { api, ApiError } from '@/lib/api'
import { getToken } from '@/lib/auth'
import { OnboardingShell } from '@/components/onboarding/onboarding-shell'

type CheckState = 'idle' | 'checking' | 'available' | 'taken' | 'invalid'

function deriveUsername(displayName: string): string {
  return displayName.toLowerCase().replace(/\s+/g, '').replace(/[^a-z0-9_]/g, '')
}

function buildSuggestions(displayName: string): string[] {
  const parts = displayName.trim().split(/\s+/)
  const first = (parts[0] ?? '').toLowerCase().replace(/[^a-z0-9_]/g, '')
  const last = (parts[parts.length - 1] ?? '').toLowerCase().replace(/[^a-z0-9_]/g, '')
  const initials = parts.map((p) => p[0] ?? '').join('').toLowerCase()

  return [
    first && last && first !== last ? `${first}_${last}` : '',
    initials && last ? `${initials}${last}` : '',
    first && last && first !== last ? `${first}_${last[0]}` : '',
  ].filter(Boolean).slice(0, 3)
}

export default function UsernamePage() {
  const router = useRouter()

  const [username, setUsername] = React.useState('')
  const [checkState, setCheckState] = React.useState<CheckState>('idle')
  const [suggestions, setSuggestions] = React.useState<string[]>([])
  const [loading, setLoading] = React.useState(false)
  const [prefilling, setPrefilling] = React.useState(true)

  const debounceRef = React.useRef<ReturnType<typeof setTimeout> | null>(null)
  const VALID_RE = /^[a-zA-Z0-9_]{3,20}$/

  React.useEffect(() => {
    if (!getToken()) {
      router.replace('/auth/welcome')
      return
    }
    api
      .onboardingStatus()
      .then((res) => {
        const d = res.data
        if (d.username) {
          setUsername(d.username)
        } else if (d.displayName) {
          const derived = deriveUsername(d.displayName)
          setUsername(derived)
          setSuggestions(buildSuggestions(d.displayName))
        }
      })
      .catch(() => {})
      .finally(() => setPrefilling(false))
  }, [router])

  // Debounced availability check
  React.useEffect(() => {
    if (!username) {
      setCheckState('idle')
      return
    }

    if (!VALID_RE.test(username)) {
      setCheckState('invalid')
      return
    }

    setCheckState('checking')

    if (debounceRef.current) clearTimeout(debounceRef.current)
    debounceRef.current = setTimeout(async () => {
      try {
        const res = await api.checkUsername(username)
        setCheckState(res.data.available ? 'available' : 'taken')
      } catch {
        setCheckState('idle')
      }
    }, 400)

    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current)
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [username])

  function handleInput(value: string) {
    // Strip invalid characters immediately
    const clean = value.replace(/[^a-zA-Z0-9_]/g, '').slice(0, 20)
    setUsername(clean)
  }

  async function handleConfirm() {
    if (!VALID_RE.test(username) || checkState !== 'available') return
    setLoading(true)
    try {
      await api.saveUsername({ username })
      router.push('/onboarding/complete')
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : 'Something went wrong. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  const canConfirm =
    VALID_RE.test(username) && checkState === 'available' && !loading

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
    <OnboardingShell step={6} onBack={() => router.push('/onboarding/location')}>
      <div className="mx-auto w-full max-w-lg px-4 py-8 sm:px-6">
        {/* Hero */}
        <div className="mb-8 flex flex-col items-center gap-4 text-center">
          <div className="flex size-20 items-center justify-center rounded-full bg-[#4648D4]/10">
            <span className="font-mono text-4xl font-bold text-[#4648D4]">@</span>
          </div>
          <div className="flex flex-col gap-1">
            <h1 className="text-2xl font-bold text-[#111827] sm:text-3xl">Claim your identity</h1>
            <p className="text-base text-[#464554]">
              Choose a unique username so friends can find you across the network.
            </p>
          </div>
        </div>

        {/* Input section */}
        <div className="flex flex-col gap-2">
          <label className="text-sm font-semibold text-[#464554]">Username</label>

          <div className="relative flex items-center">
            <span className="absolute left-4 font-mono text-xl font-semibold text-[#4648D4]">@</span>
            <input
              value={username}
              onChange={(e) => handleInput(e.target.value)}
              placeholder="yourname"
              maxLength={20}
              spellCheck={false}
              autoCapitalize="none"
              autoCorrect="off"
              className={[
                'w-full rounded-xl border-2 bg-[#FAFAFA] py-4 pl-10 pr-12 font-mono text-lg font-semibold text-[#111827] outline-none transition-all placeholder:font-normal placeholder:text-[#6B7280]',
                checkState === 'available' && username
                  ? 'border-emerald-400 focus:border-emerald-500'
                  : checkState === 'taken' || checkState === 'invalid'
                    ? 'border-red-400 focus:border-red-500'
                    : 'border-[#E5E5E5] focus:border-[#4648D4]',
              ].join(' ')}
            />
            {/* Status icon */}
            <div className="absolute right-4">
              {checkState === 'checking' && (
                <Loader2 className="size-5 animate-spin text-[#767586]" />
              )}
              {checkState === 'available' && username && (
                <CheckCircle className="size-5 text-emerald-500" />
              )}
              {(checkState === 'taken' || checkState === 'invalid') && (
                <XCircle className="size-5 text-red-400" />
              )}
            </div>
          </div>

          {/* Status message */}
          <div className="min-h-5">
            {checkState === 'available' && username && (
              <p className="text-xs font-medium text-emerald-600">✓ {username} is available!</p>
            )}
            {checkState === 'taken' && (
              <p className="text-xs text-red-500">This username is already taken. Try another.</p>
            )}
            {checkState === 'invalid' && username.length > 0 && username.length < 3 && (
              <p className="text-xs text-red-500">Username must be at least 3 characters.</p>
            )}
            {checkState === 'idle' && (
              <p className="text-xs text-[#464554]">
                Usernames can contain letters, numbers, and underscores.
              </p>
            )}
          </div>
        </div>

        {/* Suggestions */}
        {suggestions.length > 0 && (
          <div className="mt-6 flex flex-col gap-3 border-t border-[#E4E1ED] pt-5">
            <p className="text-sm font-semibold text-[#464554]">Suggestions based on your profile</p>
            <div className="flex flex-wrap gap-2">
              {suggestions.map((s) => (
                <button
                  key={s}
                  onClick={() => setUsername(s)}
                  className="rounded-full border border-[#E5E5E5] bg-white px-4 py-2 text-sm font-semibold text-[#4648D4] shadow-sm transition-all hover:border-[#4648D4]/40 hover:bg-[#4648D4]/5 active:scale-95"
                >
                  @{s}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Confirm button */}
        <button
          onClick={handleConfirm}
          disabled={!canConfirm}
          className="mt-8 flex w-full items-center justify-center gap-2 rounded-xl bg-[#4648D4] py-4 text-base font-semibold text-white shadow-sm transition-all hover:bg-[#3335b0] disabled:cursor-not-allowed disabled:opacity-50 active:scale-[0.98]"
        >
          {loading ? (
            <>
              <LoadingSpinner />
              Saving...
            </>
          ) : (
            'Confirm username'
          )}
        </button>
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
