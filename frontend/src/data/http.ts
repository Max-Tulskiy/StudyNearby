export class ApiError extends Error {
  status: number
  code: string
  constructor(status: number, code: string, message: string) { super(message); this.name = 'ApiError'; this.status = status; this.code = code }
}

export type Params = Record<string, string | number | boolean | readonly (string | number)[] | undefined>

export async function getJson<T>(path: string, params: Params = {}): Promise<T> {
  const url = new URL(`/api/${path.replace(/^\/?api\//, '').replace(/^\//, '')}`, window.location.origin)
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined) continue
    for (const item of Array.isArray(value) ? value : [value]) url.searchParams.append(key, String(item))
  }
  const response = await fetch(url.pathname + url.search)
  if (!response.ok) {
    const body = await response.json().catch(() => ({})) as { code?: string; message?: string }
    throw new ApiError(response.status, body.code ?? 'http_error', body.message ?? 'Не удалось загрузить данные')
  }
  return response.json() as Promise<T>
}
