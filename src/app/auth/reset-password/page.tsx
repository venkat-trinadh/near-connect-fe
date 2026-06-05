'use client'

import * as React from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import Link from 'next/link'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { ArrowLeft, ShieldCheck, Info } from 'lucide-react'

import { api, ApiError } from '@/lib/api'
import { PasswordInput } from '@/components/auth/password-input'
import { PasswordStrength } from '@/components/auth/password-strength'
import { NearConnectLogo } from '@/components/auth/near-connect-logo'

const schema = z
  .object({
    password: z
      .string()
      .min(8, 'Password must be at least 8 characters')
      .max(128, 'Password is too long')
      .regex(/[A-Z]/, 'Must contain at least one uppercase letter')
      .regex(/[a-z]/, 'Must contain at least one lowercase letter')
      .regex(/[0-9]/, 'Must contain at least one number'),
    confirmPassword: z.string().min(1, 'Please confirm your password'),
  })
  .refine((d) => d.password === d.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  })

type FormData = z.infer<typeof schema>

function ResetPasswordContent() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const token = searchParams.get('token') ?? ''
  const [formError, setFormError] = React.useState('')
  const [passwordValue, setPasswordValue] = React.useState('')

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<FormData>({ resolver: zodResolver(schema) })

  const password = watch('password', '')

  React.useEffect(() => {
    setPasswordValue(password ?? '')
  }, [password])

  if (!token) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 px-4 text-center">
        <p className="text-[#0B1C30] font-semibold">Invalid or missing reset token.</p>
        <Link href="/auth/forgot-password" className="text-sm text-[#4648D4] hover:underline">
          Request a new reset link
        </Link>
      </div>
    )
  }

  async function onSubmit(data: FormData) {
    setFormError('')
    try {
      await api.resetPassword({ token, password: data.password })
      router.push('/auth/reset-success')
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

      <main className="flex flex-1 items-center justify-center px-4 py-10 sm:px-6">
        <div className="w-full max-w-md">
          <div className="mb-6 flex flex-col items-center gap-4 text-center">
            <div className="flex size-16 items-center justify-center rounded-2xl bg-[#4648D4]/10">
              <ShieldCheck className="size-8 text-[#4648D4]" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-[#0B1C30]">Reset Password</h1>
              <p className="mt-1 text-sm text-[#94A3B8]">Create a new secure password.</p>
            </div>
          </div>

          <div className="rounded-2xl border border-[#E2E8F0] bg-white p-6 shadow-sm">
            <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4" noValidate>
              <div className="flex flex-col gap-1.5">
                <PasswordInput
                  label="New Password"
                  placeholder="Min. 8 characters"
                  autoComplete="new-password"
                  {...register('password')}
                  error={errors.password?.message}
                />
                <PasswordStrength password={passwordValue} />
              </div>

              <PasswordInput
                label="Confirm Password"
                placeholder="Re-enter your password"
                autoComplete="new-password"
                {...register('confirmPassword')}
                error={errors.confirmPassword?.message}
              />

              <div className="flex gap-2 rounded-lg bg-[#F8F9FF] p-3">
                <Info className="mt-0.5 size-4 shrink-0 text-[#4648D4]" />
                <p className="text-xs leading-relaxed text-[#94A3B8]">
                  Use 8+ characters with a mix of uppercase, lowercase, and numbers.
                </p>
              </div>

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
                    <svg className="size-4 animate-spin" viewBox="0 0 24 24" fill="none">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                    </svg>
                    Resetting...
                  </span>
                ) : (
                  'Reset Password'
                )}
              </button>
            </form>
          </div>
        </div>
      </main>
    </div>
  )
}

export default function ResetPasswordPage() {
  return (
    <React.Suspense fallback={<div className="flex min-h-screen items-center justify-center bg-[#F8F9FF]" />}>
      <ResetPasswordContent />
    </React.Suspense>
  )
}
