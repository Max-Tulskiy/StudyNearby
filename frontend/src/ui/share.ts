/** Share a link with the Web Share API, or copy it. Returns true when copied. */
export async function shareLink(title: string, url = location.href): Promise<'shared' | 'copied' | 'failed'> {
  try {
    if (navigator.share) {
      await navigator.share({ title, url })
      return 'shared'
    }
    await navigator.clipboard.writeText(url)
    return 'copied'
  } catch {
    return 'failed'
  }
}
