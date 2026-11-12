import { afterEach, describe, expect, it, vi } from 'vitest'

afterEach(() => {
  delete window.__POSTUPAY_CONFIG__
  vi.unstubAllEnvs()
  vi.resetModules()
})

describe('MAPS_KEY', () => {
  it('prefers the runtime config', async () => {
    vi.stubEnv('VITE_YANDEX_MAPS_API_KEY', 'dev-key')
    window.__POSTUPAY_CONFIG__ = { yandexMapsApiKey: 'runtime-key' }
    expect((await import('./yandexMaps')).MAPS_KEY).toBe('runtime-key')
  })

  it('uses the dev env when runtime config is empty', async () => {
    vi.stubEnv('VITE_YANDEX_MAPS_API_KEY', 'dev-key')
    window.__POSTUPAY_CONFIG__ = {}
    expect((await import('./yandexMaps')).MAPS_KEY).toBe('dev-key')
  })

  it('keeps the map disabled without a key', async () => {
    vi.stubEnv('VITE_YANDEX_MAPS_API_KEY', '')
    window.__POSTUPAY_CONFIG__ = {}
    expect((await import('./yandexMaps')).MAPS_KEY).toBeUndefined()
  })
})
