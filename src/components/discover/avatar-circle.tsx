'use client'

const PALETTE = [
  '#4F46E5', // indigo
  '#7C3AED', // violet
  '#1D4ED8', // blue
  '#047857', // emerald
  '#B45309', // amber
  '#BE185D', // pink
  '#0891B2', // cyan
  '#DC2626', // red
  '#9333EA', // purple
  '#0D9488', // teal
]

function hashString(str: string): number {
  let h = 0
  for (let i = 0; i < str.length; i++) {
    h = (Math.imul(31, h) + str.charCodeAt(i)) | 0
  }
  return Math.abs(h)
}

function getColor(seed: string): string {
  return PALETTE[hashString(seed) % PALETTE.length]
}

function getInitials(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean)
  if (words.length === 0) return '?'
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase()
  return (words[0][0] + words[words.length - 1][0]).toUpperCase()
}

type Size = 'xs' | 'sm' | 'md' | 'lg' | 'xl' | '2xl'

const SIZE_CLASSES: Record<Size, string> = {
  xs:  'size-7  text-[10px]',
  sm:  'size-9  text-xs',
  md:  'size-12 text-sm',
  lg:  'size-16 text-base',
  xl:  'size-20 text-lg',
  '2xl': 'size-24 text-xl',
}

interface AvatarCircleProps {
  name: string | null | undefined
  avatarId?: string | null
  size?: Size
  className?: string
  /** Override border — pass Tailwind ring/border classes */
  ringClass?: string
}

export function AvatarCircle({
  name,
  avatarId,
  size = 'md',
  className = '',
  ringClass = '',
}: AvatarCircleProps) {
  const label = name ?? '?'
  const colorSeed = avatarId ?? label
  const bg = getColor(colorSeed)
  const initials = getInitials(label)

  return (
    <div
      className={[
        'flex shrink-0 items-center justify-center rounded-full font-bold text-white select-none',
        SIZE_CLASSES[size],
        ringClass,
        className,
      ].join(' ')}
      style={{ backgroundColor: bg }}
      aria-label={label}
    >
      {initials}
    </div>
  )
}
