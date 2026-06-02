'use client'

import * as React from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { ArrowLeft } from 'lucide-react'
import { toast } from 'sonner'

import { api, ApiError } from '@/lib/api'
import { setToken, setStoredUser } from '@/lib/auth'
import { AuthInput } from '@/components/auth/auth-input'
import { PasswordInput } from '@/components/auth/password-input'
import { GoogleButton } from '@/components/auth/google-button'
import { AuthDivider } from '@/components/auth/auth-divider'
import { NearConnectLogo } from '@/components/auth/near-connect-logo'

const schema = z.object({
  email: z.string().email('Enter a valid email address'),
  password: z.string().min(1, 'Password is required'),
})

type FormData = z.infer<typeof schema>

export default function SignInPage() {
  const router = useRouter()
  const [formError, setFormError] = React.useState('')

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<FormData>({ resolver: zodResolver(schema) })

  async function onSubmit(data: FormData) {
    setFormError('')
    try {
      const res = await api.login(data)
      setToken(res.data.accessToken)
      setStoredUser(res.data.user)

      if (!res.data.user.isPhoneVerified) {
        router.push('/auth/phone')
      } else {
        router.push('/')
      }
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
      <main className="flex flex-1 items-center justify-center px-4 py-10 sm:px-6">
        <div className="w-full max-w-md">
          {/* Card */}
          <div className="rounded-2xl border border-[#E2E8F0] bg-white p-8 shadow-sm">
            <div className="mb-6 flex flex-col gap-1">
              <h1 className="text-2xl font-bold text-[#0B1C30]">Welcome Back</h1>
              <p className="text-sm text-[#94A3B8]">Sign in to your professional account</p>
            </div>

            <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4" noValidate>
              <AuthInput
                label="Email Address"
                type="email"
                placeholder="name@company.com"
                autoComplete="email"
                {...register('email')}
                error={errors.email?.message}
              />

              <PasswordInput
                label="Password"
                placeholder="••••••••"
                autoComplete="current-password"
                {...register('password')}
                error={errors.password?.message}
                rightLabel={
                  <Link
                    href="/auth/forgot-password"
                    className="text-sm font-medium text-[#4648D4] hover:underline"
                  >
                    Forgot Password?
                  </Link>
                }
              />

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
                    Signing in...
                  </span>
                ) : (
                  'Sign In'
                )}
              </button>

              <AuthDivider />

              <GoogleButton loading={isSubmitting} />
            </form>
          </div>

          <p className="mt-6 text-center text-sm text-[#94A3B8]">
            Don&apos;t have an account?{' '}
            <Link href="/auth/sign-up" className="font-semibold text-[#4648D4] hover:underline">
              Create an Account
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
