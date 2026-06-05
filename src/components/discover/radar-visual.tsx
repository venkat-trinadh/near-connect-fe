'use client'

import { AvatarCircle } from './avatar-circle'

interface RadarVisualProps {
  /** Active = searching animation; false = ambient idle state */
  active: boolean
  /** Logged-in user's display name for the center avatar */
  userName?: string | null
  /** Logged-in user's avatarId for color seed */
  userAvatarId?: string | null
}

export function RadarVisual({ active, userName, userAvatarId }: RadarVisualProps) {
  return (
    <div className="relative flex items-center justify-center select-none">
      {/* ── Outer glow ring ─────────────────────────────────────────────── */}
      <div
        className="absolute rounded-full"
        style={{
          width: 280,
          height: 280,
          background: 'radial-gradient(circle, rgba(99,102,241,0.08) 0%, transparent 70%)',
        }}
      />

      {/* ── Static concentric guide rings ───────────────────────────────── */}
      <div
        className="absolute rounded-full border border-indigo-200/40"
        style={{ width: 260, height: 260 }}
      />
      <div
        className="absolute rounded-full border border-indigo-200/30"
        style={{ width: 190, height: 190 }}
      />
      <div
        className="absolute rounded-full border border-indigo-200/25"
        style={{ width: 120, height: 120 }}
      />

      {/* ── Ambient pulse rings (idle only) ─────────────────────────────── */}
      {!active && (
        <>
          <div
            className="absolute rounded-full border border-indigo-300/20 animate-ambient-pulse"
            style={{ width: 260, height: 260, animationDelay: '0s' }}
          />
          <div
            className="absolute rounded-full border border-indigo-300/15 animate-ambient-pulse"
            style={{ width: 190, height: 190, animationDelay: '1s' }}
          />
        </>
      )}

      {/* ── Active sonar rings ───────────────────────────────────────────── */}
      {active && (
        <>
          <div
            className="absolute rounded-full border-2 border-indigo-400/50 animate-sonar-1"
            style={{ width: 260, height: 260 }}
          />
          <div
            className="absolute rounded-full border-2 border-indigo-400/50 animate-sonar-2"
            style={{ width: 260, height: 260 }}
          />
          <div
            className="absolute rounded-full border-2 border-indigo-400/50 animate-sonar-3"
            style={{ width: 260, height: 260 }}
          />
        </>
      )}

      {/* ── Radar sweep (active only) ────────────────────────────────────── */}
      {active && (
        <div
          className="absolute rounded-full animate-radar-sweep"
          style={{
            width: 260,
            height: 260,
            background:
              'conic-gradient(from 0deg at 50% 50%, transparent 0deg, transparent 270deg, rgba(99,102,241,0.12) 300deg, rgba(99,102,241,0.28) 360deg)',
          }}
        />
      )}

      {/* ── Orbiting dots (active only) ──────────────────────────────────── */}
      {active && (
        <div className="absolute" style={{ width: 260, height: 260 }}>
          {/* Dot 1 */}
          <div className="absolute top-1/2 left-1/2 animate-orbit-1">
            <div className="size-2.5 rounded-full bg-indigo-400 shadow-sm shadow-indigo-400/50" />
          </div>

          {/* Dot 2 */}
          <div className="absolute top-1/2 left-1/2 animate-orbit-2">
            <div className="size-2 rounded-full bg-violet-400 shadow-sm shadow-violet-400/50" />
          </div>

          {/* Dot 3 */}
          <div className="absolute top-1/2 left-1/2 animate-orbit-3">
            <div className="size-3 rounded-full bg-indigo-300 shadow-sm shadow-indigo-300/60" />
          </div>
        </div>
      )}

      {/* ── Ambient floating dots (idle only) ───────────────────────────── */}
      {!active && (
        <>
          <div
            className="absolute animate-float-dot"
            style={{
              top: '12%',
              right: '18%',
              animationDelay: '0s',
            }}
          >
            <div className="size-2 rounded-full bg-indigo-300/60" />
          </div>
          <div
            className="absolute animate-float-dot"
            style={{
              bottom: '18%',
              left: '14%',
              animationDelay: '1.2s',
            }}
          >
            <div className="size-1.5 rounded-full bg-violet-300/50" />
          </div>
          <div
            className="absolute animate-float-dot"
            style={{
              top: '30%',
              left: '10%',
              animationDelay: '0.6s',
            }}
          >
            <div className="size-2.5 rounded-full bg-indigo-200/70" />
          </div>
        </>
      )}

      {/* ── Center avatar ────────────────────────────────────────────────── */}
      <div className={active ? 'animate-breathe' : ''}>
        <div
          className="relative flex items-center justify-center rounded-full bg-white shadow-lg shadow-indigo-200/60"
          style={{ width: 72, height: 72 }}
        >
          {/* Colored ring */}
          <div
            className="absolute inset-0 rounded-full"
            style={{
              background: 'linear-gradient(135deg, #6366F1 0%, #8B5CF6 100%)',
              padding: 2,
            }}
          >
            <div className="size-full rounded-full bg-white" />
          </div>

          {/* Avatar inside ring */}
          <div className="relative z-10">
            <AvatarCircle
              name={userName ?? 'Me'}
              avatarId={userAvatarId}
              size="lg"
            />
          </div>

          {/* Active indicator dot */}
          {active && (
            <div
              className="absolute -bottom-0.5 -right-0.5 size-4 rounded-full bg-emerald-400 border-2 border-white"
              style={{ boxShadow: '0 0 6px rgba(52,211,153,0.6)' }}
            />
          )}
        </div>
      </div>
    </div>
  )
}
