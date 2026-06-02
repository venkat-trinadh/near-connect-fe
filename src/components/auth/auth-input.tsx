'use client'

import * as React from 'react'
import { cn } from '@/lib/utils'

interface AuthInputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label: string
  error?: string
  rightLabel?: React.ReactNode
}

export const AuthInput = React.forwardRef<HTMLInputElement, AuthInputProps>(
  ({ label, error, rightLabel, className, id, ...props }, ref) => {
    const inputId = id ?? label.toLowerCase().replace(/\s+/g, '-')

    return (
      <div className="flex flex-col gap-1.5">
        <div className="flex items-center justify-between">
          <label
            htmlFor={inputId}
            className="text-sm font-medium text-[#464554]"
          >
            {label}
          </label>
          {rightLabel}
        </div>
        <input
          ref={ref}
          id={inputId}
          aria-invalid={!!error}
          className={cn(
            'w-full rounded-lg border border-[#E2E8F0] bg-[#F8F9FF] px-3.5 py-2.5 text-sm text-[#0B1C30] placeholder:text-[#94A3B8]',
            'outline-none transition-all',
            'focus:border-[#4648D4] focus:ring-2 focus:ring-[#4648D4]/20',
            'disabled:cursor-not-allowed disabled:opacity-50',
            error && 'border-red-400 focus:border-red-400 focus:ring-red-400/20',
            className,
          )}
          {...props}
        />
        {error && (
          <p className="text-xs text-red-500" role="alert">
            {error}
          </p>
        )}
      </div>
    )
  },
)

AuthInput.displayName = 'AuthInput'
