export function Logo({ size = 32 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true" style={{ flex: 'none' }}>
      <rect width="32" height="32" rx="10" className="f-ac" />
      <path d="M16 6.5c-4.4 0-8 3.4-8 7.7C8 19.9 16 26 16 26s8-6.1 8-11.8c0-4.3-3.6-7.7-8-7.7z" className="f-on" />
      <path d="M11.8 14.4 16 12.4l4.2 2-4.2 2z" className="f-ac" />
    </svg>
  )
}
