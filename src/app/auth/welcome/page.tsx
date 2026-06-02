import Link from 'next/link'
import { NearConnectLogo } from '@/components/auth/near-connect-logo'

export default function WelcomePage() {
  return (
    <div className="relative min-h-screen overflow-hidden bg-[#0B1C30]">
      {/* Decorative blobs */}
      <div className="pointer-events-none absolute -left-32 -top-32 size-96 rounded-full bg-[#4648D4] opacity-20 blur-3xl" />
      <div className="pointer-events-none absolute -right-32 bottom-0 size-96 rounded-full bg-[#4648D4] opacity-10 blur-3xl" />

      <div className="relative flex min-h-screen flex-col lg:flex-row">
        {/* Left: Content */}
        <div className="flex flex-1 flex-col justify-between px-6 py-10 sm:px-10 lg:px-16 lg:py-16">
          {/* Logo */}
          <div className="flex items-center gap-2">
            <div className="flex size-9 items-center justify-center rounded-lg bg-[#4648D4] text-sm font-bold text-white">
              hub
            </div>
            <span className="text-lg font-semibold text-white">NearConnect</span>
          </div>

          {/* Hero content */}
          <div className="flex flex-col gap-8 py-12 lg:py-0">
            {/* Badge */}
            <div className="inline-flex w-fit items-center gap-2 rounded-full border border-[#4648D4]/30 bg-[#4648D4]/10 px-4 py-1.5">
              <span className="size-1.5 rounded-full bg-[#4648D4]" />
              <span className="text-xs font-semibold uppercase tracking-widest text-[#4648D4]">
                Next-Gen Connectivity
              </span>
            </div>

            <div className="flex flex-col gap-4">
              <h1 className="text-4xl font-bold leading-tight text-white sm:text-5xl lg:text-6xl">
                Connect beyond
                <br />
                <span className="text-[#4648D4]">boundaries.</span>
              </h1>
              <p className="max-w-md text-base leading-relaxed text-[#94A3B8]">
                NearConnect is the premium professional ecosystem designed for global
                high-fidelity networking and seamless collaboration.
              </p>
            </div>

            {/* CTA Buttons */}
            <div className="flex flex-col gap-3 sm:flex-row">
              <Link
                href="/auth/sign-up"
                className="inline-flex items-center justify-center rounded-lg bg-[#4648D4] px-8 py-3 text-sm font-semibold text-white shadow-lg shadow-[#4648D4]/30 transition-all hover:bg-[#3335b0] active:scale-95"
              >
                Get Started
              </Link>
              <Link
                href="/auth/sign-in"
                className="inline-flex items-center justify-center rounded-lg border border-white/20 bg-white/5 px-8 py-3 text-sm font-semibold text-white transition-all hover:bg-white/10 active:scale-95"
              >
                Sign In
              </Link>
            </div>

            {/* Social proof */}
            <div className="flex items-center gap-3">
              <div className="flex -space-x-2">
                {['A', 'B', 'C'].map((letter, i) => (
                  <div
                    key={letter}
                    className="flex size-8 items-center justify-center rounded-full border-2 border-[#0B1C30] text-xs font-bold text-white"
                    style={{
                      background: `hsl(${220 + i * 30}, 70%, 50%)`,
                    }}
                  >
                    {letter}
                  </div>
                ))}
              </div>
              <p className="text-sm text-[#94A3B8]">
                Join{' '}
                <span className="font-semibold text-white">12k+ professionals</span>{' '}
                already active.
              </p>
            </div>
          </div>

          {/* Footer */}
          <p className="text-xs text-[#475569]">
            © 2026 NearConnect. All rights reserved.
          </p>
        </div>

        {/* Right: Decorative bento */}
        <div className="hidden lg:flex lg:w-[480px] lg:flex-col lg:items-center lg:justify-center lg:px-8 xl:w-[520px]">
          <div className="w-full space-y-4">
            {/* Bento card 1 */}
            <div className="rounded-2xl border border-white/10 bg-white/5 p-5 backdrop-blur-sm">
              <div className="flex items-start gap-3">
                <div className="flex size-10 shrink-0 items-center justify-center rounded-full bg-[#4648D4]/20 text-sm font-bold text-[#4648D4]">
                  SL
                </div>
                <div className="flex-1">
                  <div className="flex items-center gap-2">
                    <p className="text-sm font-semibold text-white">Sarah Lin</p>
                    <span className="rounded-full bg-emerald-500/20 px-2 py-0.5 text-[10px] font-semibold text-emerald-400">
                      VERIFIED
                    </span>
                  </div>
                  <p className="text-xs text-[#94A3B8]">Product Lead · San Francisco</p>
                  <p className="mt-2 text-xs leading-relaxed text-[#64748B]">
                    Connected with 3 engineers from the same event last night. Amazing platform!
                  </p>
                </div>
              </div>
            </div>

            {/* Stats row */}
            <div className="grid grid-cols-3 gap-3">
              {[
                { value: '12k+', label: 'Professionals' },
                { value: '40+', label: 'Countries' },
                { value: '98%', label: 'Satisfaction' },
              ].map((stat) => (
                <div
                  key={stat.label}
                  className="rounded-xl border border-white/10 bg-white/5 p-4 text-center"
                >
                  <p className="text-2xl font-bold text-white">{stat.value}</p>
                  <p className="text-xs text-[#94A3B8]">{stat.label}</p>
                </div>
              ))}
            </div>

            {/* Bento card 2 */}
            <div className="rounded-2xl border border-white/10 bg-white/5 p-5 backdrop-blur-sm">
              <div className="flex items-start gap-3">
                <div className="flex size-10 shrink-0 items-center justify-center rounded-full bg-amber-500/20 text-sm font-bold text-amber-400">
                  MK
                </div>
                <div className="flex-1">
                  <div className="flex items-center gap-2">
                    <p className="text-sm font-semibold text-white">Marcus K.</p>
                    <span className="rounded-full bg-emerald-500/20 px-2 py-0.5 text-[10px] font-semibold text-emerald-400">
                      VERIFIED
                    </span>
                  </div>
                  <p className="text-xs text-[#94A3B8]">Startup Founder · New York</p>
                  <p className="mt-2 text-xs leading-relaxed text-[#64748B]">
                    Found my co-founder here. The quality of connections is unmatched.
                  </p>
                </div>
              </div>
            </div>

            {/* Connection indicator */}
            <div className="flex items-center justify-center gap-2 rounded-xl border border-[#4648D4]/20 bg-[#4648D4]/5 p-3">
              <div className="size-2 animate-pulse rounded-full bg-emerald-400" />
              <p className="text-xs font-medium text-[#94A3B8]">
                <span className="text-white">248 professionals</span> connected today
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
