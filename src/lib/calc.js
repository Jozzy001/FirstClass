// A safe scientific calculator: it reads the typed expression itself and never uses eval().
// Supports + - * / ^ ( ) % ! , the functions below, the constants pi and e, and "ans" (the last answer).

const FUNCS = {
  sin: (x, m) => Math.sin(toRad(x, m)), cos: (x, m) => Math.cos(toRad(x, m)), tan: (x, m) => Math.tan(toRad(x, m)),
  asin: (x, m) => fromRad(Math.asin(x), m), acos: (x, m) => fromRad(Math.acos(x), m), atan: (x, m) => fromRad(Math.atan(x), m),
  sinh: (x) => Math.sinh(x), cosh: (x) => Math.cosh(x), tanh: (x) => Math.tanh(x),
  ln: (x) => Math.log(x), log: (x) => Math.log10(x), sqrt: (x) => Math.sqrt(x), cbrt: (x) => Math.cbrt(x),
  abs: (x) => Math.abs(x), exp: (x) => Math.exp(x), floor: (x) => Math.floor(x), ceil: (x) => Math.ceil(x), round: (x) => Math.round(x)
}
const toRad = (x, mode) => (mode === 'deg' ? (x * Math.PI) / 180 : x)
const fromRad = (x, mode) => (mode === 'deg' ? (x * 180) / Math.PI : x)

function factorial(n) {
  if (!Number.isInteger(n) || n < 0 || n > 170) throw new Error('Factorial needs a whole number from 0 to 170')
  let r = 1
  for (let i = 2; i <= n; i++) r *= i
  return r
}

function tokenize(src) {
  const out = []
  const s = src.replace(/×/g, '*').replace(/÷/g, '/').replace(/−/g, '-').replace(/π/g, 'pi').replace(/√/g, 'sqrt').toLowerCase()
  let i = 0
  while (i < s.length) {
    const c = s[i]
    if (c === ' ') { i++; continue }
    if (/[0-9.]/.test(c)) {
      const m = /^(\d+\.?\d*|\.\d+)(e[+-]?\d+)?/.exec(s.slice(i))
      if (!m) throw new Error('Bad number')
      out.push({ t: 'num', v: Number(m[0]) }); i += m[0].length; continue
    }
    if (/[a-z]/.test(c)) {
      const m = /^[a-z]+/.exec(s.slice(i))[0]
      out.push({ t: 'id', v: m }); i += m.length; continue
    }
    if ('+-*/^()%!,'.includes(c)) { out.push({ t: c }); i++; continue }
    throw new Error(`Unexpected "${c}"`)
  }
  return out
}

/** Evaluate an expression. Returns { value } or { error }. mode is 'deg' or 'rad'. */
export function evaluate(src, { mode = 'deg', ans = 0 } = {}) {
  try {
    if (!String(src).trim()) return { error: 'Type something first' }
    const toks = tokenize(String(src))
    let p = 0
    const peek = () => toks[p]
    const eat = (t) => { if (peek() && peek().t === t) { p++; return true } return false }

    // expr := term (('+'|'-') term)*
    function expr() {
      let v = term()
      for (;;) {
        if (eat('+')) v += term()
        else if (eat('-')) v -= term()
        else return v
      }
    }
    // term := unary (('*'|'/'|implicit) unary)*   implicit = 2(3), 2pi, (1)(2)
    function term() {
      let v = unary()
      for (;;) {
        if (eat('*')) v *= unary()
        else if (eat('/')) v /= unary()
        else if (peek() && (peek().t === '(' || peek().t === 'num' || peek().t === 'id')) v *= unary()
        else return v
      }
    }
    // unary := ('-'|'+') unary | power     (so -2^2 = -4)
    function unary() {
      if (eat('-')) return -unary()
      if (eat('+')) return unary()
      return power()
    }
    // power := postfix ('^' unary)?        right associative
    function power() {
      const base = postfix()
      if (eat('^')) return Math.pow(base, unary())
      return base
    }
    // postfix := primary ('!' | '%')*
    function postfix() {
      let v = primary()
      for (;;) {
        if (eat('!')) v = factorial(v)
        else if (eat('%')) v = v / 100
        else return v
      }
    }
    function primary() {
      const t = peek()
      if (!t) throw new Error('The expression ends too early')
      if (t.t === 'num') { p++; return t.v }
      if (t.t === '(') {
        p++
        const v = expr()
        if (!eat(')')) throw new Error('Missing )')
        return v
      }
      if (t.t === 'id') {
        p++
        if (t.v === 'pi') return Math.PI
        if (t.v === 'e') return Math.E
        if (t.v === 'ans') return ans
        const f = FUNCS[t.v]
        if (!f) throw new Error(`Unknown "${t.v}"`)
        let arg
        if (eat('(')) { arg = expr(); if (!eat(')')) throw new Error('Missing )') } else arg = power()
        return f(arg, mode)
      }
      throw new Error('Check the expression')
    }

    const v = expr()
    if (p < toks.length) throw new Error('Check the expression')
    if (!Number.isFinite(v)) return { error: 'Not a real number (for example dividing by zero)' }
    return { value: v }
  } catch (e) {
    return { error: e.message || 'Check the expression' }
  }
}

/** Tidy for display: up to 10 significant digits, no floating-point dust (0.1+0.2 shows 0.3). */
export function formatNumber(v) {
  if (v === 0) return '0'
  const a = Math.abs(v)
  if (a >= 1e12 || a < 1e-6) return v.toExponential(6).replace(/\.?0+e/, 'e').replace('e+', 'e')
  return String(parseFloat(v.toPrecision(10)))
}
