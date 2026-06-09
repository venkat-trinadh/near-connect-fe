'use client'

import { usePathname, useRouter } from 'next/navigation'
import { toast } from 'sonner'

interface NavItem {
  label: string
  href: string
  icon: (active: boolean) => React.ReactNode
}

const NAV_ITEMS: NavItem[] = [
  {
    label: 'Discover',
    href: '/discover',
    icon: (active) => (
      <svg
        className={`size-6 ${active ? 'text-indigo-600' : 'text-gray-400'}`}
        viewBox="0 0 24 24"
        fill={active ? 'currentColor' : 'none'}
        stroke="currentColor"
        strokeWidth={active ? 0 : 1.8}
      >
        <circle cx="12" cy="12" r="3" />
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          d="M12 2a10 10 0 100 20A10 10 0 0012 2z"
          fill="none"
          stroke="currentColor"
          strokeWidth={1.8}
        />
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          d="M12 8v.01M12 16v.01M8 12h.01M16 12h.01"
          stroke={active ? 'white' : 'currentColor'}
          strokeWidth={2}
        />
      </svg>
    ),
  },
  {
    label: 'Connections',
    href: '/connections',
    icon: (active) => (
      <svg
        className={`size-6 ${active ? 'text-indigo-600' : 'text-gray-400'}`}
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth={1.8}
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2" />
        <circle cx="9" cy="7" r="4" />
        <path d="M23 21v-2a4 4 0 00-3-3.87M16 3.13a4 4 0 010 7.75" />
      </svg>
    ),
  },
  {
    label: 'Messages',
    href: '/messages',
    icon: (active) => (
      <svg
        className={`size-6 ${active ? 'text-indigo-600' : 'text-gray-400'}`}
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth={1.8}
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M21 15a2 2 0 01-2 2H7l-4 4V5a2 2 0 012-2h14a2 2 0 012 2z" />
      </svg>
    ),
  },
  {
    label: 'Calls',
    href: '/calls',
    icon: (active) => (
      <svg
        className={`size-6 ${active ? 'text-indigo-600' : 'text-gray-400'}`}
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth={1.8}
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M22 16.92v3a2 2 0 01-2.18 2 19.79 19.79 0 01-8.63-3.07A19.5 19.5 0 013.07 10.8 19.79 19.79 0 01.07 2.18 2 2 0 012 0h3a2 2 0 012 1.72c.127.96.361 1.903.7 2.81a2 2 0 01-.45 2.11L6.09 7.91a16 16 0 006 6l1.27-1.27a2 2 0 012.11-.45c.907.339 1.85.573 2.81.7A2 2 0 0122 16.92z" />
      </svg>
    ),
  },
  {
    label: 'Profile',
    href: '/profile',
    icon: (active) => (
      <svg
        className={`size-6 ${active ? 'text-indigo-600' : 'text-gray-400'}`}
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth={1.8}
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2" />
        <circle cx="12" cy="7" r="4" />
      </svg>
    ),
  },
]

export function BottomNav() {
  const pathname = usePathname()
  const router = useRouter()

  function handleNav(item: NavItem) {
    if (pathname === item.href) return
    if (item.href === '/discover' || item.href === '/connections' || item.href === '/messages') {
      router.push(item.href)
      return
    }
    toast.info(`${item.label} — coming soon!`, { duration: 2000 })
  }

  return (
    <nav className="shrink-0 border-t border-gray-100 bg-white shadow-[0_-1px_12px_rgba(0,0,0,0.06)] md:hidden">
      <div className="flex h-16 items-stretch">
        {NAV_ITEMS.map((item) => {
          const active = pathname === item.href
          return (
            <button
              key={item.href}
              onClick={() => handleNav(item)}
              className={[
                'flex flex-1 flex-col items-center justify-center gap-1 transition-colors',
                active
                  ? 'border-t-2 border-indigo-600 text-indigo-600'
                  : 'border-t-2 border-transparent text-gray-400 hover:text-gray-600',
              ].join(' ')}
              aria-label={item.label}
              aria-current={active ? 'page' : undefined}
            >
              {item.icon(active)}
              <span className={`text-[10px] font-medium ${active ? 'text-indigo-600' : 'text-gray-400'}`}>
                {item.label}
              </span>
            </button>
          )
        })}
      </div>
    </nav>
  )
}
