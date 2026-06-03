'use client'

import * as React from 'react'
import { useRouter } from 'next/navigation'
import { MapPin, ShieldCheck } from 'lucide-react'
import { toast } from 'sonner'
import { api, ApiError } from '@/lib/api'
import { getToken } from '@/lib/auth'
import { OnboardingShell } from '@/components/onboarding/onboarding-shell'

type LocationState = 'idle' | 'requesting' | 'granted' | 'denied'

export default function LocationPage() {
  const router = useRouter()

  const [locationState, setLocationState] = React.useState<LocationState>('idle')
  const [locationArea, setLocationArea] = React.useState('')
  const [coords, setCoords] = React.useState<{ lat: number; lng: number } | null>(null)
  const [loading, setLoading] = React.useState(false)
  const [notNowWarning, setNotNowWarning] = React.useState(false)

  React.useEffect(() => {
    if (!getToken()) router.replace('/auth/welcome')
  }, [router])

  async function reverseGeocode(lat: number, lng: number): Promise<string> {
    try {
      const res = await fetch(
        `https://nominatim.openstreetmap.org/reverse?lat=${lat}&lon=${lng}&format=json&accept-language=en`,
        { headers: { 'User-Agent': 'NearConnect/1.0' } },
      )
      const data = await res.json()
      return (
        data.address?.suburb ||
        data.address?.neighbourhood ||
        data.address?.city_district ||
        data.address?.town ||
        data.address?.city ||
        'Your location'
      )
    } catch {
      return 'Your location'
    }
  }

  async function handleEnableLocation() {
    setLocationState('requesting')
    setNotNowWarning(false)

    if (!navigator.geolocation) {
      setLocationState('denied')
      toast.error('Geolocation is not supported by your browser.')
      return
    }

    navigator.geolocation.getCurrentPosition(
      async (position) => {
        const lat = position.coords.latitude
        const lng = position.coords.longitude
        setCoords({ lat, lng })
        const area = await reverseGeocode(lat, lng)
        setLocationArea(area)
        setLocationState('granted')

        setTimeout(async () => {
          setLoading(true)
          try {
            await api.saveLocation({
              locationGranted: true,
              latitude: lat,
              longitude: lng,
              locationArea: area,
            })
            router.push('/onboarding/username')
          } catch (err) {
            toast.error(err instanceof ApiError ? err.message : 'Something went wrong.')
          } finally {
            setLoading(false)
          }
        }, 800)
      },
      () => {
        setLocationState('denied')
      },
    )
  }

  async function handleSkip() {
    setLoading(true)
    try {
      await api.saveLocation({ locationGranted: false })
      router.push('/onboarding/username')
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : 'Something went wrong.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <OnboardingShell step={5} onBack={() => router.push('/onboarding/interests')}>
      <div className="mx-auto flex w-full max-w-lg flex-1 flex-col items-center justify-center px-4 py-12 sm:px-6">
        {/* Icon */}
        <div className="mb-8 flex flex-col items-center gap-4">
          <div
            className={[
              'flex size-24 items-center justify-center rounded-full transition-all duration-500',
              locationState === 'granted'
                ? 'bg-emerald-100'
                : locationState === 'denied'
                  ? 'bg-red-50'
                  : 'bg-[#4648D4]/10',
            ].join(' ')}
          >
            <MapPin
              className={[
                'size-12 transition-colors duration-300',
                locationState === 'granted'
                  ? 'text-emerald-500'
                  : locationState === 'denied'
                    ? 'text-red-400'
                    : 'text-[#4648D4]',
              ].join(' ')}
              strokeWidth={1.5}
            />
          </div>

          <div className="flex flex-col gap-1 text-center">
            <h1 className="text-2xl font-bold text-[#111827] sm:text-3xl">
              {locationState === 'granted'
                ? `📍 ${locationArea}`
                : locationState === 'denied'
                  ? 'Location access denied'
                  : 'Enable your location'}
            </h1>
            <p className="text-base text-[#464554]">
              {locationState === 'granted'
                ? 'Great! We found your neighborhood. Connecting you now...'
                : locationState === 'denied'
                  ? "We couldn't access your location. You can enable it later in settings."
                  : 'Discover professionals and events happening right in your neighborhood.'}
            </p>
          </div>
        </div>

        {/* Privacy assurance card */}
        {locationState === 'idle' && (
          <div className="mb-8 w-full rounded-xl bg-[#EFF6FF] p-5">
            <div className="flex items-start gap-3">
              <ShieldCheck className="mt-0.5 size-5 shrink-0 text-[#3B82F6]" />
              <div className="flex flex-col gap-1">
                <p className="text-sm font-semibold text-[#1E40AF]">Your privacy is protected</p>
                <p className="text-xs leading-relaxed text-[#3B82F6]">
                  We only show your neighborhood — never your exact address. You can disable
                  location access at any time from your profile settings.
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Denied instructions */}
        {locationState === 'denied' && (
          <div className="mb-8 w-full rounded-xl border border-red-200 bg-red-50 p-5">
            <p className="text-sm font-semibold text-red-700">How to enable location:</p>
            <ol className="mt-2 list-decimal pl-5 text-xs leading-6 text-red-600">
              <li>Click the lock/info icon in your browser&apos;s address bar</li>
              <li>Find &quot;Location&quot; in the permissions list</li>
              <li>Change it to &quot;Allow&quot; and refresh the page</li>
            </ol>
          </div>
        )}

        {/* Granted — loading state */}
        {locationState === 'granted' && (
          <div className="mb-8 flex flex-col items-center gap-2">
            <svg className="size-8 animate-spin text-emerald-500" viewBox="0 0 24 24" fill="none">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
            </svg>
            <p className="text-sm text-[#464554]">Saving your location...</p>
          </div>
        )}

        {/* Action buttons */}
        <div className="flex w-full flex-col gap-3">
          {locationState !== 'granted' && (
            <>
              {locationState !== 'denied' && (
                <button
                  onClick={handleEnableLocation}
                  disabled={locationState === 'requesting' || loading}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#4648D4] py-4 text-sm font-semibold text-white shadow-sm transition-all hover:bg-[#3335b0] disabled:cursor-not-allowed disabled:opacity-60 active:scale-[0.98]"
                >
                  {locationState === 'requesting' ? (
                    <>
                      <LoadingSpinner />
                      Requesting access...
                    </>
                  ) : (
                    <>
                      <MapPin className="size-4" />
                      Enable location
                    </>
                  )}
                </button>
              )}

              {!notNowWarning ? (
                <button
                  onClick={() => setNotNowWarning(true)}
                  className="py-3 text-sm font-medium text-[#767586] hover:text-[#464554]"
                >
                  Not now
                </button>
              ) : (
                <div className="flex flex-col gap-2 rounded-xl border border-amber-200 bg-amber-50 p-4">
                  <p className="text-sm text-amber-700">
                    Without location, we can&apos;t show you nearby events or people. You can always
                    add it later from your profile.
                  </p>
                  <button
                    onClick={handleSkip}
                    disabled={loading}
                    className="flex items-center justify-center gap-2 rounded-lg bg-amber-100 py-2.5 text-sm font-semibold text-amber-800 transition-all hover:bg-amber-200 disabled:opacity-60"
                  >
                    {loading ? <LoadingSpinner /> : null}
                    Continue without location
                  </button>
                </div>
              )}
            </>
          )}

          {locationState === 'denied' && (
            <button
              onClick={handleSkip}
              disabled={loading}
              className="flex w-full items-center justify-center gap-2 rounded-xl border border-[#E4E1ED] bg-white py-4 text-sm font-semibold text-[#464554] transition-all hover:bg-[#FCF8FF] disabled:opacity-60 active:scale-[0.98]"
            >
              {loading ? <LoadingSpinner /> : null}
              Continue without location
            </button>
          )}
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
