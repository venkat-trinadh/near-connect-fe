'use client'

import * as React from 'react'
import { useRouter } from 'next/navigation'
import { getToken } from '@/lib/auth'

export default function OnboardingLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter()

  React.useEffect(() => {
    if (!getToken()) {
      router.replace('/auth/welcome')
    }
  }, [router])

  return <>{children}</>
}
