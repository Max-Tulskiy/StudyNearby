import '@testing-library/jest-dom/vitest'
import { cleanup } from '@testing-library/react'
import { afterEach, beforeAll, vi } from 'vitest'
import { apiFixture } from './fixtures/api'

// jsdom has no <dialog> modal API; a minimal stand-in keeps the open state.
beforeAll(() => {
  vi.stubGlobal('fetch', vi.fn(async (input: RequestInfo | URL) => { const result = apiFixture(String(input)); return { ok: result.status < 400, status: result.status, json: async () => result.body } }))
  const proto = HTMLDialogElement.prototype as unknown as { showModal?: () => void; close?: () => void }
  proto.showModal = function (this: HTMLDialogElement) {
    this.setAttribute('open', '')
  }
  proto.close = function (this: HTMLDialogElement) {
    this.removeAttribute('open')
    this.dispatchEvent(new Event('close'))
  }
  window.scrollTo = () => {}
})

afterEach(() => {
  cleanup()
  localStorage.clear()
  delete document.documentElement.dataset.theme
})
