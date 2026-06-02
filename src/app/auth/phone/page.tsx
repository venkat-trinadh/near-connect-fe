'use client'

import * as React from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { ArrowLeft, Phone } from 'lucide-react'

import { api, ApiError } from '@/lib/api'
import { getToken } from '@/lib/auth'
import { NearConnectLogo } from '@/components/auth/near-connect-logo'

const COUNTRY_CODES = [
  { code: '+1', label: '🇺🇸 +1 (US/CA)' },
  { code: '+44', label: '🇬🇧 +44 (UK)' },
  { code: '+91', label: '🇮🇳 +91 (India)' },
  { code: '+61', label: '🇦🇺 +61 (Australia)' },
  { code: '+49', label: '🇩🇪 +49 (Germany)' },
  { code: '+33', label: '🇫🇷 +33 (France)' },
  { code: '+81', label: '🇯🇵 +81 (Japan)' },
  { code: '+86', label: '🇨🇳 +86 (China)' },
  { code: '+55', label: '🇧🇷 +55 (Brazil)' },
  { code: '+27', label: '🇿🇦 +27 (South Africa)' },
  { code: '+971', label: '🇦🇪 +971 (UAE)' },
  { code: '+65', label: '🇸🇬 +65 (Singapore)' },
  { code: '+60', label: '🇲🇾 +60 (Malaysia)' },
  { code: '+62', label: '🇮🇩 +62 (Indonesia)' },
  { code: '+234', label: '🇳🇬 +234 (Nigeria)' },
]

const schema = z.object({
  countryCode: z.string().regex(/^\+\d{1,4}$/, 'Invalid country code'),
  phoneNumber: z
    .string()
    .regex(/^\d{7,15}$/, 'Phone number must be 7–15 digits (no dashes or spaces)'),
})

type FormData = z.infer<typeof schema>

export default function PhonePage() {
  const router = useRouter()
  const [formError, setFormError] = React.useState('')

  React.useEffect(() => {
    if (!getToken()) router.replace('/auth/sign-in')
  }, [router])

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: { countryCode: '+1' },
  })

  async function onSubmit(data: FormData) {
    setFormError('')
    try {
      await api.sendOtp(data)
      router.push('/auth/verify-otp')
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
        <button
          onClick={() => router.back()}
          className="flex size-9 items-center justify-center rounded-full text-[#464554] transition-colors hover:bg-[#F8F9FF]"
          aria-label="Go back"
        >
          <ArrowLeft className="size-5" />
        </button>
        <NearConnectLogo size="sm" />
        <div className="w-9" />
      </header>

      {/* Content */}
      <main className="flex flex-1 items-center justify-center px-4 py-10 sm:px-6">
        <div className="w-full max-w-md">
          {/* Icon */}
          <div className="mb-6 flex flex-col items-center gap-4 text-center">
            <div className="flex size-16 items-center justify-center rounded-2xl bg-[#4648D4]/10">
              <Phone className="size-8 text-[#4648D4]" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-[#0B1C30]">Verify Your Phone</h1>
              <p className="mt-1 text-sm text-[#94A3B8]">
                We&apos;ll send a 6-digit code to verify your number.
              </p>
            </div>
          </div>

          {/* Card */}
          <div className="rounded-2xl border border-[#E2E8F0] bg-white p-6 shadow-sm">
            <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-5" noValidate>
              <div className="flex flex-col gap-1.5">
                <label className="text-sm font-medium text-[#464554]">Phone Number</label>
                <div className="flex gap-2">
                  <select
                    {...register('countryCode')}
                    className="rounded-lg border border-[#E2E8F0] bg-[#F8F9FF] px-2 py-2.5 text-sm text-[#0B1C30] outline-none transition-all focus:border-[#4648D4] focus:ring-2 focus:ring-[#4648D4]/20"
                  >
                    {COUNTRY_CODES.map((c) => (
                      <option key={c.code} value={c.code}>
                        {c.label}
                      </option>
                    ))}
                  </select>
                  <input
                    type="tel"
                    placeholder="5550001234"
                    autoComplete="tel-national"
                    {...register('phoneNumber')}
                    className="flex-1 rounded-lg border border-[#E2E8F0] bg-[#F8F9FF] px-3.5 py-2.5 text-sm text-[#0B1C30] placeholder:text-[#94A3B8] outline-none transition-all focus:border-[#4648D4] focus:ring-2 focus:ring-[#4648D4]/20"
                  />
                </div>
                {(errors.countryCode || errors.phoneNumber) && (
                  <p className="text-xs text-red-500" role="alert">
                    {errors.phoneNumber?.message ?? errors.countryCode?.message}
                  </p>
                )}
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
                    <LoadingSpinner />
                    Sending...
                  </span>
                ) : (
                  'Send Code'
                )}
              </button>
            </form>
          </div>

          {/* Consent */}
          <p className="mt-4 text-center text-xs leading-relaxed text-[#94A3B8]">
            By continuing, you agree to receive SMS messages from NearConnect. Message and data
            rates may apply. View our{' '}
            <Link href="#" className="text-[#4648D4] hover:underline">
              Privacy Policy
            </Link>
            .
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
      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
    </svg>
  )
}
