'use client'

import * as React from 'react'
import Link from 'next/link'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { ArrowLeft, KeyRound, CheckCircle2 } from 'lucide-react'

import { api, ApiError } from '@/lib/api'
import { AuthInput } from '@/components/auth/auth-input'
import { NearConnectLogo } from '@/components/auth/near-connect-logo'

const schema = z.object({
  email: z.string().email('Enter a valid email address'),
})

type FormData = z.infer<typeof schema>

export default function ForgotPasswordPage() {
  const [sent, setSent] = React.useState(false)
  const [formError, setFormError] = React.useState('')
  const [sentEmail, setSentEmail] = React.useState('')

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<FormData>({ resolver: zodResolver(schema) })

  async function onSubmit(data: FormData) {
    setFormError('')
    try {
      await api.forgotPassword(data)
      setSentEmail(data.email)
      setSent(true)
    } catch (err) {
      if (err instanceof ApiError) {
        setFormError(err.message)
      } else {
        setFormError('Something went wrong. Please try again.')
      }
    }
  }

  return (
    <div className="flex min-h-screen flex-col bg-[#F8F9FF]">
      {/* Header */}
      <header className="flex items-center justify-between border-b border-[#E2E8F0] bg-white px-4 py-3 sm:px-6">
        <Link
          href="/auth/sign-in"
          className="flex size-9 items-center justify-center rounded-full text-[#464554] transition-colors hover:bg-[#F8F9FF]"
          aria-label="Go back"
        >
          <ArrowLeft className="size-5" />
        </Link>
        <NearConnectLogo size="sm" />
        <div className="w-9" />
      </header>

      {/* Content */}
      <main className="flex flex-1 items-center justify-center px-4 py-10 sm:px-6">
        <div className="w-full max-w-md">
          {/* Icon */}
          <div className="mb-6 flex flex-col items-center gap-4 text-center">
            <div className="flex size-16 items-center justify-center rounded-2xl bg-[#4648D4]/10">
              <KeyRound className="size-8 text-[#4648D4]" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-[#0B1C30]">Forgot Password?</h1>
              <p className="mt-1 text-sm text-[#94A3B8]">
                Enter your email and we&apos;ll send you a reset link.
              </p>
            </div>
          </div>

          {/* Card */}
          <div className="relative rounded-2xl border border-[#E2E8F0] bg-white p-14 shadow-sm">
            {/* Success overlay */}
            {sent && (
              <div className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-3 rounded-2xl bg-white p-6 text-center">
                <div className="flex size-14 items-center justify-center rounded-full bg-emerald-50">
                  <CheckCircle2 className="size-8 text-emerald-500" />
                </div>
                <div>
                  <p className="text-lg font-bold text-[#0B1C30]">Link Sent!</p>
                  <p className="mt-1 text-sm text-[#94A3B8]">
                    We sent a reset link to{' '}
                    <span className="font-medium text-[#0B1C30]">{sentEmail}</span>
                  </p>
                </div>
                <Link
                  href="/auth/check-email"
                  className="mt-2 flex w-full items-center justify-center rounded-lg bg-[#4648D4] py-2.5 text-sm font-semibold text-white transition-all hover:bg-[#3335b0]"
                >
                  Check Email
                </Link>
              </div>
            )}

            <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4" noValidate>
              <AuthInput
                label="Email Address"
                type="email"
                placeholder="name@company.com"
                autoComplete="email"
                {...register('email')}
                error={errors.email?.message}
              />

              {formError && (
                <div className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600" role="alert">
                  {formError}
                </div>
              )}

              <button
                type="submit"
                disabled={isSubmitting}
                className="flex w-full items-center justify-center rounded-lg bg-[#4648D4] py-3 text-sm font-semibold text-white shadow-sm shadow-[#4648D4]/30 transition-all hover:bg-[#3335b0] disabled:cursor-not-allowed disabled:opacity-60 active:scale-[0.98]"
              >
                {isSubmitting ? (
                  <span className="flex items-center gap-2">
                    <LoadingSpinner />
                    Sending...
                  </span>
                ) : (
                  'Send Reset Link'
                )}
              </button>
            </form>
          </div>

          <div className="mt-6 text-center">
            <Link
              href="/auth/sign-in"
              className="text-sm font-medium text-[#94A3B8] hover:text-[#4648D4] hover:underline"
            >
              Wait, I remember it! Back to Login
            </Link>
          </div>
        </div>
      </main>
    </div>
  )
}

function LoadingSpinner() {
  return (
    <svg className="size-4 animate-spin" viewBox="0 0 24 24" fill="none">
      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
    </svg>
  )
}
