/**
 * Where a page sends the student after it is done (`?next=` on /city). The value comes from the
 * address bar, so anyone can write it into a link: only a path inside this site is followed, never
 * another origin (`https://…`, `//host`, `/\host`) or a script URL; anything else goes home.
 */
export function safeNextPath(value: string | null | undefined, fallback = '/'): string {
  if (!value || value.length > 200) return fallback
  if (!value.startsWith('/') || value.startsWith('//') || value.startsWith('/\\')) return fallback
  // Control characters and a backslash anywhere can turn into another host on the way.
  if ([...value].some((c) => c < ' ' || c === '\u007f' || c === '\\')) return fallback
  try {
    const url = new URL(value, 'https://site.invalid')
    return url.origin === 'https://site.invalid' ? url.pathname + url.search + url.hash : fallback
  } catch {
    return fallback
  }
}
