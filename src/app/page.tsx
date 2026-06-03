'use client'

import { useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { getToken, getStoredUser } from '@/lib/auth'

export default function HomePage() {
  const router = useRouter()

  useEffect(() => {
    const token = getToken()
    if (!token) {
      router.replace('/auth/welcome')
      return
    }
    const user = getStoredUser()
    if (user && !user.isPhoneVerified) {
      router.replace('/auth/phone')
      return
    }
    // Authenticated & phone verified — go to onboarding which handles resume + complete redirect
    router.replace('/onboarding')
  }, [router])

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#F8F9FF]">
      <svg className="size-6 animate-spin text-[#4648D4]" viewBox="0 0 24 24" fill="none">
        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
      </svg>
    </div>
  )
}
