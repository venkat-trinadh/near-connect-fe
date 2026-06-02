import Link from 'next/link'
import { cn } from '@/lib/utils'

interface NearConnectLogoProps {
  className?: string
  size?: 'sm' | 'md' | 'lg'
}

export function NearConnectLogo({ className, size = 'md' }: NearConnectLogoProps) {
  return (
    <Link href="/auth/welcome" className={cn('flex items-center gap-2', className)}>
      <div
        className={cn(
          'flex items-center justify-center rounded-lg bg-[#4648D4] font-bold text-white',
          size === 'sm' && 'size-7 text-xs',
          size === 'md' && 'size-9 text-sm',
          size === 'lg' && 'size-11 text-base',
        )}
      >
        hub
      </div>
      <span
        className={cn(
          'font-semibold text-[#4648D4]',
          size === 'sm' && 'text-base',
          size === 'md' && 'text-lg',
          size === 'lg' && 'text-xl',
        )}
      >
        NearConnect
      </span>
    </Link>
  )
}
