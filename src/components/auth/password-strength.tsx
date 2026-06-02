'use client'

import * as React from 'react'
import { cn } from '@/lib/utils'

type Strength = 0 | 1 | 2 | 3 | 4

function getStrength(password: string): Strength {
  if (!password) return 0
  let score = 0
  if (password.length >= 8) score++
  if (/[A-Z]/.test(password)) score++
  if (/[0-9]/.test(password)) score++
  if (/[^A-Za-z0-9]/.test(password)) score++
  return score as Strength
}

const LABELS: Record<Strength, string> = {
  0: '',
  1: 'Weak',
  2: 'Fair',
  3: 'Strong',
  4: 'Very Strong',
}

const COLORS: Record<Strength, string> = {
  0: 'bg-[#E2E8F0]',
  1: 'bg-red-400',
  2: 'bg-amber-400',
  3: 'bg-emerald-400',
  4: 'bg-emerald-500',
}

const TEXT_COLORS: Record<Strength, string> = {
  0: 'text-[#94A3B8]',
  1: 'text-red-500',
  2: 'text-amber-500',
  3: 'text-emerald-600',
  4: 'text-emerald-600',
}

interface PasswordStrengthProps {
  password: string
}

export function PasswordStrength({ password }: PasswordStrengthProps) {
  const strength = getStrength(password)

  if (!password) return null

  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex gap-1">
        {([1, 2, 3, 4] as const).map((level) => (
          <div
            key={level}
            className={cn(
              'h-1 flex-1 rounded-full transition-all duration-300',
              level <= strength ? COLORS[strength] : 'bg-[#E2E8F0]',
            )}
          />
        ))}
      </div>
      {strength > 0 && (
        <p className={cn('text-xs font-medium', TEXT_COLORS[strength])}>
          {LABELS[strength]}
        </p>
      )}
    </div>
  )
}
