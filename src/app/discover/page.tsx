'use client'

import * as React from 'react'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'
import {
  MapPin,
  X,
  CheckCircle2,
  Users,
  RefreshCw,
  ShieldCheck,
  Briefcase,
  Languages,
  Calendar,
  ArrowRight,
  WifiOff,
  Menu,
  Search,
  Megaphone,
  Share2
} from 'lucide-react'

import { api, ApiError, type DiscoverProfile } from '@/lib/api'
import { getToken, getStoredUser } from '@/lib/auth'
import { RadarVisual } from '@/components/discover/radar-visual'
import { AvatarCircle } from '@/components/discover/avatar-circle'
import { BottomNav } from '@/components/discover/bottom-nav'
import { DesktopSidebar, SideNavDrawer } from '@/components/discover/side-nav'

// ─── Session storage helpers ──────────────────────────────────────────────────

const SESSION_KEY = 'nc_discover_seen'

function loadSeenIds(): number[] {
  if (typeof window === 'undefined') return []
  try {
    const raw = sessionStorage.getItem(SESSION_KEY)
    return raw ? (JSON.parse(raw) as number[]) : []
  } catch { return [] }
}

function saveSeenIds(ids: number[]) {
  if (typeof window === 'undefined') return
  sessionStorage.setItem(SESSION_KEY, JSON.stringify(ids))
}

function clearSeenIds() {
  if (typeof window === 'undefined') return
  sessionStorage.removeItem(SESSION_KEY)
}

// ─── Progressive radius steps ─────────────────────────────────────────────────

const RADIUS_STEPS = [10, 25, 50, 100] as const

function getNextRadius(r: number): number | null {
  const idx = RADIUS_STEPS.indexOf(r as typeof RADIUS_STEPS[number])
  return idx >= 0 && idx < RADIUS_STEPS.length - 1 ? RADIUS_STEPS[idx + 1] : null
}

// ─── Types ────────────────────────────────────────────────────────────────────

type Screen =
  | 'init'
  | 'acquiring-location'
  | 'no-location'
  | 'landing'
  | 'searching'
  | 'expand-prompt'
  | 'profile'
  | 'sent'
  | 'exhausted'

interface UserLocation { lat: number; lng: number }

// ─── Helpers ──────────────────────────────────────────────────────────────────

function getLocation(): Promise<UserLocation | null> {
  return new Promise((resolve) => {
    if (typeof window === 'undefined' || !navigator.geolocation) { resolve(null); return }
    navigator.geolocation.getCurrentPosition(
      (pos) => resolve({ lat: pos.coords.latitude, lng: pos.coords.longitude }),
      () => resolve(null),
      { timeout: 8000, maximumAge: 300_000 },
    )
  })
}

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
      'Your area'
    )
  } catch {
    return 'Your area'
  }
}

// ─── Interest tag components ──────────────────────────────────────────────────

function SharedTag({ label }: { label: string }) {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-700 border border-emerald-200">
      <CheckCircle2 className="size-3 shrink-0 text-emerald-500" />
      {label}
    </span>
  )
}

function OtherTag({ label }: { label: string }) {
  return (
    <span className="inline-flex items-center rounded-xl bg-gray-100 px-3 py-1.5 text-xs font-medium text-gray-600">
      {label}
    </span>
  )
}

// ─── Backdrop ─────────────────────────────────────────────────────────────────

function Backdrop({ onClick }: { onClick?: () => void }) {
  return (
    <div
      className="fixed inset-0 z-30 bg-black/50 backdrop-blur-[2px] animate-fade-overlay"
      onClick={onClick}
    />
  )
}

// ─── Bottom sheet ─────────────────────────────────────────────────────────────

interface SheetProps {
  open: boolean
  dragOffset?: number
  onDragStart?: (y: number) => void
  onDragMove?: (y: number) => void
  onDragEnd?: (delta: number) => void
  children: React.ReactNode
}

function Sheet({ open, dragOffset = 0, onDragStart, onDragMove, onDragEnd, children }: SheetProps) {
  const translateY = open ? dragOffset : 9999
  return (
    <div
      className={['fixed inset-x-0 bottom-0 z-40 flex flex-col', open ? 'animate-sheet-up' : ''].join(' ')}
      style={{
        transform: dragOffset > 0 ? `translateY(${dragOffset}px)` : undefined,
        transition: dragOffset > 0 ? 'none' : 'transform 0.42s cubic-bezier(0.32,0.72,0,1)',
        maxWidth: 448,
        margin: '0 auto',
        display: translateY > 1000 ? 'none' : 'flex',
      }}
    >
      <div
        className="flex cursor-grab justify-center pb-2 pt-3 active:cursor-grabbing"
        onTouchStart={(e) => onDragStart?.(e.touches[0].clientY)}
        onTouchMove={(e) => onDragMove?.(e.touches[0].clientY)}
        onTouchEnd={(e) => { onDragEnd?.(e.changedTouches[0].clientY) }}
        onMouseDown={(e) => onDragStart?.(e.clientY)}
      >
        <div className="h-1 w-10 rounded-full bg-gray-300" />
      </div>
      {children}
    </div>
  )
}

// ─── Landing — avatar depth visualization ─────────────────────────────────────

// Placeholder nearby-person avatars for the landing animation
const LANDING_AVATARS = [
  // [name, sizeCls, x%, y%, fromTop, delay, floatClass, opacityCls, extraStyle]
  // Far layer — top-left, small, faded
  { name: 'Alex R', size: 'sm' as const, x: '18%', y: '8%', fromTop: true, delay: '0.25s', float: 'animate-avatar-float', ring: 'ring-2 ring-white/60 shadow-md', wrapStyle: { opacity: 0.65 } },
  // Far layer — top-right, tiny, very faded
  { name: 'Mia K', size: 'xs' as const, x: '66%', y: '5%', fromTop: true, delay: '0.35s', float: 'animate-avatar-float-alt', ring: 'ring-2 ring-white/40 shadow-sm', wrapStyle: { opacity: 0.4 } },
  // Mid layer — right, medium
  { name: 'Sam P', size: 'md' as const, x: '72%', y: '38%', fromTop: true, delay: '0.15s', float: 'animate-avatar-float', ring: 'ring-4 ring-white shadow-2xl', wrapStyle: {} },
  // Mid layer — left, medium, slides from bottom
  { name: 'Priya M', size: 'md' as const, x: '6%', y: '45%', fromTop: false, delay: '0.20s', float: 'animate-avatar-float-alt', ring: 'ring-4 ring-white shadow-2xl', wrapStyle: {} },
]

function LandingAvatarZone() {
  return (
    /* Relative container that holds all floating avatars */
    <div className="relative w-full" style={{ height: 240 }}>

      {/* Horizon glow line */}
      <div
        className="absolute left-0 right-0 pointer-events-none"
        style={{
          top: '52%',
          height: 1,
          background: 'linear-gradient(90deg, transparent, rgba(70,72,212,0.4) 30%, rgba(70,72,212,0.55) 50%, rgba(70,72,212,0.4) 70%, transparent)',
          boxShadow: '0 0 18px 2px rgba(70,72,212,0.25)',
        }}
      />

      {/* Far / mid layer avatars */}
      {LANDING_AVATARS.map((a) => (
        <div
          key={a.name}
          className={a.fromTop ? 'animate-avatar-from-top' : 'animate-avatar-from-bottom'}
          style={{ position: 'absolute', left: a.x, top: a.y, animationDelay: a.delay }}
        >
          <div className={a.float} style={{ animationDelay: `calc(${a.delay} + 0.8s)`, ...a.wrapStyle }}>
            <AvatarCircle name={a.name} size={a.size} ringClass={a.ring} />
          </div>
        </div>
      ))}

      {/* Near layer — center-bottom, largest, strong presence */}
      <div
        className="animate-avatar-from-bottom absolute left-1/2"
        style={{ bottom: '2%', transform: 'translateX(-50%)', animationDelay: '0.05s' }}
      >
        <div className="animate-avatar-float" style={{ animationDelay: '0.9s' }}>
          <div
            className="rounded-full"
            style={{
              padding: 3,
              background: 'white',
              boxShadow: '0 25px 50px -12px rgba(0,0,0,0.22), 0 0 0 3px rgba(70,72,212,0.18)',
            }}
          >
            <AvatarCircle name="Maya S" size="xl" ringClass="" />
          </div>
        </div>
      </div>
    </div>
  )
}

// ─── Main page ────────────────────────────────────────────────────────────────

export default function DiscoverPage() {
  const router = useRouter()

  const [authReady, setAuthReady] = React.useState(false)
  const [userName, setUserName] = React.useState<string | null>(null)
  const [userAvatarId, setUserAvatarId] = React.useState<string | null>(null)
  const [screen, setScreen] = React.useState<Screen>('init')
  const [location, setLocation] = React.useState<UserLocation | null>(null)
  const [locationArea, setLocationArea] = React.useState('your area')
  const [radius, setRadius] = React.useState<number>(RADIUS_STEPS[0])
  const [nearbyCount, setNearbyCount] = React.useState<number | null>(null)
  const [currentProfile, setCurrentProfile] = React.useState<DiscoverProfile | null>(null)
  const [seenIds, setSeenIds] = React.useState<number[]>([])
  const [connectLoading, setConnectLoading] = React.useState(false)
  const [sideNavOpen, setSideNavOpen] = React.useState(false)
  const [sheetDrag, setSheetDrag] = React.useState(0)

  const dragStartY = React.useRef(0)
  const searchTimerRef = React.useRef<ReturnType<typeof setTimeout> | null>(null)
  const sentTimerRef = React.useRef<ReturnType<typeof setTimeout> | null>(null)

  // ── Init ────────────────────────────────────────────────────────────────────

  React.useEffect(() => {
    const token = getToken()
    if (!token) { router.replace('/auth/welcome'); return }
    const storedUser = getStoredUser()
    setUserName(storedUser?.fullName ?? null)
    setSeenIds(loadSeenIds())
    setAuthReady(true)
    setScreen('acquiring-location')
  }, [router])

  React.useEffect(() => {
    if (!authReady) return
    getLocation().then(async (loc) => {
      if (!loc) { setScreen('no-location'); return }
      setLocation(loc)
      // Reverse-geocode the real current area before calling the API,
      // so both the display label and the stored locationArea are accurate.
      const area = await reverseGeocode(loc.lat, loc.lng)
      setLocationArea(area)
      try {
        const res = await api.discoverCount(loc.lat, loc.lng, RADIUS_STEPS[0], area)
        setNearbyCount(res.data.count)
      } catch { /* silent — still show landing */ }
      setScreen('landing')
    })
  }, [authReady]) // eslint-disable-line react-hooks/exhaustive-deps

  // ── Core search (accepts explicit radius to avoid stale closure) ─────────────

  function startSearch(r: number, currentSeenIds: number[]) {
    if (!location) return
    setRadius(r)
    setScreen('searching')
    if (searchTimerRef.current) clearTimeout(searchTimerRef.current)

    searchTimerRef.current = setTimeout(async () => {
      try {
        const result = await api.discoverNext(location.lat, location.lng, r, currentSeenIds, locationArea !== 'your area' ? locationArea : undefined)

        if (result === null) {
          // Nobody found at this radius
          const next = getNextRadius(r)
          if (next !== null) {
            setScreen('expand-prompt')   // ask user to expand
          } else {
            setScreen('exhausted')       // all radius steps exhausted
          }
          return
        }

        const profile = result.data
        const newSeen = [...currentSeenIds, profile.id]
        setSeenIds(newSeen)
        saveSeenIds(newSeen)
        setCurrentProfile(profile)
        setScreen('profile')
      } catch (err) {
        toast.error(err instanceof ApiError ? err.message : 'Failed to find someone nearby.')
        setScreen('landing')
      }
    }, 1800)
  }

  // ── Handlers ────────────────────────────────────────────────────────────────

  function handleSearch() {
    startSearch(RADIUS_STEPS[0], seenIds)  // always start at 10 km from landing
  }

  function handleExpandAndSearch() {
    const next = getNextRadius(radius)
    if (!next) return
    // keep seenIds — don't reset; just widen the net
    startSearch(next, seenIds)
  }

  /** Cancel at any point: reset everything, return to landing */
  function handleCancelAll() {
    if (searchTimerRef.current) clearTimeout(searchTimerRef.current)
    clearSeenIds()
    setSeenIds([])
    setRadius(RADIUS_STEPS[0])
    setScreen('landing')
  }

  async function handleConnect() {
    if (!currentProfile || connectLoading) return
    setConnectLoading(true)
    try {
      await api.sendConnectionRequest(currentProfile.id)
      setScreen('sent')
      sentTimerRef.current = setTimeout(() => {
        setCurrentProfile(null)
        setScreen('landing')
      }, 3500)
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : 'Failed to send request.')
    } finally { setConnectLoading(false) }
  }

  function handleSkip() {
    setSheetDrag(0)
    setTimeout(() => { setCurrentProfile(null); setScreen('landing') }, 350)
  }

  function handleCloseSheet() {
    setSheetDrag(0)
    setCurrentProfile(null)
    setScreen('landing')
  }

  function handleRetryLocation() {
    setScreen('acquiring-location')
    getLocation().then(async (loc) => {
      if (!loc) { setScreen('no-location'); return }
      setLocation(loc)
      const area = await reverseGeocode(loc.lat, loc.lng)
      setLocationArea(area)
      try {
        const res = await api.discoverCount(loc.lat, loc.lng, RADIUS_STEPS[0], area)
        setNearbyCount(res.data.count)
      } catch { /* silent */ }
      setScreen('landing')
    })
  }

  function handleShare() {
  if (navigator.share) {
    navigator.share({
      title: 'NearConnect',
      text: 'Meet people nearby — join me on NearConnect, it\'s completely free!',
      url: window.location.origin,
    }).catch(() => {/* user cancelled */})
  } else {
    // Fallback: copy link to clipboard
    navigator.clipboard.writeText(window.location.origin)
    toast.success('Link copied to clipboard!')
  }
}

  // ── Sheet drag ───────────────────────────────────────────────────────────────

  function onSheetDragStart(y: number) { dragStartY.current = y }
  function onSheetDragMove(y: number) {
    const d = y - dragStartY.current
    if (d > 0) setSheetDrag(d)
  }
  function onSheetDragEnd(y: number) {
    (y - dragStartY.current) > 120 ? handleCloseSheet() : setSheetDrag(0)
  }

  // ── Computed ─────────────────────────────────────────────────────────────────

  const nextRadius = getNextRadius(radius)

  // ── Loading spinner ──────────────────────────────────────────────────────────

  if (screen === 'init' || screen === 'acquiring-location') {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-gradient-to-br from-indigo-50 via-white to-violet-50">
        <div className="flex flex-col items-center gap-4">
          <div className="relative size-16">
            <div className="absolute inset-0 rounded-full border-4 border-indigo-100" />
            <div className="absolute inset-0 animate-spin rounded-full border-4 border-transparent border-t-indigo-600" />
          </div>
          <p className="text-sm font-medium text-gray-500">
            {screen === 'acquiring-location' ? 'Finding your location…' : 'Loading…'}
          </p>
        </div>
      </div>
    )
  }

  // ── Main render ──────────────────────────────────────────────────────────────
  /*
   * Layout breakpoints:
   *   mobile  (< md  / <768px)   — full screen, bottom nav
   *   tablet  (md–xl / 768–1279) — full screen, hamburger → left drawer
   *   desktop (xl+   / ≥1280px)  — persistent left sidebar + content column
   */
  const isLanding = screen === 'landing'

  return (
    <div className="flex min-h-screen bg-[#F2F4F8]">

      {/* Desktop persistent sidebar */}
      <DesktopSidebar userName={userName} />

      {/* Tablet slide-in drawer */}
      <div className="xl:hidden">
        <SideNavDrawer open={sideNavOpen} onClose={() => setSideNavOpen(false)} userName={userName} />
      </div>

      {/* ── Content column ──────────────────────────────────────────────────── */}
      <div
        className={[
          'flex flex-1 flex-col min-h-screen overflow-hidden transition-colors duration-500',
          isLanding ? '' : '',
        ].join(' ')}
        style={isLanding ? { background: 'linear-gradient(180deg, #E1E0FF 0%, #F4F3FF 35%, #FFFFFF 65%)' } : {}}
      >

        {/* ── Header ──────────────────────────────────────────────────────── */}
        <header
          className={[
            'flex h-14 shrink-0 items-center justify-between px-4 transition-all duration-300',
            isLanding
              ? 'bg-transparent border-b border-transparent'
              : 'border-b border-gray-200/70 bg-white',
          ].join(' ')}
        >
          <div className="flex items-center gap-3">
            {/* Hamburger — tablet only */}
            <button
              className="hidden md:flex xl:hidden size-9 items-center justify-center rounded-xl transition-colors hover:bg-white/30 active:bg-white/50"
              style={{ color: isLanding ? '#4648D4' : '#4B5563' }}
              onClick={() => setSideNavOpen(true)}
              aria-label="Open navigation"
            >
              <Menu className="size-5" />
            </button>

            {/* "Discover" — gradient on landing, solid on other screens */}
            {isLanding ? (
              <h1
                className="text-[1.875rem] font-bold leading-tight tracking-tight"
                style={{
                  fontFamily: 'var(--font-jakarta), system-ui, sans-serif',
                  background: 'linear-gradient(90deg, #4648D4 0%, #575E70 100%)',
                  WebkitBackgroundClip: 'text',
                  WebkitTextFillColor: 'transparent',
                  backgroundClip: 'text',
                }}
              >
                Discover
              </h1>
            ) : (
              <div>
                <h1 className="text-lg font-bold text-gray-900 leading-tight">Discover</h1>
                <p className="hidden md:block xl:hidden text-[11px] text-gray-400 leading-none -mt-0.5">
                  People near you
                </p>
              </div>
            )}
          </div>

          {/* Avatar — hidden on desktop xl (shown in sidebar) */}
          <div className="xl:hidden">
            <AvatarCircle
              name={userName}
              size="sm"
              ringClass={isLanding ? 'ring-2 ring-indigo-300 ring-offset-1' : 'ring-2 ring-indigo-200 ring-offset-1'}
            />
          </div>
        </header>

        {/* ── Main content ────────────────────────────────────────────────── */}
        <main className="relative flex flex-1 flex-col overflow-hidden">

          {/* ═══════════════════════════════════════════════════════════════
              SCREEN: no-location
          ═══════════════════════════════════════════════════════════════ */}
          {screen === 'no-location' && (
            <div className="flex flex-1 flex-col items-center justify-center px-6 py-12 text-center">
              <div className="w-full max-w-sm mx-auto">
                <div className="mb-6 flex size-20 items-center justify-center rounded-full bg-amber-50 mx-auto">
                  <WifiOff className="size-9 text-amber-500" />
                </div>
                <h2 className="mb-2 text-xl font-bold text-gray-900">Location required</h2>
                <p className="mb-8 text-sm leading-relaxed text-gray-500">
                  NearConnect needs your location to show people nearby. Please allow location access in your browser settings.
                </p>
                <div className="flex w-full flex-col gap-3">
                  <button
                    onClick={handleRetryLocation}
                    className="flex w-full items-center justify-center gap-2 rounded-2xl bg-indigo-600 py-3.5 text-sm font-semibold text-white shadow-lg shadow-indigo-600/30 transition-all hover:bg-indigo-700 active:scale-[0.98]"
                  >
                    <RefreshCw className="size-4" />
                    Try again
                  </button>
                  <div className="flex items-start gap-2 rounded-xl bg-blue-50 p-4 text-left">
                    <ShieldCheck className="mt-0.5 size-4 shrink-0 text-blue-500" />
                    <p className="text-xs leading-relaxed text-blue-700">
                      Your exact location is never shared — we only show your neighbourhood to others.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ═══════════════════════════════════════════════════════════════
              SCREEN: landing  (Figma design)
          ═══════════════════════════════════════════════════════════════ */}
          {screen === 'landing' && (
            <div className="relative flex flex-1 flex-col overflow-hidden">

              {/* Radial glow at top */}
              <div
                className="absolute inset-x-0 top-0 pointer-events-none"
                style={{
                  height: '60%',
                  background: 'radial-gradient(ellipse at 50% 0%, rgba(96,99,238,0.14) 0%, transparent 70%)',
                }}
              />

              {/* Content wrapper — centered on wider screens */}
              <div className="relative z-10 flex flex-1 flex-col mx-auto w-full max-w-[420px] px-6">

                {/* Hero text — enters from below */}
                <div className="animate-hero-text pt-8 text-center" style={{ animationDelay: '0.0s' }}>
                  <h2
                    className="text-[1.875rem] font-semibold leading-tight text-[#464554]"
                    style={{
                      fontFamily: 'var(--font-jakarta), system-ui, sans-serif',
                      letterSpacing: '-0.01em',
                    }}
                  >
                    Meet the people you&apos;ve<br />been looking for.
                  </h2>
                  <p
                    className="animate-hero-text mt-2 text-base text-[#767586]"
                    style={{ animationDelay: '0.1s' }}
                  >
                    Discover meaningful interactions nearby.
                  </p>
                </div>

                {/* Avatar visualization */}
                <div className="flex-1 flex items-center">
                  <LandingAvatarZone />
                </div>

                {/* CTA section — fades in last */}
                <div
                  className="animate-cta-in flex flex-col items-center pb-6"
                  style={{ animationDelay: '0.45s' }}
                >
                  {/* Double-pill CTA button (Figma spec) */}
                  <button
                    onClick={handleSearch}
                    className="w-full max-w-[320px] rounded-full p-[6px] transition-transform active:scale-[0.97]"
                    style={{
                      background: 'rgba(70,72,212,0.1)',
                      backdropFilter: 'blur(8px)',
                      border: '1px solid rgba(70,72,212,0.12)',
                    }}
                  >
                    <div
                      className="flex items-center justify-between rounded-full px-8 py-[15px]"
                      style={{ background: '#4648D4' }}
                    >
                      <span
                        className="text-base font-bold text-white"
                        style={{ fontFamily: 'var(--font-jakarta), system-ui, sans-serif', letterSpacing: '-0.025em' }}
                      >
                        Find Someone Nearby
                      </span>
                      <ArrowRight className="size-5 text-white shrink-0" />
                    </div>
                  </button>

                  {/* Footer text */}
                  <p
                    className="mt-6 text-center text-sm font-semibold leading-relaxed text-[#464554]"
                    style={{ opacity: 0.7 }}
                  >
                    Discover real connections, right where you are.
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* ═══════════════════════════════════════════════════════════════
              SCREEN: searching  (dark radar overlay)
          ═══════════════════════════════════════════════════════════════ */}
          {screen === 'searching' && (
            <div className="absolute inset-0 z-20 flex flex-col bg-gradient-to-br from-indigo-950 via-indigo-900 to-violet-950">
              <div className="flex items-start justify-between px-5 pt-5 pb-2">
                <button
                  onClick={handleCancelAll}
                  className="flex items-center gap-1.5 rounded-full bg-white/10 border border-white/20 px-4 py-2 text-sm font-medium text-white backdrop-blur-sm transition-all hover:bg-white/20"
                >
                  <X className="size-4" />
                  Cancel
                </button>
              </div>
              <div className="px-5 pb-4 text-center">
                <h2 className="text-xl font-bold text-white">Finding someone nearby…</h2>
                <p className="mt-1 text-sm text-indigo-200/80">
                  Scanning within {radius}km of {locationArea}
                </p>
              </div>
              <div className="flex flex-1 items-center justify-center py-4">
                <RadarVisual active userName={userName} userAvatarId={userAvatarId} />
              </div>
              <div className="mx-4 mb-5 rounded-2xl border border-white/10 bg-white/8 p-4 backdrop-blur-sm">
                <div className="flex items-start gap-3">
                  <ShieldCheck className="mt-0.5 size-4 shrink-0 text-indigo-300" />
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-indigo-300 mb-1">Privacy tip</p>
                    <p className="text-sm text-white/75 leading-relaxed">Your exact location is never shared with anyone</p>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ═══════════════════════════════════════════════════════════════
              SCREEN: expand-prompt
              Shown instead of returning to landing when no results found.
              The dark searching bg stays; a centered card slides up.
          ═══════════════════════════════════════════════════════════════ */}
          {screen === 'expand-prompt' && (
            <div className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-gradient-to-br from-indigo-950 via-indigo-900 to-violet-950 p-6">
              {/* Card */}
              <div className="animate-sheet-up w-full max-w-sm rounded-3xl bg-white p-6 shadow-2xl">

                {/* Icon */}
                <div className="mb-5 flex justify-center">
                  <div className="flex size-14 items-center justify-center rounded-2xl bg-indigo-50">
                    <Search className="size-6 text-[#4648D4]" />
                  </div>
                </div>

                {/* Copy */}
                <h3
                  className="text-center text-xl font-bold text-gray-900"
                  style={{ fontFamily: 'var(--font-jakarta), system-ui, sans-serif' }}
                >
                  No one found nearby
                </h3>
                <p className="mt-2 text-center text-sm leading-relaxed text-gray-500">
                  Nobody discoverable within{' '}
                  <span className="font-semibold text-gray-800">{radius} km</span>.
                  {nextRadius && (
                    <>
                      {' '}Want to expand your search to{' '}
                      <span className="font-semibold text-[#4648D4]">{nextRadius} km</span>?
                    </>
                  )}
                </p>

                {/* Radius step indicator */}
                <div className="mt-4 flex items-center justify-center gap-1.5">
                  {RADIUS_STEPS.map((step) => (
                    <div
                      key={step}
                      className="rounded-full transition-all"
                      style={{
                        width: step === radius ? 20 : 6,
                        height: 6,
                        background: step === radius ? '#4648D4' : step < radius ? '#4648D4' : '#E5E7EB',
                        opacity: step <= radius ? 1 : 0.4,
                      }}
                    />
                  ))}
                </div>
                <p className="mt-1 text-center text-[11px] text-gray-400">
                  {RADIUS_STEPS.indexOf(radius as typeof RADIUS_STEPS[number]) + 1} of {RADIUS_STEPS.length} radius steps
                </p>

                {/* Actions */}
                <div className="mt-6 flex flex-col gap-3">
                  {nextRadius && (
                    <button
                      onClick={handleExpandAndSearch}
                      className="flex w-full items-center justify-center gap-2 rounded-2xl py-3.5 text-sm font-bold text-white transition-all active:scale-[0.98]"
                      style={{ background: '#4648D4', boxShadow: '0 8px 24px rgba(70,72,212,0.35)' }}
                    >
                      <Search className="size-4" />
                      Expand to {nextRadius} km
                    </button>
                  )}
                  <button
                    onClick={handleCancelAll}
                    className="flex w-full items-center justify-center rounded-2xl border border-gray-200 bg-white py-3.5 text-sm font-semibold text-gray-600 transition-all hover:bg-gray-50 active:scale-[0.98]"
                  >
                    Cancel — go back
                  </button>
                </div>
              </div>
            </div>
          )}

        </main>

        {/* Bottom nav (mobile only — md:hidden is set inside BottomNav) */}
        {screen !== 'searching' && screen !== 'expand-prompt' && <BottomNav />}

        {/* ─── Sheet backdrop ──────────────────────────────────────────────── */}
        {(screen === 'profile' || screen === 'sent' || screen === 'exhausted') && (
          <Backdrop onClick={screen === 'profile' ? handleCloseSheet : undefined} />
        )}

        {/* ─── Sheet: profile ──────────────────────────────────────────────── */}
        {screen === 'profile' && currentProfile && (
          <Sheet open dragOffset={sheetDrag} onDragStart={onSheetDragStart} onDragMove={onSheetDragMove} onDragEnd={onSheetDragEnd}>
            <div className="flex flex-col rounded-t-3xl bg-white max-h-[88vh]">
              <button onClick={handleCloseSheet} className="absolute right-4 top-10 z-10 flex size-8 items-center justify-center rounded-full bg-gray-100 text-gray-500 hover:bg-gray-200 transition-colors">
                <X className="size-4" />
              </button>
              <div className="overflow-y-auto">
                <div className="px-5 pt-4 pb-4 border-b border-gray-100">
                  <div className="flex items-start gap-4">
                    <div className="relative shrink-0">
                      <AvatarCircle name={currentProfile.name} avatarId={currentProfile.avatarId} size="xl" ringClass="ring-4 ring-white shadow-lg" />
                      {currentProfile.verified && (
                        <div className="absolute -bottom-1 -right-1 flex size-6 items-center justify-center rounded-full bg-emerald-500 border-2 border-white">
                          <CheckCircle2 className="size-3.5 text-white" />
                        </div>
                      )}
                    </div>
                    <div className="min-w-0 flex-1 pt-1">
                      <div className="mb-1.5 inline-flex items-center gap-1 rounded-full bg-indigo-50 border border-indigo-100 px-2.5 py-1">
                        <MapPin className="size-3 text-indigo-500" />
                        <span className="text-xs font-semibold text-indigo-700">{currentProfile.distance} away</span>
                      </div>
                      <h2 className="truncate text-xl font-bold text-gray-900">{currentProfile.name ?? 'Unknown'}</h2>
                      {currentProfile.username && <p className="text-sm font-mono text-indigo-400">@{currentProfile.username}</p>}
                    </div>
                  </div>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {currentProfile.verified && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 border border-emerald-200 px-2.5 py-1 text-xs font-medium text-emerald-700">
                        <CheckCircle2 className="size-3 text-emerald-500" />Verified
                      </span>
                    )}
                    <span className="inline-flex items-center gap-1 rounded-full bg-gray-100 px-2.5 py-1 text-xs font-medium text-gray-600">
                      <MapPin className="size-3 text-gray-400" />{currentProfile.area}
                    </span>
                  </div>
                </div>

                {currentProfile.bio && (
                  <div className="px-5 py-4 border-b border-gray-100">
                    <p className="mb-2 text-[10px] font-bold uppercase tracking-widest text-gray-400">About</p>
                    <p className="text-sm leading-relaxed text-gray-700">{currentProfile.bio}</p>
                  </div>
                )}

                {currentProfile.sharedInterests.length > 0 && (
                  <div className="px-5 py-4 border-b border-gray-100">
                    <div className="mb-3 flex items-center justify-between">
                      <p className="text-[10px] font-bold uppercase tracking-widest text-gray-400">Shared Interests</p>
                      <span className="rounded-full bg-emerald-50 border border-emerald-200 px-2 py-0.5 text-[10px] font-bold text-emerald-700">
                        {currentProfile.sharedInterests.length} in common
                      </span>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {currentProfile.sharedInterests.map((tag) => <SharedTag key={tag} label={tag} />)}
                    </div>
                  </div>
                )}

                {currentProfile.otherInterests.length > 0 && (
                  <div className="px-5 py-4 border-b border-gray-100">
                    <p className="mb-3 text-[10px] font-bold uppercase tracking-widest text-gray-400">Other Interests</p>
                    <div className="flex flex-wrap gap-2">
                      {currentProfile.otherInterests.map((tag) => <OtherTag key={tag} label={tag} />)}
                    </div>
                  </div>
                )}

                <div className="px-5 py-4 border-b border-gray-100 space-y-3">
                  {currentProfile.occupation && (
                    <div className="flex items-center gap-3">
                      <div className="flex size-8 shrink-0 items-center justify-center rounded-xl bg-indigo-50">
                        <Briefcase className="size-4 text-indigo-500" />
                      </div>
                      <div>
                        <p className="text-[10px] font-bold uppercase tracking-wider text-gray-400">Occupation</p>
                        <p className="text-sm font-medium text-gray-800">{currentProfile.occupation}</p>
                      </div>
                    </div>
                  )}
                  {currentProfile.languages.length > 0 && (
                    <div className="flex items-center gap-3">
                      <div className="flex size-8 shrink-0 items-center justify-center rounded-xl bg-violet-50">
                        <Languages className="size-4 text-violet-500" />
                      </div>
                      <div>
                        <p className="text-[10px] font-bold uppercase tracking-wider text-gray-400">Languages</p>
                        <p className="text-sm font-medium text-gray-800">{currentProfile.languages.join(', ')}</p>
                      </div>
                    </div>
                  )}
                  <div className="flex items-center gap-3">
                    <div className="flex size-8 shrink-0 items-center justify-center rounded-xl bg-amber-50">
                      <Calendar className="size-4 text-amber-500" />
                    </div>
                    <div>
                      <p className="text-[10px] font-bold uppercase tracking-wider text-gray-400">Joined</p>
                      <p className="text-sm font-medium text-gray-800">{currentProfile.joined}</p>
                    </div>
                  </div>
                </div>

                <div className="h-4" />
              </div>

              <div className="shrink-0 border-t border-gray-100 bg-white px-5 py-4">
                <div className="flex gap-3">
                  <button onClick={handleSkip} className="flex flex-1 items-center justify-center rounded-2xl bg-gray-100 py-3.5 text-sm font-bold text-gray-600 transition-all hover:bg-gray-200 active:scale-[0.97]">
                    Skip
                  </button>
                  <button
                    onClick={handleConnect}
                    disabled={connectLoading}
                    className="flex flex-[2] items-center justify-center gap-2 rounded-2xl py-3.5 text-sm font-bold text-white shadow-lg transition-all hover:opacity-90 disabled:opacity-60 active:scale-[0.97]"
                    style={{ background: '#4648D4', boxShadow: '0 8px 24px rgba(70,72,212,0.3)' }}
                  >
                    {connectLoading ? <div className="size-4 animate-spin rounded-full border-2 border-white/30 border-t-white" /> : <CheckCircle2 className="size-4" />}
                    {connectLoading ? 'Sending…' : 'Connect'}
                  </button>
                </div>
                <p className="mt-2 text-center text-[11px] text-gray-400">Skipping is silent — they won&apos;t be notified</p>
              </div>
            </div>
          </Sheet>
        )}

        {/* ─── Sheet: sent ─────────────────────────────────────────────────── */}
        {screen === 'sent' && currentProfile && (
          <Sheet open>
            <div className="flex flex-col rounded-t-3xl bg-white">
              <div className="px-6 pt-4 pb-6">
                <div className="mb-4 flex justify-center">
                  <div className="relative flex size-20 items-center justify-center rounded-full bg-emerald-50 animate-celebration-pop">
                    <CheckCircle2 className="size-10 text-emerald-500" />
                    {['#6366F1', '#10B981', '#F59E0B', '#EF4444', '#8B5CF6'].map((color, i) => (
                      <div key={i} className="absolute size-2 rounded-full animate-confetti"
                        style={{ backgroundColor: color, top: '50%', left: '50%', animationDelay: `${i * 0.08}s`, transform: `rotate(${i * 72}deg) translateX(${20 + i * 4}px)` }}
                      />
                    ))}
                  </div>
                </div>
                <h2 className="text-center text-2xl font-bold text-gray-900">Request sent! 🎉</h2>
                <p className="mt-2 text-center text-sm text-gray-500">
                  <span className="font-semibold text-gray-700">{currentProfile.name?.split(' ')[0] ?? 'They'}</span>{' '}
                  will be notified of your request.
                </p>
                <div className="mt-5 flex items-center gap-4 rounded-2xl bg-indigo-50 border border-indigo-100 p-4">
                  <AvatarCircle name={currentProfile.name} avatarId={currentProfile.avatarId} size="md" ringClass="ring-2 ring-white shadow-md" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-semibold text-gray-900">{currentProfile.name}</p>
                    {currentProfile.username && <p className="text-xs font-mono text-gray-400">@{currentProfile.username}</p>}
                  </div>
                  <span className="shrink-0 rounded-lg bg-indigo-600/10 border border-indigo-200 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-indigo-700">Pending</span>
                </div>
                <div className="mt-5 flex flex-col gap-3">
                  <button
                    onClick={() => router.push('/connections?tab=requests')}
                    className="flex w-full items-center justify-center gap-2 rounded-2xl py-3.5 text-sm font-bold text-white shadow-lg transition-all active:scale-[0.98]"
                    style={{ background: '#4648D4', boxShadow: '0 8px 24px rgba(70,72,212,0.25)' }}
                  >
                    <Users className="size-4" />View My Requests
                  </button>
                  <button
                    onClick={() => {
                      if (sentTimerRef.current) clearTimeout(sentTimerRef.current)
                      setCurrentProfile(null); setScreen('landing')
                    }}
                    className="flex w-full items-center justify-center gap-2 rounded-2xl border border-gray-200 bg-white py-3.5 text-sm font-semibold text-gray-600 transition-all hover:bg-gray-50 active:scale-[0.98]"
                  >
                    Back to Discover
                  </button>
                </div>
              </div>
            </div>
          </Sheet>
        )}

        {/* ─── Sheet: exhausted (all radius steps tried) ───────────────────── */}
        {screen === 'exhausted' && (
          <Sheet open>
            <div className="flex flex-col rounded-t-3xl bg-white">
              <div className="px-6 pt-4 pb-6">

                {/* Icon */}
                <div className="mb-4 flex justify-center">
                  <div className="flex size-16 items-center justify-center rounded-full bg-amber-50">
                    <Users className="size-8 text-amber-500" />
                  </div>
                </div>

                {/* Heading */}
                <h2 className="text-center text-2xl font-bold text-gray-900">
                  You&apos;ve met everyone nearby!
                </h2>
                <p className="mt-2 text-center text-sm text-gray-500 leading-relaxed">
                  No discoverable people found even within{' '}
                  <span className="font-semibold text-gray-700">{radius} km</span>.
                  New people join every day — check back tomorrow!
                </p>

                {/* ─── Invite nudge card ─────────────────────────────────────── */}
                <div className="mt-4 rounded-2xl bg-indigo-50 border border-indigo-100 px-4 py-3.5">
                  <p className="flex items-center gap-2 text-sm font-semibold text-indigo-800">
                    <Megaphone className="size-4 shrink-0" />
                    Grow our community together
                  </p>
                  <p className="mt-1 text-xs text-indigo-700 leading-relaxed">
                    Share this app with friends and family — every new member expands
                    your local network. Best of all, it&apos;s{' '}
                    <span className="font-semibold">completely free</span> for
                    everyone. No subscriptions, no hidden fees.
                  </p>
                </div>

                {/* ─── Actions ───────────────────────────────────────────────── */}
                <div className="mt-5 flex flex-col gap-3">

                  {/* Primary: Invite */}
                  <button
                    onClick={handleShare}
                    className="flex w-full items-center justify-center gap-2 rounded-2xl bg-indigo-600 py-3.5 text-sm font-semibold text-white transition-all hover:bg-indigo-700 active:scale-[0.98]"
                  >
                    <Share2 className="size-4" />
                    Invite friends — it&apos;s free
                  </button>

                  {/* Secondary: Connections */}
                  <button
                    onClick={() => router.push('/connections')}
                    className="flex w-full items-center justify-center gap-2 rounded-2xl border-2 border-indigo-200 bg-white py-3.5 text-sm font-semibold text-indigo-700 transition-all hover:bg-indigo-50 active:scale-[0.98]"
                  >
                    <Users className="size-4" />
                    View my connections
                  </button>

                  {/* Ghost: Back */}
                  <button
                    onClick={handleCancelAll}
                    className="py-2 text-sm font-medium text-gray-400 hover:text-gray-600 transition-colors"
                  >
                    Back to Discover
                  </button>
                </div>

                {/* Footer pill */}
                <div className="mt-5 flex items-center justify-center gap-2 rounded-full bg-gray-100 px-4 py-2.5">
                  <Calendar className="size-4 shrink-0 text-gray-400" />
                  <p className="text-xs text-gray-500">
                    Come back tomorrow for new people in your area
                  </p>
                </div>

              </div>
            </div>
          </Sheet>
        )}

      </div>{/* end content column */}
    </div>
  )
}
