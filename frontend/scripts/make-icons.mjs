// Renders public/favicon.svg to the PNG icons required for installation.
// Usage: node scripts/make-icons.mjs
import { readFileSync } from 'node:fs'
import { chromium } from '@playwright/test'

const svg = readFileSync(new URL('../public/favicon.svg', import.meta.url), 'utf8')
const browser = await chromium.launch()

async function render(file, size, { maskable = false } = {}) {
  const page = await browser.newPage({ viewport: { width: size, height: size } })
  // Maskable icons need a full-bleed background and a safe zone around the glyph.
  const inner = maskable ? Math.round(size * 0.7) : size
  const pad = (size - inner) / 2
  await page.setContent(
    `<body style="margin:0;background:${maskable ? '#3b4fd8' : 'transparent'}">` +
      `<div style="position:absolute;left:${pad}px;top:${pad}px;width:${inner}px;height:${inner}px">${svg
        .replace('<svg ', `<svg width="${inner}" height="${inner}" `)}</div></body>`,
  )
  await page.screenshot({
    path: new URL(`../public/${file}`, import.meta.url).pathname,
    omitBackground: !maskable,
  })
  await page.close()
}

await render('icon-192.png', 192)
await render('icon-512.png', 512)
await render('icon-maskable-512.png', 512, { maskable: true })
await browser.close()
