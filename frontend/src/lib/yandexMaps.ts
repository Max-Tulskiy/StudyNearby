/**
 * Loads Yandex Maps JavaScript API v3 (https://yandex.ru/dev/jsapi30/doc/ru/) once, on demand.
 * Only the part of the API the map screen uses is typed here. Coordinates are [lon, lat].
 */

export type LngLat = [number, number]
export type MapTheme = 'light' | 'dark'
export type MapLocation = { center: LngLat; zoom: number; duration?: number }

export interface YMapEntity {
  readonly __entity?: never
}

export interface YMap {
  addChild(entity: YMapEntity): YMap
  removeChild(entity: YMapEntity): YMap
  update(props: { location?: MapLocation; theme?: MapTheme }): void
  destroy(): void
}

export interface Ymaps3 {
  ready: Promise<void>
  YMap: new (root: HTMLElement, props: { location: MapLocation; theme?: MapTheme }) => YMap
  YMapDefaultSchemeLayer: new (props: Record<string, never>) => YMapEntity
  YMapDefaultFeaturesLayer: new (props: Record<string, never>) => YMapEntity
  YMapMarker: new (props: { coordinates: LngLat; zIndex?: number }, element: HTMLElement) => YMapEntity
  YMapListener: new (props: {
    layer: 'any'
    onUpdate?: (event: { location: { center: LngLat; zoom: number }; mapInAction: boolean }) => void
  }) => YMapEntity
}

declare global {
  interface Window {
    ymaps3?: Ymaps3
    __POSTUPAY_CONFIG__?: { yandexMapsApiKey?: string }
  }
}

/** The key from developer.tech.yandex.ru ("JavaScript API и HTTP Геокодер"); none means no map. */
export const MAPS_KEY: string | undefined = window.__POSTUPAY_CONFIG__?.yandexMapsApiKey || import.meta.env.VITE_YANDEX_MAPS_API_KEY || undefined

let loading: Promise<Ymaps3> | undefined

export function loadYmaps(key: string): Promise<Ymaps3> {
  loading ??= new Promise<Ymaps3>((resolve, reject) => {
    const script = document.createElement('script')
    script.src = `https://api-maps.yandex.ru/v3/?apikey=${encodeURIComponent(key)}&lang=ru_RU`
    script.async = true
    script.onload = () => {
      const api = window.ymaps3
      if (!api) reject(new Error('ymaps3 is missing'))
      else api.ready.then(() => resolve(api), reject)
    }
    script.onerror = () => reject(new Error('Yandex Maps did not load'))
    document.head.append(script)
  }).catch((error: unknown) => {
    loading = undefined // a later visit may try again
    throw error
  })
  return loading
}
