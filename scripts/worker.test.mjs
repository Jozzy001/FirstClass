import assert from 'node:assert/strict'
import worker, { apiTarget } from '../public/_worker.js'

const u = (p) => new URL('https://app.example' + p)
assert.equal(apiTarget('https://api.vercel.app/', u('/api/admin?x=1')), 'https://api.vercel.app/api/admin?x=1')
assert.equal(apiTarget('http://127.0.0.1:5302', u('/api/a')), 'http://127.0.0.1:5302/api/a')
for (const bad of ['', undefined, 'http://evil.com', 'ftp://x', 'https://', 'javascript:alert(1)', 'https://a.com/path']) assert.equal(apiTarget(bad, u('/api/a')), null, String(bad))

// not configured -> clear 503, never a crash
const r = await worker.fetch(new Request('https://app.example/api/admin', { method: 'POST' }), { ASSETS: {} })
assert.equal(r.status, 503)
assert.equal((await r.json()).error.code, 'not-configured')

// pages fall back to index.html only for html GETs that miss
const assets = { fetch: async (req) => (new URL(req.url).pathname === '/index.html' ? new Response('<div id="root">', { status: 200 }) : new Response('nope', { status: 404 })) }
const page = await worker.fetch(new Request('https://app.example/tools/solver', { headers: { accept: 'text/html' } }), { ASSETS: assets })
assert.equal(page.status, 200)
const missingImg = await worker.fetch(new Request('https://app.example/figures/none.png', { headers: { accept: 'image/png' } }), { ASSETS: assets })
assert.equal(missingImg.status, 404)
console.log('worker ok')
