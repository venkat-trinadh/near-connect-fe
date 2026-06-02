'use client'

import { useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { getToken, removeToken } from '@/lib/auth'
import { NearConnectLogo } from '@/components/auth/near-connect-logo'

export default function DashboardPage() {
  const router = useRouter()

  useEffect(() => {
    if (!getToken()) router.replace('/auth/welcome')
  }, [router])

  function handleLogout() {
    removeToken()
    router.replace('/auth/welcome')
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-6 bg-[#F8F9FF] px-4">
      <NearConnectLogo size="lg" />
      <div className="rounded-2xl border border-[#E2E8F0] bg-white p-8 text-center shadow-sm max-w-sm w-full">
        <h1 className="text-xl font-bold text-[#0B1C30]">Welcome to NearConnect!</h1>
        <p className="mt-2 text-sm text-[#94A3B8]">
          Your dashboard is coming soon. Authentication is complete!
        </p>
        <button
          type="button"
          onClick={handleLogout}
          className="mt-6 w-full rounded-lg border border-[#E2E8F0] py-2.5 text-sm font-medium text-[#464554] transition-all hover:bg-[#F8F9FF]"
        >
          Sign Out
        </button>
      </div>
    </div>
  )
}
