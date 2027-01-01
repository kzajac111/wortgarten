import { createHash } from 'node:crypto'
import { readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join, relative } from 'node:path'
import preact from '@preact/preset-vite'
import { defineConfig, type Plugin } from 'vite'

/** Po zbudowaniu tworzy sw.js, który zapisuje całą aplikację do pracy offline. */
function offline(): Plugin {
  let dir = 'dist'
  return {
    name: 'offline',
    apply: 'build',
    configResolved: (c) => { dir = c.build.outDir },
    closeBundle() {
      const files = readdirSync(dir, { recursive: true, withFileTypes: true })
        .filter((f) => f.isFile() && f.name !== 'sw.js')
        .map((f) => relative(dir, join(f.parentPath, f.name)))
        .sort()
      const hash = createHash('sha256')
      files.forEach((f) => hash.update(f).update(readFileSync(join(dir, f))))
      const urls = JSON.stringify(['./', ...files.filter((f) => f !== 'index.html')])
      writeFileSync(join(dir, 'sw.js'), `const CACHE = 'wortgarten-${hash.digest('hex').slice(0, 12)}'
const FILES = ${urls}
self.addEventListener('install', (e) => e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES.map((f) => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())))
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith('wortgarten-') && k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())))
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return
  const key = e.request.mode === 'navigate' ? './' : e.request
  e.respondWith(caches.open(CACHE).then((c) => c.match(key)).then((r) => r || fetch(e.request)))
})
`)
    },
  }
}

// base './' działa pod dowolnym adresem: użytkownik.github.io/nazwa-repo/ i własna domena
export default defineConfig({ base: './', plugins: [preact(), offline()] })
