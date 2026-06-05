'use client'

import * as React from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { ArrowLeft } from 'lucide-react'

import { api, ApiError } from '@/lib/api'
import { setToken, setStoredUser } from '@/lib/auth'
import { AuthInput } from '@/components/auth/auth-input'
import { PasswordInput } from '@/components/auth/password-input'
import { PasswordStrength } from '@/components/auth/password-strength'
import { GoogleButton } from '@/components/auth/google-button'
import { AuthDivider } from '@/components/auth/auth-divider'
import { NearConnectLogo } from '@/components/auth/near-connect-logo'

const schema = z.object({
  fullName: z
    .string()
    .min(2, 'Full name must be at least 2 characters')
    .max(100, 'Full name must be under 100 characters'),
  email: z.string().email('Enter a valid email address'),
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters')
    .max(128, 'Password is too long')
    .regex(/[A-Z]/, 'Must contain at least one uppercase letter')
    .regex(/[a-z]/, 'Must contain at least one lowercase letter')
    .regex(/[0-9]/, 'Must contain at least one number'),
})

type FormData = z.infer<typeof schema>

export default function SignUpPage() {
  const router = useRouter()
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

  async function onSubmit(data: FormData) {
    setFormError('')
    try {
      const res = await api.register(data)
      setToken(res.data.accessToken)
      setStoredUser(res.data.user)
      router.push('/auth/account-created')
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
      {/* Decorative blobs */}
      <div className="pointer-events-none fixed left-1/2 top-0 -translate-x-1/2 size-[600px] rounded-full bg-[#4648D4] opacity-[0.03] blur-3xl" />

      {/* Header */}
      <header className="relative flex items-center justify-between border-b border-[#E2E8F0] bg-white/80 backdrop-blur-sm px-4 py-3 sm:px-6">
        <Link
          href="/auth/welcome"
          className="flex size-9 items-center justify-center rounded-full text-[#464554] transition-colors hover:bg-[#F8F9FF]"
          aria-label="Go back"
        >
          <ArrowLeft className="size-5" />
        </Link>
        <NearConnectLogo size="sm" />
        <div className="w-9" />
      </header>

      {/* Content */}
      <main className="relative flex flex-1 flex-col items-center justify-start px-4 py-10 sm:px-6">
        <div className="w-full max-w-md">
          <div className="mb-6 flex flex-col gap-1">
            <h1 className="text-2xl font-bold text-[#0B1C30]">Join the network</h1>
            <p className="text-sm text-[#94A3B8]">
              Create your account to start connecting with professionals near you.
            </p>
          </div>

          {/* Form card */}
          <div className="rounded-xl border border-[#E2E8F0] bg-white p-6 shadow-sm">
            <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4" noValidate>
              <AuthInput
                label="Full Name"
                type="text"
                placeholder="John Doe"
                autoComplete="name"
                {...register('fullName')}
                error={errors.fullName?.message}
              />

              <AuthInput
                label="Email Address"
                type="email"
                placeholder="john@example.com"
                autoComplete="email"
                {...register('email')}
                error={errors.email?.message}
              />

              <div className="flex flex-col gap-1.5">
                <PasswordInput
                  label="Password"
                  placeholder="Min. 8 characters"
                  autoComplete="new-password"
                  {...register('password')}
                  error={errors.password?.message}
                />
                <PasswordStrength password={passwordValue} />
              </div>

              {formError && (
                <div className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600" role="alert">
                  {formError}
                </div>
              )}

              <button
                type="submit"
                disabled={isSubmitting}
                className="mt-1 flex w-full items-center justify-center rounded-lg bg-[#4648D4] py-3 text-sm font-semibold text-white shadow-sm shadow-[#4648D4]/30 transition-all hover:bg-[#3335b0] disabled:cursor-not-allowed disabled:opacity-60 active:scale-[0.98]"
              >
                {isSubmitting ? (
                  <span className="flex items-center gap-2">
                    <LoadingSpinner />
                    Creating account...
                  </span>
                ) : (
                  'Create Account'
                )}
              </button>

              <AuthDivider />

              <GoogleButton loading={isSubmitting} />
            </form>
          </div>

          <p className="mt-6 text-center text-sm text-[#94A3B8]">
            Already have an account?{' '}
            <Link href="/auth/sign-in" className="font-semibold text-[#4648D4] hover:underline">
              Log in
            </Link>
          </p>
        </div>
      </main>
    </div>
  )
}

function LoadingSpinner() {
  return (
    <svg className="size-4 animate-spin" viewBox="0 0 24 24" fill="none">
      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
      <path
        className="opacity-75"
        fill="currentColor"
        d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"
      />
    </svg>
  )
}
