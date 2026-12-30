// Cloudflare Pages entry point. Cloudflare serves the app (fast and reachable across Nigerian networks),
// and passes every /api/... request on to the server functions, which stay where they already run.
// Set one Cloudflare variable:  API_ORIGIN = https://your-vercel-address  (no slash on the end).
// The visitor only ever talks to Cloudflare, so a network that struggles to reach Vercel does not matter.

const json = (status, code, message) =>
  new Response(JSON.stringify({ error: { code, message } }), { status, headers: { 'Content-Type': 'application/json' } })

export function apiTarget(origin, url) {
  const base = String(origin || '').trim().replace(/\/+$/, '')
  if (!/^https:\/\/[a-z0-9.-]+(:\d+)?$/i.test(base) && !/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(base)) return null
  return base + url.pathname + url.search
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url)

    if (url.pathname === '/api' || url.pathname.startsWith('/api/')) {
      const target = apiTarget(env.API_ORIGIN, url)
      if (!target) return json(503, 'not-configured', 'The server is not connected yet.')
      const headers = new Headers(request.headers)
      headers.delete('host')
      headers.set('x-forwarded-host', url.host)
      const hasBody = request.method !== 'GET' && request.method !== 'HEAD'
      try {
        const upstream = await fetch(target, { method: request.method, headers, body: hasBody ? request.body : undefined, redirect: 'manual' })
        return new Response(upstream.body, upstream)
      } catch {
        return json(502, 'unavailable', 'The server did not answer. Please try again.')
      }
    }

    // The app is one page that draws every screen, so any unknown address opens it.
    const res = await env.ASSETS.fetch(request)
    const wantsPage = request.method === 'GET' && String(request.headers.get('accept') || '').includes('text/html')
    if (res.status === 404 && wantsPage) return env.ASSETS.fetch(new Request(new URL('/index.html', url), request))
    return res
  }
}
