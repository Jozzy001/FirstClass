// Helpers for the practice-question generator. Every answer is computed in code, so it is exact.
export function rng(seed) {
  let a = seed >>> 0
  return () => {
    a |= 0; a = (a + 0x6D2B79F5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
export const makeKit = (r) => ({
  r,
  int: (a, b) => a + Math.floor(r() * (b - a + 1)),
  pick: (arr) => arr[Math.floor(r() * arr.length)],
  shuffle: (arr) => { const x = [...arr]; for (let i = x.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [x[i], x[j]] = [x[j], x[i]] } return x }
})
/** Number to a tidy string: up to `dp` decimals, no trailing zeros. */
export const fmt = (x, dp = 2) => {
  const v = Math.round(x * 10 ** dp) / 10 ** dp
  return String(v).replace(/^-0$/, '0')
}
export const sup = (n) => String(n).replace(/[0-9-]/g, (c) => '⁰¹²³⁴⁵⁶⁷⁸⁹⁻'['0123456789-'.indexOf(c)])
export const sub = (n) => String(n).replace(/[0-9]/g, (c) => '₀₁₂₃₄₅₆₇₈₉'[+c])
export const gcd = (a, b) => (b ? gcd(b, a % b) : Math.abs(a))
export const lcm = (a, b) => (a / gcd(a, b)) * b
export function frac(n, d) {
  const g = gcd(n, d); n /= g; d /= g
  if (d < 0) { n = -n; d = -d }
  return d === 1 ? String(n) : `${n}/${d}`
}
export const nCr = (n, k) => { let r = 1; for (let i = 1; i <= k; i++) r = (r * (n - k + i)) / i; return Math.round(r) }
export const nPr = (n, k) => { let r = 1; for (let i = 0; i < k; i++) r *= n - i; return r }
export const fact = (n) => (n <= 1 ? 1 : n * fact(n - 1))
export function toBase(n, b) { return n.toString(b).toUpperCase() }
/** Make 4 unique options with the right one at a random place. `wrong` = candidate wrong strings (extras are used if any collide). */
export function build(kit, correct, wrong, fillers) {
  const c = String(correct)
  const seen = new Set([c])
  const out = []
  for (const w of [...wrong, ...(fillers || [])]) {
    const s = String(w)
    if (!seen.has(s) && !/^0\d/.test(s) && !/\.\d{5,}/.test(s) && s !== 'NaN' && s !== 'Infinity' && !s.includes('undefined')) { seen.add(s); out.push(s) }
    if (out.length === 3) break
  }
  if (out.length < 3) return null
  const opts = kit.shuffle([c, ...out])
  return { options: opts, correctIndex: opts.indexOf(c) }
}
