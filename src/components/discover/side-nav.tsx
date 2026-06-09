'use client'

import { usePathname, useRouter } from 'next/navigation'
import { toast } from 'sonner'
import {
  X,
  Compass,
  Users,
  MessageCircle,
  Phone,
  User,
  Settings,
} from 'lucide-react'
import { AvatarCircle } from './avatar-circle'

// ─── Shared nav item definition ───────────────────────────────────────────────

interface NavItem {
  label: string
  href: string
  Icon: React.ComponentType<{ className?: string }>
}

const MAIN_NAV: NavItem[] = [
  { label: 'Discover',      href: '/discover',      Icon: Compass       },
  { label: 'Connections',   href: '/connections',   Icon: Users         },
  { label: 'Messages',      href: '/messages',      Icon: MessageCircle },
  { label: 'Calls',         href: '/calls',         Icon: Phone         },
  { label: 'Profile',       href: '/profile',       Icon: User          },
]

const BOTTOM_NAV: NavItem[] = [
  { label: 'Settings', href: '/settings', Icon: Settings },
]

// ─── Shared nav action logic ──────────────────────────────────────────────────

function useNavAction(onClose?: () => void) {
  const pathname = usePathname()
  const router   = useRouter()

  return function handleNav(item: NavItem) {
    onClose?.()
    if (pathname === item.href) return
    if (item.href === '/discover' || item.href === '/connections' || item.href === '/messages') { router.push(item.href); return }
    toast.info(`${item.label} — coming soon!`, { duration: 2000 })
  }
}

// ─── Desktop sidebar (always-visible, xl+) ────────────────────────────────────

interface DesktopSidebarProps {
  userName?: string | null
}

export function DesktopSidebar({ userName }: DesktopSidebarProps) {
  const pathname = usePathname()
  const handleNav = useNavAction()

  return (
    <aside className="hidden xl:flex w-48 shrink-0 flex-col bg-white border-r border-gray-100 min-h-screen">

      {/* Logo */}
      <div className="px-4 pt-6 pb-4">
        <span className="text-sm font-bold text-gray-900 tracking-tight">NearConnect</span>
      </div>

      {/* Primary nav */}
      <nav className="flex flex-1 flex-col gap-0.5 px-2">
        {MAIN_NAV.map((item) => {
          const active = pathname === item.href
          return (
            <button
              key={item.href}
              onClick={() => handleNav(item)}
              className={[
                'flex w-full items-center gap-2.5 rounded-lg px-3 py-2.5 text-left transition-colors',
                active
                  ? 'bg-indigo-600 text-white'
                  : 'text-gray-500 hover:bg-gray-50 hover:text-gray-800',
              ].join(' ')}
              aria-current={active ? 'page' : undefined}
            >
              <item.Icon className="size-4 shrink-0" />
              <span className="text-[13px] font-medium leading-none">{item.label}</span>
            </button>
          )
        })}
      </nav>

      {/* Bottom nav (Settings) */}
      <div className="px-2 pb-2">
        {BOTTOM_NAV.map((item) => {
          const active = pathname === item.href
          return (
            <button
              key={item.href}
              onClick={() => handleNav(item)}
              className={[
                'flex w-full items-center gap-2.5 rounded-lg px-3 py-2.5 text-left transition-colors',
                active
                  ? 'bg-indigo-600 text-white'
                  : 'text-gray-500 hover:bg-gray-50 hover:text-gray-800',
              ].join(' ')}
            >
              <item.Icon className="size-4 shrink-0" />
              <span className="text-[13px] font-medium leading-none">{item.label}</span>
            </button>
          )
        })}
      </div>

      {/* User profile */}
      <div className="border-t border-gray-100 px-4 py-4">
        <div className="flex items-center gap-2.5">
          <AvatarCircle name={userName} size="sm" />
          <div className="min-w-0 flex-1">
            <p className="truncate text-xs font-semibold text-gray-900 leading-tight">
              {userName ?? 'User'}
            </p>
            <p className="text-[10px] text-gray-400 leading-tight mt-0.5">Premium Member</p>
          </div>
        </div>
      </div>
    </aside>
  )
}

// ─── Tablet side nav drawer (hamburger-toggled, md–xl) ────────────────────────

interface SideNavDrawerProps {
  open: boolean
  onClose: () => void
  userName?: string | null
}

export function SideNavDrawer({ open, onClose, userName }: SideNavDrawerProps) {
  const pathname = usePathname()
  const handleNav = useNavAction(onClose)
  const allItems = [...MAIN_NAV, ...BOTTOM_NAV]

  return (
    <>
      {/* Backdrop */}
      <div
        className={[
          'fixed inset-0 z-40 bg-black/40 backdrop-blur-sm transition-opacity duration-300',
          open ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none',
        ].join(' ')}
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Drawer panel */}
      <div
        className={[
          'fixed left-0 top-0 bottom-0 z-50 flex w-72 flex-col bg-white shadow-2xl',
          'transition-transform duration-300 ease-[cubic-bezier(0.32,0.72,0,1)]',
          open ? 'translate-x-0' : '-translate-x-full',
        ].join(' ')}
        role="dialog"
        aria-modal="true"
        aria-label="Navigation menu"
      >
        {/* Drawer header */}
        <div className="flex h-16 shrink-0 items-center justify-between border-b border-gray-100 px-5">
          <div className="flex items-center gap-2.5">
            <div className="flex size-8 items-center justify-center rounded-xl bg-indigo-600">
              <Compass className="size-4 text-white" />
            </div>
            <span className="text-base font-bold text-gray-900">NearConnect</span>
          </div>
          <button
            onClick={onClose}
            className="flex size-8 items-center justify-center rounded-full text-gray-400 transition-colors hover:bg-gray-100 hover:text-gray-600"
            aria-label="Close navigation"
          >
            <X className="size-4" />
          </button>
        </div>

        {/* Nav items */}
        <nav className="flex flex-1 flex-col gap-1 overflow-y-auto py-4 px-3">
          {allItems.map((item) => {
            const active = pathname === item.href
            return (
              <button
                key={item.href}
                onClick={() => handleNav(item)}
                className={[
                  'group flex w-full items-center gap-3.5 rounded-2xl px-4 py-3.5 text-left transition-all duration-150',
                  active
                    ? 'bg-indigo-50 text-indigo-700'
                    : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900',
                ].join(' ')}
                aria-current={active ? 'page' : undefined}
              >
                <div
                  className={[
                    'flex size-9 shrink-0 items-center justify-center rounded-xl transition-colors',
                    active ? 'bg-indigo-100' : 'bg-gray-100 group-hover:bg-gray-200',
                  ].join(' ')}
                >
                  <item.Icon className={`size-5 ${active ? 'text-indigo-600' : 'text-gray-400'}`} />
                </div>
                <span className={`text-sm font-semibold ${active ? 'text-indigo-700' : 'text-gray-700'}`}>
                  {item.label}
                </span>
                {active && <div className="ml-auto h-5 w-1 rounded-full bg-indigo-600" />}
              </button>
            )
          })}
        </nav>

        {/* Drawer footer — user */}
        <div className="shrink-0 border-t border-gray-100 px-5 py-4">
          <div className="flex items-center gap-3">
            <AvatarCircle name={userName} size="sm" />
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold text-gray-900">{userName ?? 'User'}</p>
              <p className="text-xs text-gray-400">Premium Member</p>
            </div>
          </div>
        </div>
      </div>
    </>
  )
}
