import Link from 'next/link'
import { CheckCircle2 } from 'lucide-react'
import { NearConnectLogo } from '@/components/auth/near-connect-logo'

export default function ResetSuccessPage() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#F8F9FF] px-4 py-10">
      <div className="flex w-full max-w-md flex-col items-center gap-8 text-center">
        {/* Logo */}
        <NearConnectLogo />

        {/* Success icon */}
        <div className="flex size-24 items-center justify-center rounded-full bg-emerald-50">
          <CheckCircle2 className="size-12 text-emerald-500" strokeWidth={1.5} />
        </div>

        {/* Heading */}
        <div className="flex flex-col gap-2">
          <h1 className="text-2xl font-bold text-[#0B1C30]">Password Reset Successful</h1>
          <p className="text-sm leading-relaxed text-[#94A3B8]">
            Your password has been updated successfully. You can now sign in with your new password.
          </p>
        </div>

        {/* CTA */}
        <div className="flex w-full flex-col gap-3">
          <Link
            href="/auth/sign-in"
            className="flex items-center justify-center rounded-lg bg-[#4648D4] py-3 text-sm font-semibold text-white shadow-sm shadow-[#4648D4]/30 transition-all hover:bg-[#3335b0] active:scale-[0.98]"
          >
            Back to Login
          </Link>
        </div>

        <Link
          href="mailto:security@nearconnect.app"
          className="text-xs text-[#94A3B8] hover:text-[#4648D4] hover:underline"
        >
          Contact Security Support
        </Link>
      </div>
    </div>
  )
}
