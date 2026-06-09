'use client'

import * as React from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { toast } from 'sonner'
import {
  Users,
  Menu,
  MoreVertical,
  UserCheck,
  Clock,
  Inbox,
  MessageCircle,
  UserX,
  X,
  CheckCircle2,
  Info,
  ChevronDown,
  MapPin,
  Briefcase,
  Languages,
  Calendar,
  User,
} from 'lucide-react'

import {
  api,
  ApiError,
  type Connection,
  type SentRequest,
  type IncomingRequest,
  type UserProfile,
} from '@/lib/api'
import { getToken, getStoredUser } from '@/lib/auth'
import { AvatarCircle } from '@/components/discover/avatar-circle'
import { BottomNav } from '@/components/discover/bottom-nav'
import { DesktopSidebar, SideNavDrawer } from '@/components/discover/side-nav'

// ─── Types ────────────────────────────────────────────────────────────────────

type Tab = 'connected' | 'requests' | 'sent'

// ─── Helpers ──────────────────────────────────────────────────────────────────

function timeAgo(dateStr: string): string {
  const diff = Date.now() - new Date(dateStr).getTime()
  const days = Math.floor(diff / 86_400_000)
  if (days === 0) return 'today'
  if (days === 1) return '1 day ago'
  if (days < 7) return `${days} days ago`
  const weeks = Math.floor(days / 7)
  if (weeks === 1) return '1 week ago'
  if (weeks < 5) return `${weeks} weeks ago`
  const months = Math.floor(days / 30)
  return months <= 1 ? '1 month ago' : `${months} months ago`
}

// ─── Shared interest tags ─────────────────────────────────────────────────────

function SharedTag({ label }: { label: string }) {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-700">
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

// ─── Tab bar ──────────────────────────────────────────────────────────────────

interface TabBarProps {
  active: Tab
  onChange: (t: Tab) => void
  requestCount: number
}

function TabBar({ active, onChange, requestCount }: TabBarProps) {
  const tabs: { id: Tab; label: string; Icon: React.ComponentType<{ className?: string }> }[] = [
    { id: 'connected', label: 'Connected', Icon: UserCheck },
    { id: 'requests', label: 'Requests', Icon: Inbox },
    { id: 'sent', label: 'Sent', Icon: Clock },
  ]

  return (
    <div className="flex shrink-0 border-b border-gray-100 bg-white">
      {tabs.map(({ id, label, Icon }) => {
        const isActive = active === id
        return (
          <button
            key={id}
            onClick={() => onChange(id)}
            className={[
              'relative flex flex-1 items-center justify-center gap-1.5 py-3 text-sm font-semibold transition-colors',
              isActive ? 'text-indigo-600' : 'text-gray-400 hover:text-gray-600',
            ].join(' ')}
          >
            <Icon className="size-4 shrink-0" />
            <span>{label}</span>
            {id === 'requests' && requestCount > 0 && (
              <span className="flex h-4 min-w-4 items-center justify-center rounded-full bg-indigo-600 px-1 text-[10px] font-bold text-white">
                {requestCount}
              </span>
            )}
            {isActive && (
              <span className="absolute bottom-0 left-0 right-0 h-0.5 rounded-t-full bg-indigo-600" />
            )}
          </button>
        )
      })}
    </div>
  )
}

// ─── Empty state ──────────────────────────────────────────────────────────────

function EmptyState({ tab }: { tab: Tab }) {
  const configs = {
    connected: {
      icon: <Users className="size-10 text-gray-300" />,
      title: 'No connections yet',
      body: "When someone accepts your request or you accept theirs, they'll appear here.",
    },
    requests: {
      icon: <Inbox className="size-10 text-gray-300" />,
      title: 'No pending requests',
      body: 'When someone sends you a connection request, it will show up here.',
    },
    sent: {
      icon: <Clock className="size-10 text-gray-300" />,
      title: 'No sent requests',
      body: "Requests you've sent that haven't been accepted yet will appear here.",
    },
  }
  const { icon, title, body } = configs[tab]
  return (
    <div className="flex flex-1 flex-col items-center justify-center px-6 py-16 text-center">
      <div className="mb-4 flex size-20 items-center justify-center rounded-full bg-gray-50">
        {icon}
      </div>
      <p className="text-base font-semibold text-gray-700">{title}</p>
      <p className="mt-1.5 max-w-xs text-sm leading-relaxed text-gray-400">{body}</p>
    </div>
  )
}

// ─── Spinner ──────────────────────────────────────────────────────────────────

function Spinner() {
  return (
    <div className="flex flex-1 items-center justify-center py-16">
      <div className="relative size-10">
        <div className="absolute inset-0 rounded-full border-4 border-indigo-100" />
        <div className="absolute inset-0 animate-spin rounded-full border-4 border-transparent border-t-indigo-600" />
      </div>
    </div>
  )
}

// ─── Connected tab ────────────────────────────────────────────────────────────

interface ConnectedTabProps {
  connections: Connection[]
  loading: boolean
  onViewProfile: (c: Connection) => void
  onRemove: (c: Connection) => void
}

function ConnectedTab({ connections, loading, onViewProfile, onRemove }: ConnectedTabProps) {
  const router = useRouter()
  const [openMenuId, setOpenMenuId] = React.useState<number | null>(null)

  if (loading) return <Spinner />
  if (connections.length === 0) return <EmptyState tab="connected" />

  return (
    <div className="flex flex-col gap-3 px-4 py-4 md:px-6">
      {/* List header */}
      <div className="flex items-center justify-between">
        <p className="text-sm text-gray-500">
          <span className="font-semibold text-gray-800">{connections.length}</span>{' '}
          {connections.length === 1 ? 'connection' : 'connections'}
        </p>
        <div className="flex items-center gap-1 text-xs font-semibold text-indigo-600">
          Sort: Recent
          <ChevronDown className="size-3.5" />
        </div>
      </div>

      {connections.map((conn) => (
        <div
          key={conn.requestId}
          className={[
            'relative flex items-center gap-3 rounded-xl border bg-white p-3.5 shadow-sm transition-all',
            openMenuId === conn.requestId
              ? 'border-indigo-200 shadow-[0_0_0_1px_rgba(70,72,212,0.1),0_1px_2px_0_rgba(0,0,0,0.05)]'
              : 'border-gray-100',
          ].join(' ')}
        >
          <AvatarCircle name={conn.user.displayName} size="md" ringClass="ring-2 ring-white shadow-sm" />

          <div className="min-w-0 flex-1">
            <p className="truncate font-semibold text-gray-900">
              {conn.user.displayName ?? 'Unknown'}
            </p>
            {conn.user.locationArea && (
              <p className="truncate text-sm text-gray-400">{conn.user.locationArea}</p>
            )}
          </div>

          {/* Actions */}
          <div className="flex shrink-0 items-center gap-1.5">
            <button
              onClick={() => router.push(`/messages/${conn.user.id}`)}
              className="flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-indigo-700 active:scale-[0.97]"
            >
              <MessageCircle className="size-3.5" />
              Message
            </button>

            {/* 3-dot menu */}
            <div className="relative">
              <button
                onClick={(e) => {
                  e.stopPropagation()
                  setOpenMenuId(openMenuId === conn.requestId ? null : conn.requestId)
                }}
                className={[
                  'flex size-8 items-center justify-center rounded-lg transition-colors',
                  openMenuId === conn.requestId
                    ? 'bg-gray-100 text-gray-600'
                    : 'text-gray-400 hover:bg-gray-100 hover:text-gray-600',
                ].join(' ')}
                aria-label="More options"
              >
                <MoreVertical className="size-4" />
              </button>

              {/* Dropdown — pixel-accurate to Figma node 9:369 */}
              {openMenuId === conn.requestId && (
                <div
                  className="absolute right-0 top-9 z-20 w-40 overflow-hidden rounded-xl border border-gray-100 bg-white shadow-[0_10px_15px_-3px_rgba(0,0,0,0.1),0_4px_6px_-4px_rgba(0,0,0,0.1)]"
                  onClick={(e) => e.stopPropagation()}
                >
                  {/* View Profile */}
                  <button
                    onClick={() => { setOpenMenuId(null); onViewProfile(conn) }}
                    className="flex w-full items-center gap-2 px-4 py-2.5 text-sm text-gray-800 hover:bg-gray-50 transition-colors"
                  >
                    <User className="size-[13px] shrink-0 text-gray-500" />
                    View Profile
                  </button>
                  <div className="h-px bg-gray-100" />
                  {/* Remove */}
                  <button
                    onClick={() => { setOpenMenuId(null); onRemove(conn) }}
                    className="flex w-full items-center gap-2 px-4 py-2.5 text-sm text-red-500 hover:bg-red-50 transition-colors"
                  >
                    <UserX className="size-[13px] shrink-0" />
                    Remove
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      ))}
    </div>
  )
}

// ─── Requests tab (incoming) ──────────────────────────────────────────────────

interface RequestsTabProps {
  requests: IncomingRequest[]
  loading: boolean
  actioning: number | null
  onAccept: (r: IncomingRequest) => void
  onDecline: (r: IncomingRequest) => void
}

function RequestsTab({ requests, loading, actioning, onAccept, onDecline }: RequestsTabProps) {
  if (loading) return <Spinner />
  if (requests.length === 0) return <EmptyState tab="requests" />

  return (
    <div className="flex flex-col gap-3 px-4 py-4 md:px-6">
      {requests.map((req) => (
        <div key={req.requestId} className="rounded-xl border border-gray-100 bg-white p-4 shadow-sm">
          <div className="flex items-start gap-3">
            <AvatarCircle
              name={req.from.displayName}
              size="md"
              ringClass="ring-2 ring-indigo-100 shadow-sm"
            />
            <div className="min-w-0 flex-1">
              <p className="font-semibold text-gray-900">{req.from.displayName ?? 'Unknown'}</p>
              {req.from.locationArea && (
                <p className="text-sm text-gray-400">{req.from.locationArea}</p>
              )}
              <p className="mt-0.5 text-xs text-gray-400">{timeAgo(req.sentAt)}</p>
            </div>
          </div>

          <div className="mt-3 flex gap-2">
            <button
              disabled={actioning === req.requestId}
              onClick={() => onAccept(req)}
              className="flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-indigo-600 py-2 text-sm font-semibold text-white transition-all hover:bg-indigo-700 disabled:opacity-60 active:scale-[0.97]"
            >
              {actioning === req.requestId
                ? <div className="size-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />
                : <CheckCircle2 className="size-4" />}
              Accept
            </button>
            <button
              disabled={actioning === req.requestId}
              onClick={() => onDecline(req)}
              className="flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-gray-200 bg-gray-50 py-2 text-sm font-semibold text-gray-600 transition-all hover:bg-gray-100 disabled:opacity-60 active:scale-[0.97]"
            >
              <X className="size-4" />
              Decline
            </button>
          </div>
        </div>
      ))}
    </div>
  )
}

// ─── Sent tab ─────────────────────────────────────────────────────────────────

interface SentTabProps {
  requests: SentRequest[]
  loading: boolean
  cancelling: number | null
  confirmCancel: number | null
  onCancelClick: (r: SentRequest) => void
  onConfirmCancel: (r: SentRequest) => void
  onKeep: () => void
}

function SentTab({
  requests, loading, cancelling, confirmCancel,
  onCancelClick, onConfirmCancel, onKeep,
}: SentTabProps) {
  if (loading) return <Spinner />
  if (requests.length === 0) return <EmptyState tab="sent" />

  return (
    <div className="flex flex-col gap-3 px-4 py-4 md:px-6">
      <div className="flex items-center justify-between">
        <p className="text-sm text-gray-500">
          <span className="font-semibold text-gray-800">{requests.length}</span>{' '}
          pending {requests.length === 1 ? 'request' : 'requests'}
        </p>
      </div>

      {requests.map((req) => (
        <div
          key={req.requestId}
          className={[
            'relative overflow-hidden rounded-xl border bg-white shadow-sm transition-all',
            confirmCancel === req.requestId ? 'border-red-200' : 'border-gray-100',
          ].join(' ')}
        >
          <div className="flex items-center gap-3 p-4">
            <div className={confirmCancel === req.requestId ? 'opacity-50' : ''}>
              <AvatarCircle name={req.to.displayName} size="md" ringClass="ring-2 ring-white shadow-sm" />
            </div>
            <div className={['min-w-0 flex-1', confirmCancel === req.requestId ? 'opacity-50' : ''].join(' ')}>
              <p className="truncate font-semibold text-gray-900">{req.to.displayName ?? 'Unknown'}</p>
              <p className="text-xs text-gray-400">Sent {timeAgo(req.sentAt)}</p>
            </div>
            <button
              disabled={cancelling === req.requestId}
              onClick={() => onCancelClick(req)}
              className="shrink-0 rounded-lg border border-gray-200 bg-gray-50 px-3 py-1.5 text-xs font-semibold text-gray-500 transition-colors hover:bg-gray-100 disabled:opacity-50"
            >
              Cancel
            </button>
          </div>

          {confirmCancel === req.requestId && (
            <div className="absolute inset-0 flex items-center justify-between gap-3 rounded-xl bg-white/95 px-4 backdrop-blur-sm">
              <p className="text-sm font-semibold text-gray-800">Cancel this request?</p>
              <div className="flex gap-2">
                <button
                  disabled={cancelling === req.requestId}
                  onClick={() => onConfirmCancel(req)}
                  className="flex items-center gap-1 rounded-lg bg-red-500 px-3 py-1.5 text-xs font-bold text-white transition-colors hover:bg-red-600 disabled:opacity-60"
                >
                  {cancelling === req.requestId
                    ? <div className="size-3 animate-spin rounded-full border-2 border-white/30 border-t-white" />
                    : null}
                  Yes, cancel
                </button>
                <button
                  onClick={onKeep}
                  className="rounded-lg border border-gray-200 bg-white px-3 py-1.5 text-xs font-semibold text-gray-700 transition-colors hover:bg-gray-50"
                >
                  Keep
                </button>
              </div>
            </div>
          )}
        </div>
      ))}

      <div className="mt-1 flex gap-3 rounded-xl border border-gray-100 bg-gray-50 p-4">
        <Info className="mt-0.5 size-4 shrink-0 text-gray-400" />
        <div>
          <p className="text-sm font-semibold text-gray-700">Requests expire automatically</p>
          <p className="mt-0.5 text-xs leading-relaxed text-gray-500">
            Sent requests not accepted within 14 days are automatically removed.
          </p>
        </div>
      </div>
    </div>
  )
}

// ─── View Profile bottom sheet ────────────────────────────────────────────────
// Design: mirrors the Discover profile sheet exactly.

interface ViewProfileSheetProps {
  connection: Connection | null
  onClose: () => void
}

function ViewProfileSheet({ connection, onClose }: ViewProfileSheetProps) {
  const [profile, setProfile] = React.useState<UserProfile | null>(null)
  const [loading, setLoading] = React.useState(false)
  const [error, setError] = React.useState<string | null>(null)

  // Fetch whenever the target connection changes
  React.useEffect(() => {
    if (!connection) { setProfile(null); setError(null); return }
    setLoading(true)
    setError(null)
    api.getUserProfile(connection.user.id)
      .then((res) => setProfile(res.data))
      .catch((err) => setError(err instanceof ApiError ? err.message : 'Failed to load profile.'))
      .finally(() => setLoading(false))
  }, [connection])

  if (!connection) return null

  return (
    <>
      {/* Backdrop */}
      <div
        className="fixed inset-0 z-30 bg-black/50 backdrop-blur-[2px] animate-fade-overlay"
        onClick={onClose}
      />

      {/* Sheet — same max-width / animation as Discover profile sheet */}
      <div
        className="fixed inset-x-0 bottom-0 z-40 mx-auto flex max-w-[448px] flex-col rounded-t-3xl bg-white animate-sheet-up"
        style={{ maxHeight: '88vh' }}
      >
        {/* Drag handle */}
        <div className="flex justify-center pb-2 pt-3">
          <div className="h-1 w-10 rounded-full bg-gray-300" />
        </div>

        {/* Close button */}
        <button
          onClick={onClose}
          className="absolute right-4 top-10 z-10 flex size-8 items-center justify-center rounded-full bg-gray-100 text-gray-500 hover:bg-gray-200 transition-colors"
        >
          <X className="size-4" />
        </button>

        {/* Loading state */}
        {loading && (
          <div className="flex flex-1 items-center justify-center py-16">
            <div className="relative size-10">
              <div className="absolute inset-0 rounded-full border-4 border-indigo-100" />
              <div className="absolute inset-0 animate-spin rounded-full border-4 border-transparent border-t-indigo-600" />
            </div>
          </div>
        )}

        {/* Error state */}
        {!loading && error && (
          <div className="flex flex-1 flex-col items-center justify-center px-6 py-12 text-center">
            <p className="text-sm text-gray-500">{error}</p>
            <button
              onClick={onClose}
              className="mt-4 rounded-xl bg-indigo-600 px-6 py-2 text-sm font-semibold text-white"
            >
              Close
            </button>
          </div>
        )}

        {/* Profile content */}
        {!loading && profile && (
          <div className="overflow-y-auto">
            {/* Header — avatar + name + username + area */}
            <div className="border-b border-gray-100 px-5 pb-4 pt-4">
              <div className="flex items-start gap-4">
                <div className="relative shrink-0">
                  <AvatarCircle
                    name={profile.name}
                    avatarId={profile.avatarId}
                    size="xl"
                    ringClass="ring-4 ring-white shadow-lg"
                  />
                  {profile.verified && (
                    <div className="absolute -bottom-1 -right-1 flex size-6 items-center justify-center rounded-full border-2 border-white bg-emerald-500">
                      <CheckCircle2 className="size-3.5 text-white" />
                    </div>
                  )}
                </div>
                <div className="min-w-0 flex-1 pt-1">
                  {profile.distance && (
                    <div className="mb-1.5 inline-flex items-center gap-1 rounded-full border border-indigo-100 bg-indigo-50 px-2.5 py-1">
                      <MapPin className="size-3 text-indigo-500" />
                      <span className="text-xs font-semibold text-indigo-700">{profile.distance} away</span>
                    </div>
                  )}
                  <h2 className="truncate text-xl font-bold text-gray-900">{profile.name ?? 'Unknown'}</h2>
                  {profile.username && (
                    <p className="font-mono text-sm text-indigo-400">@{profile.username}</p>
                  )}
                </div>
              </div>
              {/* Badges */}
              <div className="mt-3 flex flex-wrap gap-2">
                {profile.verified && (
                  <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-700">
                    <CheckCircle2 className="size-3 text-emerald-500" />Verified
                  </span>
                )}
                <span className="inline-flex items-center gap-1 rounded-full bg-gray-100 px-2.5 py-1 text-xs font-medium text-gray-600">
                  <MapPin className="size-3 text-gray-400" />{profile.area}
                </span>
              </div>
            </div>

            {/* About */}
            {profile.bio && (
              <div className="border-b border-gray-100 px-5 py-4">
                <p className="mb-2 text-[10px] font-bold uppercase tracking-widest text-gray-400">About</p>
                <p className="text-sm leading-relaxed text-gray-700">{profile.bio}</p>
              </div>
            )}

            {/* Shared interests */}
            {profile.sharedInterests.length > 0 && (
              <div className="border-b border-gray-100 px-5 py-4">
                <div className="mb-3 flex items-center justify-between">
                  <p className="text-[10px] font-bold uppercase tracking-widest text-gray-400">Shared Interests</p>
                  <span className="rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700">
                    {profile.sharedInterests.length} in common
                  </span>
                </div>
                <div className="flex flex-wrap gap-2">
                  {profile.sharedInterests.map((tag) => <SharedTag key={tag} label={tag} />)}
                </div>
              </div>
            )}

            {/* Other interests */}
            {profile.otherInterests.length > 0 && (
              <div className="border-b border-gray-100 px-5 py-4">
                <p className="mb-3 text-[10px] font-bold uppercase tracking-widest text-gray-400">Other Interests</p>
                <div className="flex flex-wrap gap-2">
                  {profile.otherInterests.map((tag) => <OtherTag key={tag} label={tag} />)}
                </div>
              </div>
            )}

            {/* Details — occupation / languages / joined */}
            <div className="space-y-3 border-b border-gray-100 px-5 py-4">
              {profile.occupation && (
                <div className="flex items-center gap-3">
                  <div className="flex size-8 shrink-0 items-center justify-center rounded-xl bg-indigo-50">
                    <Briefcase className="size-4 text-indigo-500" />
                  </div>
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-wider text-gray-400">Occupation</p>
                    <p className="text-sm font-medium text-gray-800">{profile.occupation}</p>
                  </div>
                </div>
              )}
              {profile.languages.length > 0 && (
                <div className="flex items-center gap-3">
                  <div className="flex size-8 shrink-0 items-center justify-center rounded-xl bg-violet-50">
                    <Languages className="size-4 text-violet-500" />
                  </div>
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-wider text-gray-400">Languages</p>
                    <p className="text-sm font-medium text-gray-800">{profile.languages.join(', ')}</p>
                  </div>
                </div>
              )}
              <div className="flex items-center gap-3">
                <div className="flex size-8 shrink-0 items-center justify-center rounded-xl bg-amber-50">
                  <Calendar className="size-4 text-amber-500" />
                </div>
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-wider text-gray-400">Joined</p>
                  <p className="text-sm font-medium text-gray-800">{profile.joined}</p>
                </div>
              </div>
            </div>

            <div className="h-6" />
          </div>
        )}
      </div>
    </>
  )
}

// ─── Remove Connection bottom sheet ──────────────────────────────────────────
// Pixel-accurate to Figma node 9:437.

interface RemoveSheetProps {
  connection: Connection | null
  removing: boolean
  onConfirm: () => void
  onCancel: () => void
}

function RemoveSheet({ connection, removing, onConfirm, onCancel }: RemoveSheetProps) {
  if (!connection) return null
  const name = connection.user.displayName ?? 'this person'
  const firstName = name.split(' ')[0]

  return (
    <>
      {/* Backdrop — rgba(0,0,0,0.4) per Figma fill_156GIX */}
      <div
        className="fixed inset-0 z-30 bg-black/40"
        onClick={onCancel}
      />

      {/* Sheet — Figma: borderRadius 24 24 0 0, padding 12px top, gap 24px */}
      <div className="fixed inset-x-0 bottom-0 z-40 mx-auto flex max-w-[448px] flex-col items-center gap-6 rounded-t-[24px] bg-white pb-0 pt-3 animate-sheet-up">

        {/* Handle — Figma: 48×6px, rgba(199,196,215,0.5) */}
        <div
          className="h-1.5 w-12 rounded-full"
          style={{ backgroundColor: 'rgba(199,196,215,0.5)' }}
        />

        {/* Content — px-8 pb-12 per Figma: padding 0 32px 48px */}
        <div className="flex w-full flex-col items-stretch gap-8 px-8 pb-12">

          {/* Icon + title + body */}
          <div className="flex flex-col items-center gap-2">
            {/* Icon circle — Figma fill_B3U58D: #FFDAD6, 64×64 */}
            <div
              className="flex size-16 items-center justify-center rounded-full"
              style={{ backgroundColor: '#FFDAD6' }}
            >
              <UserX className="size-[26px]" style={{ color: '#93000A' }} />
            </div>

            {/* Title — Plus Jakarta Sans SemiBold 24px, #1B1B23 */}
            <h2
              className="mt-2 text-center text-2xl font-semibold text-[#1B1B23]"
              style={{ fontFamily: 'var(--font-jakarta), system-ui, sans-serif' }}
            >
              Remove Connection?
            </h2>

            {/* Body — Inter Regular 16px centered, #464554 */}
            <p className="text-center text-base leading-6 text-[#464554]">
              Are you sure you want to remove{' '}
              <span className="font-semibold">{firstName}</span>{' '}
              from your connections?
            </p>
          </div>

          {/* Buttons — gap 16px, full-width, stacked */}
          <div className="flex flex-col gap-4">
            {/* Remove Connection — Figma fill_1FJHDW: #EF4444 */}
            <button
              disabled={removing}
              onClick={onConfirm}
              className="flex w-full items-center justify-center rounded-xl py-4 text-sm font-semibold text-white shadow-[0_2px_4px_-2px_rgba(0,0,0,0.1),0_4px_6px_-1px_rgba(0,0,0,0.1)] transition-all hover:opacity-90 disabled:opacity-60 active:scale-[0.98]"
              style={{ backgroundColor: '#EF4444' }}
            >
              {removing
                ? <div className="size-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />
                : 'Remove Connection'}
            </button>

            {/* Cancel — Figma fill_7BBY3G: #DEE2EF, text fill_NOZY5Z: #60646F */}
            <button
              onClick={onCancel}
              className="flex w-full items-center justify-center rounded-xl py-4 text-sm font-semibold transition-all hover:opacity-90 active:scale-[0.98]"
              style={{ backgroundColor: '#DEE2EF', color: '#60646F' }}
            >
              Cancel
            </button>
          </div>
        </div>
      </div>
    </>
  )
}

// ─── Main page ────────────────────────────────────────────────────────────────

function ConnectionsContent() {
  const router = useRouter()
  const searchParams = useSearchParams()

  const [userName, setUserName] = React.useState<string | null>(null)
  const [tab, setTab] = React.useState<Tab>(() => {
    const t = searchParams.get('tab')
    return t === 'requests' || t === 'sent' || t === 'connected' ? t : 'connected'
  })
  const [sideNavOpen, setSideNavOpen] = React.useState(false)

  // Data
  const [connections, setConnections] = React.useState<Connection[]>([])
  const [incoming, setIncoming] = React.useState<IncomingRequest[]>([])
  const [sent, setSent] = React.useState<SentRequest[]>([])

  // Loading
  const [loadingConnected, setLoadingConnected] = React.useState(false)
  const [loadingIncoming, setLoadingIncoming] = React.useState(false)
  const [loadingSent, setLoadingSent] = React.useState(false)

  // Action states
  const [actioningRequest, setActioningRequest] = React.useState<number | null>(null)
  const [cancellingRequest, setCancellingRequest] = React.useState<number | null>(null)
  const [confirmCancelId, setConfirmCancelId] = React.useState<number | null>(null)

  // Overlay states
  const [profileTarget, setProfileTarget] = React.useState<Connection | null>(null)
  const [removeTarget, setRemoveTarget] = React.useState<Connection | null>(null)
  const [removing, setRemoving] = React.useState(false)

  // ── Auth guard ────────────────────────────────────────────────────────────

  React.useEffect(() => {
    const token = getToken()
    if (!token) { router.replace('/auth/welcome'); return }
    const stored = getStoredUser()
    setUserName(stored?.fullName ?? null)
  }, [router])

  // ── Fetch on tab change ───────────────────────────────────────────────────

  React.useEffect(() => {
    if (tab === 'connected') fetchConnected()
    if (tab === 'requests') fetchIncoming()
    if (tab === 'sent') fetchSent()
  }, [tab]) // eslint-disable-line react-hooks/exhaustive-deps

  // Badge count on mount
  React.useEffect(() => { fetchIncoming() }, []) // eslint-disable-line react-hooks/exhaustive-deps

  async function fetchConnected() {
    setLoadingConnected(true)
    try {
      const res = await api.listConnections()
      setConnections(res.data ?? [])
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : 'Failed to load connections.')
    } finally { setLoadingConnected(false) }
  }

  async function fetchIncoming() {
    setLoadingIncoming(true)
    try {
      const res = await api.listIncomingRequests()
      setIncoming(res.data ?? [])
    } catch (err) {
      if (tab === 'requests') toast.error(err instanceof ApiError ? err.message : 'Failed to load requests.')
    } finally { setLoadingIncoming(false) }
  }

  async function fetchSent() {
    setLoadingSent(true)
    try {
      const res = await api.listSentRequests()
      setSent(res.data ?? [])
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : 'Failed to load sent requests.')
    } finally { setLoadingSent(false) }
  }

  // ── Accept / Decline ──────────────────────────────────────────────────────

  async function handleAccept(req: IncomingRequest) {
    setActioningRequest(req.requestId)
    try {
      await api.acceptRequest(req.requestId)
      toast.success(`Connected with ${req.from.displayName ?? 'them'}!`)
      setIncoming((prev) => prev.filter((r) => r.requestId !== req.requestId))
      api.listConnections().then((res) => setConnections(res.data ?? [])).catch(() => null)
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : 'Failed to accept request.')
    } finally { setActioningRequest(null) }
  }

  async function handleDecline(req: IncomingRequest) {
    setActioningRequest(req.requestId)
    try {
      await api.rejectRequest(req.requestId)
      toast.success('Request declined.')
      setIncoming((prev) => prev.filter((r) => r.requestId !== req.requestId))
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : 'Failed to decline request.')
    } finally { setActioningRequest(null) }
  }

  // ── Cancel sent ───────────────────────────────────────────────────────────

  function handleCancelClick(req: SentRequest) { setConfirmCancelId(req.requestId) }

  async function handleConfirmCancel(req: SentRequest) {
    setCancellingRequest(req.requestId)
    try {
      await api.cancelSentRequest(req.requestId)
      toast.success('Request cancelled.')
      setSent((prev) => prev.filter((r) => r.requestId !== req.requestId))
      setConfirmCancelId(null)
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : 'Failed to cancel request.')
    } finally { setCancellingRequest(null) }
  }

  // ── Remove connection — calls DELETE /connections/:requestId ──────────────

  async function handleRemoveConfirm() {
    if (!removeTarget) return
    setRemoving(true)
    try {
      await api.removeConnection(removeTarget.requestId)  // DELETE /connections/:requestId
      toast.success(`Removed ${removeTarget.user.displayName ?? 'connection'}.`)
      setConnections((prev) => prev.filter((c) => c.requestId !== removeTarget.requestId))
      setRemoveTarget(null)
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : 'Failed to remove connection.')
    } finally { setRemoving(false) }
  }

  // ─── Render ───────────────────────────────────────────────────────────────

  return (
    <div className="flex min-h-screen bg-[#F2F4F8]">

      {/* Desktop persistent sidebar */}
      <DesktopSidebar userName={userName} />

      {/* Tablet slide-in drawer */}
      <div className="xl:hidden">
        <SideNavDrawer open={sideNavOpen} onClose={() => setSideNavOpen(false)} userName={userName} />
      </div>

      {/* ── Content column ──────────────────────────────────────────────────── */}
      <div className="flex flex-1 flex-col min-h-screen overflow-hidden bg-[#F2F4F8]">

        {/* Header */}
        <header className="flex h-14 shrink-0 items-center justify-between border-b border-gray-200/70 bg-white px-4">
          <div className="flex items-center gap-3">
            <button
              className="hidden md:flex xl:hidden size-9 items-center justify-center rounded-xl text-gray-500 transition-colors hover:bg-gray-100"
              onClick={() => setSideNavOpen(true)}
              aria-label="Open navigation"
            >
              <Menu className="size-5" />
            </button>
            <div>
              <h1 className="text-lg font-bold text-gray-900 leading-tight">Connections</h1>
              <p className="hidden md:block xl:hidden text-[11px] text-gray-400 leading-none -mt-0.5">
                Your network
              </p>
            </div>
          </div>
          <div className="xl:hidden">
            <AvatarCircle name={userName} size="sm" ringClass="ring-2 ring-indigo-200 ring-offset-1" />
          </div>
        </header>

        {/* Tabs */}
        <TabBar active={tab} onChange={setTab} requestCount={incoming.length} />

        {/* Content */}
        <main className="flex flex-1 flex-col overflow-y-auto">
          <div className="mx-auto w-full max-w-2xl flex-1">
            {tab === 'connected' && (
              <ConnectedTab
                connections={connections}
                loading={loadingConnected}
                onViewProfile={(c) => setProfileTarget(c)}
                onRemove={(c) => setRemoveTarget(c)}
              />
            )}
            {tab === 'requests' && (
              <RequestsTab
                requests={incoming}
                loading={loadingIncoming}
                actioning={actioningRequest}
                onAccept={handleAccept}
                onDecline={handleDecline}
              />
            )}
            {tab === 'sent' && (
              <SentTab
                requests={sent}
                loading={loadingSent}
                cancelling={cancellingRequest}
                confirmCancel={confirmCancelId}
                onCancelClick={handleCancelClick}
                onConfirmCancel={handleConfirmCancel}
                onKeep={() => setConfirmCancelId(null)}
              />
            )}
          </div>
        </main>

        {/* Bottom nav (mobile only) */}
        <BottomNav />
      </div>

      {/* ── View Profile bottom sheet ──────────────────────────────────────── */}
      <ViewProfileSheet
        connection={profileTarget}
        onClose={() => setProfileTarget(null)}
      />

      {/* ── Remove Connection bottom sheet ────────────────────────────────── */}
      <RemoveSheet
        connection={removeTarget}
        removing={removing}
        onConfirm={handleRemoveConfirm}
        onCancel={() => setRemoveTarget(null)}
      />
    </div>
  )
}

export default function ConnectionsPage() {
  return (
    <React.Suspense>
      <ConnectionsContent />
    </React.Suspense>
  )
}
