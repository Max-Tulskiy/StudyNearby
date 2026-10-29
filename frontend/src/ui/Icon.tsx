import type { LucideIcon } from 'lucide-react'

/** Decorative icon in the design system's size classes. */
export function Icon({ as: Cmp, size, className = '' }: { as: LucideIcon; size?: 16 | 24; className?: string }) {
  const cls = `i ${size === 16 ? 'i16' : size === 24 ? 'i24' : ''} ${className}`.trim()
  return <Cmp className={cls} aria-hidden="true" strokeWidth={2} />
}
