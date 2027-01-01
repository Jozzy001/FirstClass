// Post-UTME practice generator.
// Builds new questions in the same style as the real Post-UTME papers (short, one-step to three-step
// calculations with four options). Every answer is worked out by the code from the numbers it picked,
// so a generated question can never carry a wrong answer key, and the student gets fresh numbers each time.
// Each template belongs to a topic that already exists in the question bank, so results feed the same
// weak-topic tracking as the real questions.
import { makeKit, rng, fmt, sup, sub, gcd, frac, nCr, nPr, fact, toBase, build } from './genLib.js'

const m = (x) => String(x).replace(/^-/, '−') // proper minus sign
const lt1 = (list) => list.filter((x) => { const [a, b] = String(x).split('/').map(Number); return !b || a / b <= 1 }) // a probability is never above 1
const sg = (x) => (x < 0 ? `− ${-x}` : `+ ${x}`)
const N = (x, dp = 2) => m(fmt(x, dp))
const signed = (x) => (x >= 0 ? `+${x}` : m(x))

// ---------- Mathematics ----------
const MATHS = [
  { id: 'indices-laws', topic: 'mth-indices', make(k) {
    const b = k.pick([2, 3, 5]); const a = k.int(2, 6), c = k.int(2, 5), d = k.int(1, a + c - 1)
    const e = a + c - d
    const r = build(k, b ** e, [b ** (a + c + d), b ** (a * c - d), b ** (a + c)], [b ** (e + 1), b ** (e - 1)]); if (!r) return null
    return { prompt: `Evaluate ${b}${sup(a)} × ${b}${sup(c)} ÷ ${b}${sup(d)}`, ...r,
      explanation: `Add the powers when you multiply and subtract when you divide: ${b}^(${a} + ${c} − ${d}) = ${b}^${e} = ${b ** e}.` }
  } },
  { id: 'indices-fractional', topic: 'mth-indices', make(k) {
    const q = k.pick([2, 3]); const c = k.int(2, q === 2 ? 9 : 4); const p = k.int(1, 3); if (p === q) return null
    const base = c ** q; const ans = c ** p
    const r = build(k, ans, [c * p, Math.round(base * p / q), c ** (p + 1), ans + c], [ans + 1, ans - 1]); if (!r) return null
    return { prompt: `Evaluate ${base}^(${p}/${q})`, ...r,
      explanation: `The denominator ${q} is a root and the numerator ${p} is a power. ${base}^(1/${q}) = ${c}, then ${c}${sup(p)} = ${ans}.` }
  } },
  { id: 'log-sum', topic: 'mth-logarithms', make(k) {
    const b = k.pick([2, 3, 5]); const i = k.int(1, 4), j = k.int(1, 4); const add = k.r() < 0.6; if (i === j) return null
    const x = b ** i, y = b ** j; const ans = add ? i + j : Math.abs(i - j)
    if (!add && i === j) return null
    const hi = add ? x : (i > j ? x : y), lo = add ? y : (i > j ? y : x)
    const r = build(k, ans, [i * j, add ? x * y : i + j, ans + 1, ans - 1, x + y], [ans + 2, ans * 2]); if (!r) return null
    return { prompt: add ? `Evaluate log${sub(b)} ${x} + log${sub(b)} ${y}` : `Evaluate log${sub(b)} ${hi} − log${sub(b)} ${lo}`, ...r,
      explanation: add
        ? `log${sub(b)} ${x} = ${i} and log${sub(b)} ${y} = ${j}, because ${b}${sup(i)} = ${x} and ${b}${sup(j)} = ${y}. So the sum is ${i} + ${j} = ${ans}.`
        : `log${sub(b)} ${hi} = ${Math.max(i, j)} and log${sub(b)} ${lo} = ${Math.min(i, j)}. So the difference is ${ans}.` }
  } },
  { id: 'log-given', topic: 'mth-logarithms', make(k) {
    const n = k.int(2, 5); const ans = fmt(0.301 * n, 3)
    const r = build(k, ans, [fmt(0.301 + n, 3), fmt(0.301 ** n, 3), fmt(0.301 * (n + 1), 3), fmt(0.301 / n, 3)], [fmt(0.301 * (n - 1), 3)]); if (!r) return null
    return { prompt: `Given that log₁₀ 2 = 0.301, find log₁₀ ${2 ** n}.`, ...r,
      explanation: `${2 ** n} = 2${sup(n)}, so log₁₀ ${2 ** n} = ${n} × log₁₀ 2 = ${n} × 0.301 = ${ans}.` }
  } },
  { id: 'base-convert', topic: 'mth-number-and-numeration', make(k) {
    const b = k.pick([2, 3, 4, 5, 6, 7, 8]); const n = k.int(10, 90); const ans = toBase(n, b) + sub(b)
    const rev = toBase(n, b).split('').reverse().join('') + sub(b)
    const r = build(k, ans, [rev, toBase(n + 1, b) + sub(b), toBase(n - 1, b) + sub(b), toBase(n, b === 2 ? 3 : b - 1) + sub(b === 2 ? 3 : b - 1), String(n) + sub(b)], [toBase(n + b, b) + sub(b)]); if (!r) return null
    return { prompt: `Convert ${n} (base ten) to base ${b}.`, ...r,
      explanation: `Divide ${n} by ${b} again and again and read the remainders from the last to the first. The result is ${ans}.` }
  } },
  { id: 'base-add', topic: 'mth-number-and-numeration', make(k) {
    const b = k.pick([3, 5, 6, 7, 8]); const x = k.int(b + 1, b * b - 1), y = k.int(b + 1, b * b - 1)
    const ans = toBase(x + y, b) + sub(b); const dec = String(x + y) + sub(b)
    const r = build(k, ans, [dec, toBase(x + y + 1, b) + sub(b), toBase(x + y - 1, b) + sub(b), toBase(x + y + b, b) + sub(b)], [toBase(Math.abs(x - y), b) + sub(b)]); if (!r) return null
    return { prompt: `Evaluate ${toBase(x, b)}${sub(b)} + ${toBase(y, b)}${sub(b)}`, ...r,
      explanation: `Change to base ten: ${toBase(x, b)}${sub(b)} = ${x} and ${toBase(y, b)}${sub(b)} = ${y}. The sum is ${x + y}, which is ${ans} in base ${b}.` }
  } },
  { id: 'percent-change', topic: 'mth-number-and-numeration', make(k) {
    const p = k.pick([10, 20, 25, 30, 40, 50, 60]); const base = k.pick([20, 40, 60, 80, 100, 120, 200, 240, 400]); const up = k.r() < 0.5
    const ans = up ? base * (100 + p) / 100 : base * (100 - p) / 100
    const r = build(k, ans, [base * p / 100, up ? base * (100 - p) / 100 : base * (100 + p) / 100, base + p, base - p], [ans + base / 10]); if (!r) return null
    return { prompt: `A price of ₦${base} is ${up ? 'increased' : 'reduced'} by ${p}%. What is the new price (in ₦)?`, ...r,
      explanation: `${p}% of ${base} = ${base * p / 100}. ${up ? 'Add' : 'Subtract'} it: ${base} ${up ? '+' : '−'} ${base * p / 100} = ${ans}.` }
  } },
  { id: 'profit-percent', topic: 'mth-number-and-numeration', make(k) {
    const p = k.pick([10, 20, 25, 40, 50]); const cp = k.pick([40, 80, 100, 200, 400, 500]); const sp = cp * (100 + p) / 100
    const r = build(k, `${p}%`, [`${(sp - cp)}%`, `${p + 10}%`, `${p / 2}%`, `${p + 5}%`], [`${p * 2}%`]); if (!r) return null
    return { prompt: `A trader buys an item for ₦${cp} and sells it for ₦${sp}. Find the percentage profit.`, ...r,
      explanation: `Profit = ${sp} − ${cp} = ₦${sp - cp}. Percentage profit = profit ÷ cost price × 100 = ${sp - cp} ÷ ${cp} × 100 = ${p}%.` }
  } },
  { id: 'linear-eq', topic: 'mth-algebra', make(k) {
    const x = k.int(-6, 9); const a = k.int(2, 7); const b = k.int(-9, 9); if (!b) return null
    const c = a * x + b
    const r = build(k, m(x), [m(x + 1), m(x - 1), m(-x), N((c + b) / a), N((c - b) / a + 2)], [m(x + 2)]); if (!r) return null
    return { prompt: `Solve for x: ${a}x ${b < 0 ? '−' : '+'} ${Math.abs(b)} = ${m(c)}`, ...r,
      explanation: `Move ${m(b)} across: ${a}x = ${m(c)} ${b < 0 ? '+' : '−'} ${Math.abs(b)} = ${m(c - b)}. Divide by ${a}: x = ${m(x)}.` }
  } },
  { id: 'simultaneous', topic: 'mth-algebra', make(k) {
    const x = k.int(2, 9), y = k.int(1, x - 1); const s = x + y, d = x - y
    const r = build(k, x * y, [x + y, x - y, x * y + 1, x * y - 1, s * d], [x * y + 2]); if (!r) return null
    return { prompt: `If x + y = ${s} and x − y = ${d}, find the value of xy.`, ...r,
      explanation: `Add the two equations: 2x = ${s + d}, so x = ${x}. Then y = ${s} − ${x} = ${y}. So xy = ${x} × ${y} = ${x * y}.` }
  } },
  { id: 'quadratic-roots', topic: 'mth-algebra', make(k) {
    const p = k.int(-6, 6), q = k.int(-6, 6); if (!p || !q || p === q) return null
    const b = -(p + q), c = p * q; const pair = (u, v) => { const [lo, hi] = [u, v].sort((s, t) => s - t); return `${m(lo)} and ${m(hi)}` }
    const r = build(k, pair(p, q), [pair(-p, -q), pair(p, -q), pair(-p, q)], [pair(p + 1, q), pair(p, q + 1)]); if (!r) return null
    const bt = b === 0 ? '' : b > 0 ? ` + ${b}x` : ` − ${-b}x`, ct = c > 0 ? ` + ${c}` : ` − ${-c}`
    return { prompt: `Find the roots of x²${bt}${ct} = 0.`, ...r,
      explanation: `Find two numbers that multiply to ${m(c)} and add to ${m(b)}: they are ${m(-p)} and ${m(-q)}. So (x ${p < 0 ? '+' : '−'} ${Math.abs(p)})(x ${q < 0 ? '+' : '−'} ${Math.abs(q)}) = 0 and x = ${m(p)} or ${m(q)}.` }
  } },
  { id: 'substitute', topic: 'mth-algebra', make(k) {
    const x = k.int(2, 5), y = k.int(-4, -1), a = k.int(2, 4), c = k.int(2, 5)
    const ans = a * x * x - x * y + c * y
    const r = build(k, m(ans), [m(a * x * x + x * y + c * y), m(a * x * x - x * y - c * y), m(a * x * x + x * y - c * y), m(a * x - x * y + c * y)], [m(ans + 2)]); if (!r) return null
    return { prompt: `If x = ${x} and y = ${m(y)}, evaluate ${a}x² − xy + ${c}y.`, ...r,
      explanation: `${a}(${x})² = ${a * x * x}. −xy = −(${x})(${m(y)}) = ${m(-x * y)}. ${c}y = ${m(c * y)}. Add: ${a * x * x} ${-x * y < 0 ? '−' : '+'} ${Math.abs(x * y)} ${c * y < 0 ? '−' : '+'} ${Math.abs(c * y)} = ${m(ans)}.` }
  } },
  { id: 'variation-direct', topic: 'mth-variation', make(k) {
    const kk = k.int(2, 9), x1 = k.int(2, 8); const x2 = k.int(x1 + 1, 15); const y1 = kk * x1, y2 = kk * x2
    const r = build(k, y2, [y1 + x2 - x1, y1 * x2, Math.round(y1 * x1 / x2), y2 + kk], [y2 - kk]); if (!r) return null
    return { prompt: `y varies directly as x. If y = ${y1} when x = ${x1}, find y when x = ${x2}.`, ...r,
      explanation: `y = kx. From ${y1} = k × ${x1}, k = ${kk}. Then y = ${kk} × ${x2} = ${y2}.` }
  } },
  { id: 'variation-inverse', topic: 'mth-variation', make(k) {
    const x1 = k.int(2, 6), y1 = k.int(3, 12); const K = x1 * y1
    const divs = []; for (let d = 2; d <= K; d++) if (K % d === 0 && d !== x1 && d <= 24) divs.push(d); if (!divs.length) return null
    const x2 = k.pick(divs); const y2 = K / x2
    const r = build(k, y2, [y1 * x2 / x1, y1 + x1 - x2 > 0 ? y1 + x1 - x2 : y1 + 1, K * x2, y1 * x1], [y2 + 1, y2 + 2]); if (!r) return null
    return { prompt: `y varies inversely as x. If y = ${y1} when x = ${x1}, find y when x = ${x2}.`, ...r,
      explanation: `y = k ÷ x, so k = xy = ${x1} × ${y1} = ${K}. Then y = ${K} ÷ ${x2} = ${y2}.` }
  } },
  { id: 'variation-square', topic: 'mth-variation', make(k) {
    const kk = k.int(2, 5), x1 = k.int(2, 4), x2 = k.int(5, 8); const y1 = kk * x1 * x1, y2 = kk * x2 * x2
    const r = build(k, y2, [kk * x1 * x2 * 1 + 0, y1 * x2 / x1, y1 + x2 * x2, y2 + kk], [y2 - kk, y2 + 2 * kk]); if (!r) return null
    return { prompt: `y varies as x². If y = ${y1} when x = ${x1}, find y when x = ${x2}.`, ...r,
      explanation: `y = kx². From ${y1} = k × ${x1 * x1}, k = ${kk}. Then y = ${kk} × ${x2}² = ${kk} × ${x2 * x2} = ${y2}.` }
  } },
  { id: 'sets-venn', topic: 'mth-sets-and-venn-diagrams', make(k) {
    const both = k.int(3, 10), mOnly = k.int(4, 14), pOnly = k.int(4, 14), neither = k.int(2, 8)
    const a = mOnly + both, b = pOnly + both, total = a + b - both + neither
    const ask = k.pick(['mOnly', 'neither', 'union'])
    const ans = ask === 'mOnly' ? mOnly : ask === 'neither' ? neither : a + b - both
    const text = ask === 'mOnly' ? 'study Mathematics only' : ask === 'neither' ? 'study neither subject' : 'study at least one of the two subjects'
    const r = build(k, ans, [a + b, a - both + 1 > 0 ? a : a + 1, total - a, b - both, both, a + b + both], [ans + 2, ans + 3, ans - 1]); if (!r) return null
    return { prompt: `In a class of ${total} students, ${a} study Mathematics, ${b} study Physics and ${both} study both. How many students ${text}?`, ...r,
      explanation: ask === 'mOnly'
        ? `Maths only = ${a} − ${both} (both) = ${mOnly}.`
        : `n(M ∪ P) = ${a} + ${b} − ${both} = ${a + b - both}. ${ask === 'union' ? '' : `Neither = ${total} − ${a + b - both} = ${neither}.`}`.trim() }
  } },
  { id: 'ap-term', topic: 'mth-sequences-and-series', make(k) {
    const a = k.int(-6, 9), d = k.int(2, 7), n = k.int(8, 20); const ans = a + (n - 1) * d
    const r = build(k, m(ans), [m(a + n * d), m(a + (n - 2) * d), m(n * d), m(ans + a)], [m(ans + d)]); if (!r) return null
    return { prompt: `Find the ${n}th term of the arithmetic progression ${m(a)}, ${m(a + d)}, ${m(a + 2 * d)}, …`, ...r,
      explanation: `The nth term is a + (n − 1)d. Here a = ${m(a)}, d = ${d} and n = ${n}: ${m(a)} + ${n - 1} × ${d} = ${m(ans)}.` }
  } },
  { id: 'ap-sum', topic: 'mth-sequences-and-series', make(k) {
    const a = k.int(-8, 6), d = k.int(2, 5), n = k.int(8, 25); const ans = n * (2 * a + (n - 1) * d) / 2
    const r = build(k, m(ans), [m(Math.round(n * (a + (n - 1) * d))), m(Math.round(n * (2 * a + n * d) / 2)), m(ans + n), m(ans - n)], [m(ans + d)]); if (!r) return null
    return { prompt: `Find the sum of the first ${n} terms of the progression ${m(a)}, ${m(a + d)}, ${m(a + 2 * d)}, …`, ...r,
      explanation: `S = n/2 × [2a + (n − 1)d] = ${n}/2 × [${m(2 * a)} + ${n - 1} × ${d}] = ${n}/2 × ${m(2 * a + (n - 1) * d)} = ${m(ans)}.` }
  } },
  { id: 'gp-term', topic: 'mth-sequences-and-series', make(k) {
    const a = k.int(1, 5), r0 = k.pick([2, 3]), n = k.int(4, 7); const ans = a * r0 ** (n - 1)
    const r = build(k, ans, [a * r0 ** n, a * r0 * (n - 1), a * r0 ** (n - 2), a + (n - 1) * r0], [ans + a]); if (!r) return null
    return { prompt: `Find the ${n}th term of the geometric progression ${a}, ${a * r0}, ${a * r0 * r0}, …`, ...r,
      explanation: `The nth term is a r^(n−1). Here a = ${a} and r = ${r0}: ${a} × ${r0}^${n - 1} = ${ans}.` }
  } },
  { id: 'gp-infinity', topic: 'mth-sequences-and-series', make(k) {
    const mm = k.pick([2, 3]); const a = mm === 2 ? 4 * k.int(1, 4) : 18 * k.int(1, 2); const ans = a * mm / (mm - 1)
    const r = build(k, ans, [a * (mm + 1) / mm, a * mm, a + a / mm, a / (mm - 1)], [ans + mm]); if (!r) return null
    return { prompt: `Find the sum to infinity of the series ${a} + ${a / mm} + ${a / mm / mm} + …`, ...r,
      explanation: `The common ratio is r = 1/${mm}. Sum to infinity = a ÷ (1 − r) = ${a} ÷ (1 − 1/${mm}) = ${a} ÷ ${mm - 1}/${mm} = ${ans}.` }
  } },
  { id: 'prob-simple', topic: 'mth-statistics-and-probability', make(k) {
    const red = k.int(2, 8), blue = k.int(2, 8), green = k.int(2, 8); const t = red + blue + green; const col = k.pick(['red', 'blue', 'green']); const n = { red, blue, green }[col]
    const r = build(k, frac(n, t), lt1([frac(n, t - n), frac(1, 3), frac(t - n, t), frac(n + 1, t)]), lt1([frac(n, t + 1), frac(n - 1 || 1, t)])); if (!r) return null
    return { prompt: `A bag contains ${red} red, ${blue} blue and ${green} green balls. One ball is picked at random. What is the probability that it is ${col}?`, ...r,
      explanation: `Probability = number of ${col} balls ÷ total balls = ${n} ÷ ${t} = ${frac(n, t)}.` }
  } },
  { id: 'prob-both-fail', topic: 'mth-statistics-and-probability', make(k) {
    const d1 = k.pick([2, 3, 4, 5]), n1 = k.int(1, d1 - 1), d2 = k.pick([3, 4, 5, 6]), n2 = k.int(1, d2 - 1)
    const ans = frac((d1 - n1) * (d2 - n2), d1 * d2)
    const r = build(k, ans, lt1([frac(n1 * n2, d1 * d2), frac(n1 * d2 + n2 * d1, d1 * d2), frac((d1 - n1) * d2 + (d2 - n2) * d1, d1 * d2), frac(d1 * d2 - n1 * n2, d1 * d2)]), lt1([frac(1, d1 * d2), frac(d1 * d2 - 1, d1 * d2)])); if (!r) return null
    return { prompt: `The probability that Ada passes an examination is ${n1}/${d1} and that Bayo passes is ${n2}/${d2}. Find the probability that BOTH fail.`, ...r,
      explanation: `P(Ada fails) = 1 − ${n1}/${d1} = ${frac(d1 - n1, d1)} and P(Bayo fails) = 1 − ${n2}/${d2} = ${frac(d2 - n2, d2)}. Multiply: ${frac(d1 - n1, d1)} × ${frac(d2 - n2, d2)} = ${ans}.` }
  } },
  { id: 'mean-median', topic: 'mth-statistics-and-probability', make(k) {
    const n = 5; const list = Array.from({ length: n }, () => k.int(2, 15)); const sorted = [...list].sort((a, b) => a - b)
    const mean = list.reduce((s, v) => s + v, 0) / n; const med = sorted[2]; const wantMean = k.r() < 0.5
    const ans = wantMean ? mean : med; if (wantMean && !Number.isInteger(mean * 10)) return null
    const r = build(k, fmt(ans, 1), [fmt(wantMean ? med : mean, 1), fmt(list[2], 1), fmt(sorted[1], 1), fmt(sorted[3], 1), fmt(ans + 1, 1)], [fmt(ans - 1, 1), fmt(ans + 2, 1)]); if (!r) return null
    return { prompt: `Find the ${wantMean ? 'mean' : 'median'} of ${list.join(', ')}.`, ...r,
      explanation: wantMean ? `Mean = sum ÷ number of values = ${list.reduce((s, v) => s + v, 0)} ÷ ${n} = ${fmt(mean, 1)}.` : `Arrange in order: ${sorted.join(', ')}. The middle value is ${med}.` }
  } },
  { id: 'comb-committee', topic: 'mth-combinations', make(k) {
    const n = k.int(5, 10), r0 = k.int(2, 4); const ans = nCr(n, r0)
    const r = build(k, ans, [nPr(n, r0), n * r0, nCr(n + 1, r0), nCr(n, r0 + 1)], [ans + n]); if (!r) return null
    return { prompt: `In how many ways can a committee of ${r0} be chosen from ${n} people?`, ...r,
      explanation: `Order does not matter, so use combinations: ${n}C${r0} = ${n}! ÷ (${r0}! × ${n - r0}!) = ${ans}.` }
  } },
  { id: 'perm-arrange', topic: 'mth-combinations', make(k) {
    const n = k.int(4, 7), r0 = k.int(2, 3); const ans = nPr(n, r0)
    const r = build(k, ans, [nCr(n, r0), n * r0, fact(n), n ** r0], [ans + n]); if (!r) return null
    return { prompt: `In how many ways can ${r0} prizes (first, second${r0 === 3 ? ' and third' : ''}) be given to ${n} contestants if nobody wins more than one?`, ...r,
      explanation: `Order matters, so use permutations: ${n}P${r0} = ${Array.from({ length: r0 }, (_, i) => n - i).join(' × ')} = ${ans}.` }
  } },
  { id: 'trig-values', topic: 'mth-trigonometry', make(k) {
    const T = [['sin 30°', 1, 2], ['cos 60°', 1, 2], ['tan 45°', 2, 2], ['sin 90°', 2, 2], ['cos 0°', 2, 2], ['cos 90°', 0, 2], ['sin 0°', 0, 2]] // value = v/2
    const A = k.pick(T), B = k.pick(T); if (A[0] === B[0]) return null
    const add = k.r() < 0.5; const num = add ? A[1] + B[1] : A[1] * B[1]; const den = add ? 2 : 4
    const ans = frac(num, den)
    const r = build(k, ans, [frac(A[1] + B[1] + 1, 2), frac(Math.abs(A[1] - B[1]) || 3, 2), frac(num + 1, den), '1/2', '2', '3/4'], ['0', '3/2']); if (!r) return null
    return { prompt: `Evaluate ${A[0]} ${add ? '+' : '×'} ${B[0]}.`, ...r,
      explanation: `${A[0]} = ${frac(A[1], 2)} and ${B[0]} = ${frac(B[1], 2)}. ${add ? 'Add' : 'Multiply'} them: ${ans}.` }
  } },
  { id: 'pythagoras', topic: 'mth-geometry-and-mensuration', make(k) {
    const T = k.pick([[3, 4, 5], [5, 12, 13], [8, 15, 17], [7, 24, 25]]); const s = k.int(1, 3)
    const [a, b, c] = T.map((v) => v * s); const wantHyp = k.r() < 0.5
    const ans = wantHyp ? c : b
    const r = build(k, `${ans} m`, [`${a + b} m`, `${wantHyp ? c - 1 : a + c} m`, `${wantHyp ? Math.round(Math.sqrt(a * a + b * b + 25)) : c - a} m`, `${wantHyp ? c + 1 : b + 1} m`], [`${ans + 2} m`]); if (!r) return null
    return { prompt: wantHyp ? `A ladder leans against a wall. Its foot is ${a} m from the wall and it reaches ${b} m up the wall. How long is the ladder?` : `A ladder ${c} m long leans against a wall with its foot ${a} m from the wall. How high up the wall does it reach?`, ...r,
      explanation: wantHyp ? `Use Pythagoras: length² = ${a}² + ${b}² = ${a * a + b * b}, so length = ${c} m.` : `Use Pythagoras: height² = ${c}² − ${a}² = ${c * c - a * a}, so height = ${b} m.` }
  } },
  { id: 'circle-area', topic: 'mth-geometry-and-mensuration', make(k) {
    const rad = k.pick([7, 14, 21, 3.5, 10.5]); const area = 22 * rad * rad / 7, circ = 2 * 22 * rad / 7; const wantArea = k.r() < 0.5
    const ans = wantArea ? area : circ; const alt = wantArea ? circ : area
    const r = build(k, `${fmt(ans, 2)} cm${wantArea ? '²' : ''}`, [`${fmt(alt, 2)} cm${wantArea ? '²' : ''}`, `${fmt(ans * 2, 2)} cm${wantArea ? '²' : ''}`, `${fmt(ans / 2, 2)} cm${wantArea ? '²' : ''}`, `${fmt(wantArea ? 22 * rad / 7 : 22 * rad * rad / 7 * 2, 2)} cm${wantArea ? '²' : ''}`], [`${fmt(ans + 11, 2)} cm${wantArea ? '²' : ''}`]); if (!r) return null
    return { prompt: `Find the ${wantArea ? 'area' : 'circumference'} of a circle of radius ${rad} cm. (Take π = 22/7)`, ...r,
      explanation: wantArea ? `Area = πr² = 22/7 × ${rad} × ${rad} = ${fmt(area, 2)} cm².` : `Circumference = 2πr = 2 × 22/7 × ${rad} = ${fmt(circ, 2)} cm.` }
  } },
  { id: 'cylinder-volume', topic: 'mth-geometry-and-mensuration', make(k) {
    const rad = k.pick([7, 14, 3.5]); const h = k.int(2, 10); const v = 22 * rad * rad * h / 7
    const r = build(k, `${fmt(v, 1)} cm³`, [`${fmt(v / h * 1, 1)} cm³`, `${fmt(2 * 22 * rad * h / 7, 1)} cm³`, `${fmt(v * 2, 1)} cm³`, `${fmt(v / 3, 1)} cm³`], [`${fmt(v + 22, 1)} cm³`]); if (!r) return null
    return { prompt: `Find the volume of a cylinder of radius ${rad} cm and height ${h} cm. (Take π = 22/7)`, ...r,
      explanation: `Volume = πr²h = 22/7 × ${rad} × ${rad} × ${h} = ${fmt(v, 1)} cm³.` }
  } },
  { id: 'polygon-angles', topic: 'mth-geometry-and-mensuration', make(k) {
    const n = k.pick([5, 6, 8, 9, 10, 12]); const ext = 360 / n; const sum = (n - 2) * 180; const ask = k.pick(['sum', 'ext', 'int'])
    const ans = ask === 'sum' ? sum : ask === 'ext' ? ext : 180 - ext
    const r = build(k, `${fmt(ans, 1)}°`, [`${fmt(n * 180, 1)}°`, `${fmt(sum - 180, 1)}°`, `${fmt(ask === 'ext' ? 180 - ext : ext, 1)}°`, `${fmt(360 / (n - 1), 1)}°`], [`${fmt(ans + 10, 1)}°`, `${fmt(ans - 10, 1)}°`]); if (!r) return null
    return { prompt: ask === 'sum' ? `What is the sum of the interior angles of a polygon with ${n} sides?` : ask === 'ext' ? `Find each exterior angle of a regular polygon with ${n} sides.` : `Find each interior angle of a regular polygon with ${n} sides.`, ...r,
      explanation: ask === 'sum' ? `Sum = (n − 2) × 180° = ${n - 2} × 180° = ${sum}°.` : ask === 'ext' ? `Exterior angle = 360° ÷ n = 360° ÷ ${n} = ${ext}°.` : `Exterior angle = 360° ÷ ${n} = ${ext}°. Interior angle = 180° − ${ext}° = ${180 - ext}°.` }
  } },
  { id: 'fraction-add', topic: 'mth-fractions', make(k) {
    const a = k.int(2, 9), b = k.int(2, 9); if (a === b) return null
    const ans = frac(a + b, a * b)
    const r = build(k, ans, [frac(2, a + b), frac(1, a + b), frac(1, a * b), frac(a * b, a + b)], [frac(a + b + 1, a * b)]); if (!r) return null
    return { prompt: `Simplify 1/${a} + 1/${b}.`, ...r,
      explanation: `Use a common denominator ${a * b}: ${b}/${a * b} + ${a}/${a * b} = ${a + b}/${a * b}${gcd(a + b, a * b) > 1 ? ` = ${ans}` : ''}.` }
  } },
  { id: 'gradient', topic: 'mth-coordinate-geometry', make(k) {
    const x1 = k.int(-4, 4), y1 = k.int(-4, 6); const dx = k.int(1, 5), dy = k.int(-6, 6); if (!dy) return null
    const x2 = x1 + dx, y2 = y1 + dy; const ans = frac(dy, dx)
    const r = build(k, m(ans), [m(frac(dx, dy)), m(frac(-dy, dx)), m(frac(y2 + y1, x2 + x1 || 1)), m(frac(dy, dx + 1))], [m(frac(dy + 1, dx))]); if (!r) return null
    return { prompt: `Find the gradient of the line joining (${m(x1)}, ${m(y1)}) and (${m(x2)}, ${m(y2)}).`, ...r,
      explanation: `Gradient = (y₂ − y₁) ÷ (x₂ − x₁) = (${m(y2)} − ${y1 < 0 ? `(${m(y1)})` : y1}) ÷ (${m(x2)} − ${x1 < 0 ? `(${m(x1)})` : x1}) = ${m(dy)}/${dx}${m(ans) === `${m(dy)}/${dx}` ? '' : ` = ${m(ans)}`}.` }
  } },
  { id: 'midpoint-distance', topic: 'mth-coordinate-geometry', make(k) {
    const x1 = k.int(-5, 3), y1 = k.int(-5, 3); const T = k.pick([[3, 4, 5], [6, 8, 10], [5, 12, 13]]); const x2 = x1 + T[0], y2 = y1 + T[1]
    const wantDist = k.r() < 0.5
    if (wantDist) {
      const r = build(k, T[2], [T[0] + T[1], T[2] + 1, T[2] * T[2], T[1]], [T[2] + 2]); if (!r) return null
      return { prompt: `Find the distance between the points (${m(x1)}, ${m(y1)}) and (${m(x2)}, ${m(y2)}).`, ...r,
        explanation: `Distance = √[(${m(x2)} − ${x1 < 0 ? `(${m(x1)})` : x1})² + (${m(y2)} − ${y1 < 0 ? `(${m(y1)})` : y1})²] = √(${T[0]}² + ${T[1]}²) = √${T[0] ** 2 + T[1] ** 2} = ${T[2]}.` }
    }
    const mx = (x1 + x2) / 2, my = (y1 + y2) / 2; const pt = (a, b) => `(${m(fmt(a, 1))}, ${m(fmt(b, 1))})`
    const r = build(k, pt(mx, my), [pt(x2 - x1, y2 - y1), pt(mx + 1, my), pt(mx, my + 1), pt(x1 + x2, y1 + y2)], [pt(mx - 1, my)]); if (!r) return null
    return { prompt: `Find the midpoint of the line joining (${m(x1)}, ${m(y1)}) and (${m(x2)}, ${m(y2)}).`, ...r,
      explanation: `Midpoint = ((x₁ + x₂)/2, (y₁ + y₂)/2) = (${m(x1 + x2)}/2, ${m(y1 + y2)}/2) = ${pt(mx, my)}.` }
  } },
  { id: 'differentiate', topic: 'mth-calculus', make(k) {
    const a = k.int(2, 6), n = k.int(2, 4), x = k.int(1, 3); const ans = a * n * x ** (n - 1)
    const r = build(k, ans, [a * x ** (n - 1), a * n * x ** n, n * x ** (n - 1), a * n], [ans + a, ans + n]); if (!r) return null
    return { prompt: `If y = ${a}x${sup(n)}, find dy/dx when x = ${x}.`, ...r,
      explanation: `Bring the power down and reduce it by one: dy/dx = ${a} × ${n} × x${n - 1 > 1 ? sup(n - 1) : ''} = ${a * n}x${n - 1 > 1 ? sup(n - 1) : ''}. At x = ${x}: ${a * n} × ${x ** (n - 1)} = ${ans}.` }
  } },
  { id: 'integrate', topic: 'mth-calculus', make(k) {
    const n = k.int(1, 3), t = k.int(1, 3), kk = k.int(1, 3); const coef = (n + 1) * t; const ans = t * kk ** (n + 1)
    const r = build(k, ans, [coef * kk ** n, t * kk ** n, ans + t, coef * kk ** (n + 1)], [ans + 2 * t, ans * 2]); if (!r) return null
    return { prompt: `Evaluate the integral of ${coef}x${n > 1 ? sup(n) : ''} dx from x = 0 to x = ${kk}.`, ...r,
      explanation: `Raise the power by one and divide by it: ∫${coef}x${n > 1 ? sup(n) : ''} dx = ${t}x${sup(n + 1)}. Put in the limits: ${t} × ${kk}${sup(n + 1)} − 0 = ${ans}.` }
  } },
  { id: 'remainder', topic: 'mth-polynomials', make(k) {
    const a = k.int(1, 3), b = k.int(-4, 4), c = k.int(-5, 5), d = k.int(-6, 6), r0 = k.int(-2, 3); if (!r0 || !b || !c || !d) return null
    const val = a * r0 ** 3 + b * r0 ** 2 + c * r0 + d
    const terms = `${a === 1 ? '' : a}x³ ${b < 0 ? '−' : '+'} ${Math.abs(b)}x² ${c < 0 ? '−' : '+'} ${Math.abs(c)}x ${d < 0 ? '−' : '+'} ${Math.abs(d)}`
    const r = build(k, m(val), [m(a * (-r0) ** 3 + b * (-r0) ** 2 + c * -r0 + d), m(val + 1), m(val - 2), m(d)], [m(val + 3)]); if (!r) return null
    return { prompt: `Find the remainder when ${terms} is divided by (x ${r0 < 0 ? '+' : '−'} ${Math.abs(r0)}).`, ...r,
      explanation: `By the remainder theorem, put x = ${m(r0)} into the polynomial: ${a}(${m(r0)})³ ${sg(b)}(${m(r0)})² ${sg(c)}(${m(r0)}) ${sg(d)} = ${m(val)}.` }
  } },
  { id: 'factor-theorem', topic: 'mth-polynomials', make(k) {
    const r0 = k.int(2, 5), kk = k.int(-5, 5); if (!kk) return null; const c = -r0 * (r0 + kk)
    const r = build(k, m(kk), [m(-kk), m(kk + 1), m(kk - 1), m(c / r0)], [m(kk + 2)]); if (!r) return null
    return { prompt: `If (x − ${r0}) is a factor of x² + kx ${c < 0 ? '−' : '+'} ${Math.abs(c)}, find the value of k.`, ...r,
      explanation: `If (x − ${r0}) is a factor, then x = ${r0} gives zero: ${r0}² + ${r0}k ${c < 0 ? '−' : '+'} ${Math.abs(c)} = 0, so ${r0}k = ${m(-(r0 * r0 + c))} and k = ${m(kk)}.` }
  } }
]

// ---------- Physics (g = 10 m/s²) ----------
const PHYSICS = [
  { id: 'v-u-at', topic: 'phy-mechanics', make(k) {
    const u = k.int(0, 12), a = k.int(2, 6), t = k.int(2, 9); const v = u + a * t
    const r = build(k, `${v} m/s`, [`${u + a} m/s`, `${a * t} m/s`, `${u * t + a} m/s`, `${v + a} m/s`], [`${v - a} m/s`]); if (!r) return null
    return { prompt: `A car moving at ${u} m/s accelerates uniformly at ${a} m/s² for ${t} s. Find its final velocity.`, ...r,
      explanation: `Use v = u + at = ${u} + ${a} × ${t} = ${v} m/s.` }
  } },
  { id: 'distance-suvat', topic: 'phy-mechanics', make(k) {
    const u = k.int(0, 10), a = 2 * k.int(1, 3), t = k.int(2, 8); const s = u * t + a * t * t / 2
    const r = build(k, `${s} m`, [`${u * t + a * t * t} m`, `${u * t} m`, `${a * t * t / 2} m`, `${(u + a * t) * t} m`], [`${s + a} m`]); if (!r) return null
    return { prompt: `A body starts with a velocity of ${u} m/s and accelerates uniformly at ${a} m/s² for ${t} s. How far does it travel?`, ...r,
      explanation: `Use s = ut + ½at² = ${u} × ${t} + ½ × ${a} × ${t}² = ${u * t} + ${a * t * t / 2} = ${s} m.` }
  } },
  { id: 'newton2', topic: 'phy-mechanics', make(k) {
    const mass = k.int(2, 12), a = k.int(2, 9), fr = k.pick([0, 0, 4, 6, 10]); const F = mass * a + fr
    const r = build(k, `${F} N`, [`${mass * a} N`, `${F + 2} N`, `${mass + a} N`, `${F + mass} N`, `${Math.max(1, mass * a - fr)} N`], [`${F + 5} N`]); if (!r) return null
    return { prompt: fr ? `A ${mass} kg block accelerates at ${a} m/s² against a constant friction force of ${fr} N. What force must be applied to it?` : `What force gives a mass of ${mass} kg an acceleration of ${a} m/s²?`, ...r,
      explanation: fr ? `Net force = ma = ${mass} × ${a} = ${mass * a} N. The applied force must also beat friction: ${mass * a} + ${fr} = ${F} N.` : `F = ma = ${mass} × ${a} = ${F} N.` }
  } },
  { id: 'work-power', topic: 'phy-mechanics', make(k) {
    const F = k.int(2, 20) * 10, d = k.int(2, 15), t = k.int(2, 10); const W = F * d; if (W % t) return null; const P = W / t
    const wantP = k.r() < 0.5; const ans = wantP ? P : W
    const r = build(k, `${ans} ${wantP ? 'W' : 'J'}`, [`${wantP ? W : P} ${wantP ? 'W' : 'J'}`, `${F + d} ${wantP ? 'W' : 'J'}`, `${ans * 2} ${wantP ? 'W' : 'J'}`, `${F * t} ${wantP ? 'W' : 'J'}`], [`${ans + 10} ${wantP ? 'W' : 'J'}`]); if (!r) return null
    return { prompt: wantP ? `A force of ${F} N moves a body ${d} m in ${t} s. What power is developed?` : `How much work is done when a force of ${F} N moves a body ${d} m in its direction?`, ...r,
      explanation: `Work = force × distance = ${F} × ${d} = ${W} J.${wantP ? ` Power = work ÷ time = ${W} ÷ ${t} = ${P} W.` : ''}` }
  } },
  { id: 'ke-pe', topic: 'phy-mechanics', make(k) {
    const useKE = k.r() < 0.5
    if (useKE) { const mass = 2 * k.int(1, 6), v = k.int(2, 10); const ke = mass * v * v / 2
      const r = build(k, `${ke} J`, [`${mass * v * v} J`, `${mass * v / 2} J`, `${mass * v} J`, `${ke + mass} J`], [`${ke * 2 + 10} J`]); if (!r) return null
      return { prompt: `Find the kinetic energy of a ${mass} kg body moving at ${v} m/s.`, ...r, explanation: `KE = ½mv² = ½ × ${mass} × ${v}² = ${ke} J.` } }
    const mass = k.int(2, 10), h = k.int(2, 20); const pe = mass * 10 * h
    const r = build(k, `${pe} J`, [`${mass * h} J`, `${pe / 2} J`, `${pe * 2} J`, `${mass * 9.8 * h} J`.replace(/(\.\d{2})\d+/, '$1')], [`${pe + 10} J`]); if (!r) return null
    return { prompt: `A ${mass} kg object is raised through ${h} m. Find the gain in potential energy. (g = 10 m/s²)`, ...r, explanation: `PE = mgh = ${mass} × 10 × ${h} = ${pe} J.` }
  } },
  { id: 'momentum-collision', topic: 'phy-mechanics', make(k) {
    for (let i = 0; i < 40; i++) {
      const m1 = k.int(1, 6), m2 = k.int(1, 6), u1 = k.int(2, 12), u2 = k.int(-4, 6); const tot = m1 * u1 + m2 * u2
      if (tot > 0 && tot % (m1 + m2) === 0) { const v = tot / (m1 + m2)
        const r = build(k, `${v} m/s`, [`${(u1 + u2) / 2} m/s`.replace(/(\.\d)\d+/, '$1'), `${v + 1} m/s`, `${v - 1 > 0 ? v - 1 : v + 2} m/s`, `${m1 * u1 / (m1 + m2)} m/s`.replace(/(\.\d{2})\d+/, '$1')], [`${v + 2} m/s`]); if (!r) continue
        return { prompt: `A ${m1} kg trolley moving at ${u1} m/s collides with a ${m2} kg trolley ${u2 === 0 ? 'at rest' : u2 < 0 ? `moving towards it at ${-u2} m/s` : `moving in the same direction at ${u2} m/s`}. They stick together. Find their common velocity.`, ...r,
          explanation: `Take the first trolley's direction as positive. Momentum before = momentum after: ${m1} × ${u1} + ${m2} × ${u2 < 0 ? `(${m(u2)})` : u2} = (${m1} + ${m2})v. So ${tot} = ${m1 + m2}v and v = ${v} m/s.` } }
    } return null
  } },
  { id: 'ohm', topic: 'phy-electricity-and-magnetism', make(k) {
    const I = k.int(1, 8), R = k.int(2, 15); const V = I * R; const ask = k.pick(['V', 'I', 'R'])
    const val = ask === 'V' ? V : ask === 'I' ? I : R; const unit = ask === 'V' ? 'V' : ask === 'I' ? 'A' : 'Ω'
    const r = build(k, `${val} ${unit}`, [`${ask === 'V' ? I + R : ask === 'I' ? V - R : V - I} ${unit}`, `${ask === 'V' ? V / 2 : val * 2} ${unit}`, `${ask === 'V' ? I : ask === 'I' ? R : V} ${unit}`, `${val + 2} ${unit}`], [`${val + 5} ${unit}`]); if (!r) return null
    return { prompt: ask === 'V' ? `A current of ${I} A flows through a ${R} Ω resistor. What is the voltage across it?` : ask === 'I' ? `A ${R} Ω resistor has ${V} V across it. What current flows?` : `A current of ${I} A flows when ${V} V is applied. What is the resistance?`, ...r,
      explanation: `Ohm's law: V = IR. ${ask === 'V' ? `V = ${I} × ${R} = ${V} V.` : ask === 'I' ? `I = V ÷ R = ${V} ÷ ${R} = ${I} A.` : `R = V ÷ I = ${V} ÷ ${I} = ${R} Ω.`}` }
  } },
  { id: 'resistors', topic: 'phy-electricity-and-magnetism', make(k) {
    const P = k.pick([[6, 3, 2], [12, 4, 3], [6, 6, 3], [20, 5, 4], [10, 10, 5], [15, 10, 6], [30, 20, 12], [12, 6, 4], [4, 4, 2]]); const par = k.r() < 0.5
    const [a, b, pr] = P; const ans = par ? pr : a + b
    const r = build(k, `${ans} Ω`, [`${par ? a + b : pr} Ω`, `${par ? a * b : a * b / (a + b) + 1} Ω`.replace(/(\.\d)\d+/, '$1'), `${Math.abs(a - b)} Ω`, `${ans + 1} Ω`], [`${ans + 3} Ω`]); if (!r) return null
    return { prompt: `Two resistors of ${a} Ω and ${b} Ω are connected in ${par ? 'parallel' : 'series'}. What is their combined resistance?`, ...r,
      explanation: par ? `Parallel: 1/R = 1/${a} + 1/${b} = ${a + b}/${a * b}, so R = ${a * b}/${a + b} = ${pr} Ω.` : `In series the resistances add: ${a} + ${b} = ${a + b} Ω.` }
  } },
  { id: 'energy-cost', topic: 'phy-electricity-and-magnetism', make(k) {
    const P = k.pick([40, 60, 100, 200, 500, 1000, 2000]), h = k.int(2, 10), rate = k.pick([20, 50, 60, 100]); const kwh = P * h / 1000; const cost = kwh * rate
    const r = build(k, fmt(kwh, 2) + ' kWh', [fmt(P * h, 0) + ' kWh', fmt(P / h / 1000, 3) + ' kWh', fmt(kwh * 10, 2) + ' kWh', fmt(kwh / 10, 3) + ' kWh'], [fmt(kwh + 1, 2) + ' kWh']); if (!r) return null
    return { prompt: `How much electrical energy does a ${P} W appliance use in ${h} hours?`, ...r,
      explanation: `Energy (kWh) = power in kW × time in hours = ${P / 1000} × ${h} = ${fmt(kwh, 2)} kWh.` }
  } },
  { id: 'wave-speed', topic: 'phy-waves-and-optics', make(k) {
    const f = k.pick([5, 10, 20, 50, 100, 200, 500]), lam = k.pick([0.2, 0.5, 1, 2, 4, 5]); const v = f * lam
    const r = build(k, `${fmt(v, 1)} m/s`, [`${fmt(f + lam, 1)} m/s`, `${fmt(f / lam, 1)} m/s`, `${fmt(lam / f, 3)} m/s`, `${fmt(v * 2, 1)} m/s`], [`${fmt(v + 10, 1)} m/s`]); if (!r) return null
    return { prompt: `A wave has a frequency of ${f} Hz and a wavelength of ${lam} m. Find its speed.`, ...r,
      explanation: `v = fλ = ${f} × ${lam} = ${fmt(v, 1)} m/s.` }
  } },
  { id: 'mirror-lens', topic: 'phy-waves-and-optics', make(k) {
    const f = k.pick([10, 12, 15, 20, 30]); const cands = []
    for (let d = 1; d <= f * f; d++) if ((f * f) % d === 0 && d <= 60) cands.push(d)
    const d = k.pick(cands); const u = f + d, v = f + f * f / d
    const r = build(k, `${v} cm`, [`${f + u} cm`, `${u - f} cm`, `${u * f} cm`, `${Math.round(u * f / (u + f) * 10) / 10} cm`], [`${v + 5} cm`]); if (!r) return null
    return { prompt: `An object is placed ${u} cm from a concave mirror of focal length ${f} cm. Find the image distance.`, ...r,
      explanation: `Use 1/f = 1/u + 1/v. So 1/v = 1/${f} − 1/${u} = ${u - f}/${f * u}. Then v = ${f * u}/${u - f} = ${v} cm.` }
  } },
  { id: 'echo', topic: 'phy-waves-and-optics', make(k) {
    const vs = k.pick([330, 340]); const t = k.pick([0.5, 1, 1.5, 2, 3, 4]); const dist = vs * t / 2
    const r = build(k, `${dist} m`, [`${vs * t} m`, `${dist * 2 + vs} m`, `${vs / t} m`, `${dist / 2} m`], [`${dist + 50} m`]); if (!r) return null
    return { prompt: `A man hears an echo ${t} s after shouting at a cliff. If sound travels at ${vs} m/s, how far away is the cliff?`, ...r,
      explanation: `The sound goes to the cliff and back, so the total distance is ${vs} × ${t} = ${vs * t} m. The cliff is half of that: ${dist} m.` }
  } },
  { id: 'heat-energy', topic: 'phy-thermal-physics', make(k) {
    const mass = k.pick([0.5, 1, 2, 3, 5]), dT = k.int(5, 40); const Q = mass * 4200 * dT
    const r = build(k, `${Q} J`, [`${mass * dT} J`, `${4200 * dT} J`, `${mass * 4200} J`, `${Q / 1000} J`], [`${Q + 4200} J`]); if (!r) return null
    return { prompt: `How much heat is needed to raise the temperature of ${mass} kg of water by ${dT} °C? (Specific heat capacity of water = 4200 J/kg°C)`, ...r,
      explanation: `Q = mcΔT = ${mass} × 4200 × ${dT} = ${Q} J.` }
  } },
  { id: 'latent-heat', topic: 'phy-thermal-physics', make(k) {
    const mass = k.pick([0.5, 1, 2, 3, 4]); const L = 334000; const Q = mass * L
    const r = build(k, `${Q} J`, [`${mass * 4200} J`, `${L / mass} J`, `${Q / 1000} J`, `${mass * 2260000} J`], [`${Q + L} J`]); if (!r) return null
    return { prompt: `How much heat is needed to melt ${mass} kg of ice at 0 °C? (Specific latent heat of fusion of ice = 334 000 J/kg)`, ...r,
      explanation: `Q = mL = ${mass} × 334 000 = ${Q} J. The temperature stays at 0 °C while the ice melts.` }
  } },
  { id: 'half-life', topic: 'phy-atomic-and-nuclear-physics', make(k) {
    const T = k.pick([2, 3, 4, 5, 6, 10]), n = k.int(2, 5); const N0 = k.pick([64, 80, 160, 320, 640]); const left = N0 / 2 ** n
    const r = build(k, `${left} g`, [`${N0 / n} g`, `${N0 - N0 / 2 ** n} g`, `${N0 / 2 ** (n - 1)} g`, `${N0 / 2 ** (n + 1)} g`], [`${left * 3} g`]); if (!r) return null
    return { prompt: `A radioactive sample of ${N0} g has a half-life of ${T} days. How much is left after ${T * n} days?`, ...r,
      explanation: `${T * n} days is ${n} half-lives. Halve the sample ${n} times: ${N0} ÷ 2${sup(n)} = ${N0} ÷ ${2 ** n} = ${left} g.` }
  } },
  { id: 'neutrons', topic: 'phy-atomic-and-nuclear-physics', make(k) {
    const Z = k.int(6, 30), A = Z * 2 + k.int(0, 8); const nn = A - Z
    const r = build(k, nn, [A + Z, Z, A, nn + 2, nn - 2], [nn + 1, nn - 1]); if (!r) return null
    return { prompt: `An atom has a mass number of ${A} and an atomic number of ${Z}. How many neutrons does it have?`, ...r,
      explanation: `Neutrons = mass number − atomic number = ${A} − ${Z} = ${nn}.` }
  } }
]

// ---------- Chemistry ----------
const AR = { H: 1, C: 12, N: 14, O: 16, Na: 23, Mg: 24, Al: 27, S: 32, Cl: 35.5, K: 39, Ca: 40, Fe: 56, Cu: 64, Zn: 65 }
const COMPOUNDS = [
  { f: 'H₂O', a: { H: 2, O: 1 } }, { f: 'CO₂', a: { C: 1, O: 2 } }, { f: 'NaCl', a: { Na: 1, Cl: 1 } }, { f: 'CaCO₃', a: { Ca: 1, C: 1, O: 3 } },
  { f: 'H₂SO₄', a: { H: 2, S: 1, O: 4 } }, { f: 'NaOH', a: { Na: 1, O: 1, H: 1 } }, { f: 'NH₃', a: { N: 1, H: 3 } }, { f: 'CH₄', a: { C: 1, H: 4 } },
  { f: 'MgO', a: { Mg: 1, O: 1 } }, { f: 'KOH', a: { K: 1, O: 1, H: 1 } }, { f: 'HCl', a: { H: 1, Cl: 1 } }, { f: 'Na₂CO₃', a: { Na: 2, C: 1, O: 3 } },
  { f: 'Ca(OH)₂', a: { Ca: 1, O: 2, H: 2 } }, { f: 'HNO₃', a: { H: 1, N: 1, O: 3 } }, { f: 'Al₂O₃', a: { Al: 2, O: 3 } }, { f: 'CuSO₄', a: { Cu: 1, S: 1, O: 4 } },
  { f: 'Fe₂O₃', a: { Fe: 2, O: 3 } }, { f: 'ZnO', a: { Zn: 1, O: 1 } }
]
const molar = (c) => Object.entries(c.a).reduce((s, [e, n]) => s + AR[e] * n, 0)
const arNote = (c) => Object.keys(c.a).map((e) => `${e} = ${AR[e]}`).join(', ')
const CHEMISTRY = [
  { id: 'molar-mass', topic: 'chm-stoichiometry-and-moles', make(k) {
    const c = k.pick(COMPOUNDS); const M = molar(c)
    const r = build(k, `${fmt(M, 1)} g/mol`, [`${fmt(M + 2, 1)} g/mol`, `${fmt(M - 2, 1)} g/mol`, `${fmt(M * 2, 1)} g/mol`, `${fmt(M + 16, 1)} g/mol`, `${fmt(M - 1, 1)} g/mol`], [`${fmt(M + 4, 1)} g/mol`]); if (!r) return null
    return { prompt: `Calculate the molar mass of ${c.f}. (${arNote(c)})`, ...r,
      explanation: `Add up the atomic masses of every atom in the formula: ${Object.entries(c.a).map(([e, n]) => `${n} × ${AR[e]}`).join(' + ')} = ${fmt(M, 1)} g/mol.` }
  } },
  { id: 'moles-from-mass', topic: 'chm-stoichiometry-and-moles', make(k) {
    const c = k.pick(COMPOUNDS); const M = molar(c); const n = k.pick([0.25, 0.5, 1, 2, 3, 5]); const mass = n * M; if (Math.abs(mass * 10 - Math.round(mass * 10)) > 1e-9) return null; const toMass = k.r() < 0.5
    if (toMass) { const r = build(k, `${fmt(mass, 1)} g`, [`${fmt(mass * 2, 1)} g`, `${fmt(M + n, 1)} g`, `${fmt(mass / 2, 1)} g`, `${fmt(M / n, 1)} g`], [`${fmt(mass + M, 1)} g`]); if (!r) return null
      return { prompt: `What is the mass of ${n} mol of ${c.f}? (${arNote(c)})`, ...r, explanation: `Molar mass of ${c.f} = ${fmt(M, 1)} g/mol. Mass = moles × molar mass = ${n} × ${fmt(M, 1)} = ${fmt(mass, 1)} g.` } }
    const r = build(k, `${n} mol`, [`${fmt(n * 2, 2)} mol`, `${fmt(n / 2, 3)} mol`, `${fmt(n + 1, 2)} mol`, `${fmt(mass, 1)} mol`], [`${fmt(n * 4, 2)} mol`]); if (!r) return null
    return { prompt: `How many moles are there in ${fmt(mass, 1)} g of ${c.f}? (${arNote(c)})`, ...r,
      explanation: `Molar mass of ${c.f} = ${fmt(M, 1)} g/mol. Moles = mass ÷ molar mass = ${fmt(mass, 1)} ÷ ${fmt(M, 1)} = ${n} mol.` }
  } },
  { id: 'avogadro', topic: 'chm-stoichiometry-and-moles', make(k) {
    const n = k.pick([0.5, 2, 3, 0.25, 4])
    const fm = (x) => { let e = 23; let y = x; while (y >= 10) { y /= 10; e += 1 } while (y < 1) { y *= 10; e -= 1 } return `${fmt(y, 3)} × 10${sup(e)}` }
    const ans = fm(6.02 * n)
    const r = build(k, ans, [fm(6.02 * n * 10), fm(6.02 / n), fm(6.02 + n), fm(6.02 * n / 10)], [fm(6.02 * (n + 1))]); if (!r) return null
    return { prompt: `How many particles are there in ${n} mol of a substance? (Avogadro's constant = 6.02 × 10²³ per mol)`, ...r,
      explanation: `Number of particles = moles × Avogadro's constant = ${n} × 6.02 × 10²³ = ${ans}.` }
  } },
  { id: 'percent-composition', topic: 'chm-stoichiometry-and-moles', make(k) {
    const c = k.pick(COMPOUNDS.filter((x) => Object.keys(x.a).length > 1)); const els = Object.keys(c.a); const e = k.pick(els); const M = molar(c); const p = AR[e] * c.a[e] / M * 100
    const others = els.filter((x) => x !== e); const alt = others.length ? AR[others[0]] * c.a[others[0]] / M * 100 : p / 2
    const r = build(k, `${fmt(p, 1)}%`, [`${fmt(alt, 1)}%`, `${fmt(AR[e] / M * 100, 1)}%`, `${fmt(p / 2, 1)}%`, `${fmt(100 - p, 1)}%`, `${fmt(p + 5, 1)}%`], [`${fmt(p - 5, 1)}%`]); if (!r) return null
    return { prompt: `Calculate the percentage by mass of ${e} in ${c.f}. (${arNote(c)})`, ...r,
      explanation: `Molar mass of ${c.f} = ${fmt(M, 1)}. Mass of ${e} in one mole = ${c.a[e]} × ${AR[e]} = ${fmt(AR[e] * c.a[e], 1)}. Percentage = ${fmt(AR[e] * c.a[e], 1)} ÷ ${fmt(M, 1)} × 100 = ${fmt(p, 1)}%.` }
  } },
  { id: 'boyle', topic: 'chm-gases-and-kinetic-theory', make(k) {
    const P1 = k.pick([1, 2, 3, 4, 5]), P2 = k.pick([1, 2, 3, 4, 5, 6, 8, 10]); if (P1 === P2) return null
    const V1 = (P2 / gcd(P1, P2)) * k.int(1, 4) * k.pick([1, 2])
    const V2 = P1 * V1 / P2
    const r = build(k, `${V2} dm³`, [`${P2 * V1 / P1} dm³`, `${V1 + P1 - P2 > 0 ? V1 + P1 - P2 : V1 + 2} dm³`, `${P1 * V1 * P2} dm³`, `${V2 + 2} dm³`], [`${V2 * 2} dm³`]); if (!r) return null
    return { prompt: `A gas occupies ${V1} dm³ at a pressure of ${P1} atm. What volume will it occupy at ${P2} atm if the temperature stays the same?`, ...r,
      explanation: `Boyle's law: P₁V₁ = P₂V₂. So V₂ = ${P1} × ${V1} ÷ ${P2} = ${V2} dm³.` }
  } },
  { id: 'charles', topic: 'chm-gases-and-kinetic-theory', make(k) {
    const T1 = k.pick([200, 250, 300, 400]), T2 = k.pick([100, 150, 300, 400, 500, 600, 800]); if (T1 === T2) return null
    const step = T1 / gcd(T1, T2); const V1 = step * k.int(1, 3); const V2 = V1 * T2 / T1; if (!Number.isInteger(V2)) return null
    const r = build(k, `${V2} dm³`, [`${V1 * T1 / T2} dm³`, `${V1 + 5} dm³`, `${V1 * T2} dm³`, `${V2 + V1} dm³`], [`${V2 + 5} dm³`]); if (!r) return null
    return { prompt: `A gas has a volume of ${V1} dm³ at ${T1} K. What is its volume at ${T2} K if the pressure is constant?`, ...r,
      explanation: `Charles' law: V₁/T₁ = V₂/T₂. So V₂ = ${V1} × ${T2} ÷ ${T1} = ${V2} dm³. (Temperature must be in kelvin.)` }
  } },
  { id: 'molar-volume', topic: 'chm-gases-and-kinetic-theory', make(k) {
    const c = k.pick(COMPOUNDS.filter((x) => ['CO₂', 'NH₃', 'CH₄', 'HCl'].includes(x.f))); const M = molar(c); const n = k.pick([0.5, 1, 2, 0.25]); const mass = n * M; const vol = n * 22.4; if (Math.abs(mass * 10 - Math.round(mass * 10)) > 1e-9) return null
    const r = build(k, `${fmt(vol, 1)} dm³`, [`${fmt(mass, 1)} dm³`, `${fmt(vol * 2, 1)} dm³`, `${fmt(vol / 2, 1)} dm³`, `${fmt(22.4 + n, 1)} dm³`], [`${fmt(vol + 11.2, 1)} dm³`]); if (!r) return null
    return { prompt: `What volume does ${fmt(mass, 1)} g of ${c.f} occupy at s.t.p.? (${arNote(c)}; molar volume = 22.4 dm³)`, ...r,
      explanation: `Moles = ${fmt(mass, 1)} ÷ ${fmt(M, 1)} = ${n} mol. Volume = ${n} × 22.4 = ${fmt(vol, 1)} dm³.` }
  } },
  { id: 'ph', topic: 'chm-acids-bases-and-salts', make(k) {
    const e = k.int(1, 13); const kind = k.pick(['h', 'oh']); const ans = kind === 'h' ? e : 14 - e
    const r = build(k, ans, [e, 14 - ans, 14 + ans > 14 ? 14 - ans + 1 : ans + 1, ans + 1, ans - 1, 7], [ans + 2, ans - 2]); if (!r) return null
    return { prompt: kind === 'h' ? `Find the pH of a solution in which [H⁺] = 1 × 10${sup('-' + e)} mol/dm³.` : `Find the pH of a solution in which [OH⁻] = 1 × 10${sup('-' + e)} mol/dm³.`, ...r,
      explanation: kind === 'h' ? `pH = −log[H⁺] = −log 10${sup('-' + e)} = ${e}.` : `pOH = −log[OH⁻] = ${e}. pH + pOH = 14, so pH = 14 − ${e} = ${14 - e}.` }
  } },
  { id: 'titration', topic: 'chm-acids-bases-and-salts', make(k) {
    const ratio = k.pick([1, 2]); const Ca = k.pick([0.1, 0.2, 0.5, 1]), Va = k.pick([10, 20, 25]), Vb = k.pick([20, 25, 40, 50]); const Cb = Ca * Va * ratio / Vb
    if (Math.abs(Cb * 1000 - Math.round(Cb * 1000)) > 1e-9) return null
    const r = build(k, `${fmt(Cb, 3)} mol/dm³`, [`${fmt(Ca * Va / Vb, 3)} mol/dm³`, `${fmt(Ca * Vb / Va, 3)} mol/dm³`, `${fmt(Cb * 2, 3)} mol/dm³`, `${fmt(Cb / 2, 3)} mol/dm³`], [`${fmt(Cb + 0.1, 3)} mol/dm³`]); if (!r) return null
    return { prompt: ratio === 1 ? `${Va} cm³ of HCl of concentration ${Ca} mol/dm³ exactly neutralises ${Vb} cm³ of NaOH solution. Find the concentration of the NaOH. (HCl + NaOH → NaCl + H₂O)` : `${Va} cm³ of H₂SO₄ of concentration ${Ca} mol/dm³ exactly neutralises ${Vb} cm³ of NaOH solution. Find the concentration of the NaOH. (H₂SO₄ + 2NaOH → Na₂SO₄ + 2H₂O)`, ...r,
      explanation: `Moles of acid = ${Ca} × ${Va}/1000 = ${fmt(Ca * Va / 1000, 4)} mol. The mole ratio acid : base is 1 : ${ratio}, so moles of NaOH = ${fmt(Ca * Va * ratio / 1000, 4)} mol. Concentration = moles ÷ volume in dm³ = ${fmt(Ca * Va * ratio / 1000, 4)} ÷ ${Vb / 1000} = ${fmt(Cb, 3)} mol/dm³.` }
  } },
  { id: 'concentration', topic: 'chm-acids-bases-and-salts', make(k) {
    const c = k.pick(COMPOUNDS.filter((x) => ['NaOH', 'KOH', 'HCl', 'NaCl'].includes(x.f))); const M = molar(c); const C = k.pick([0.1, 0.2, 0.5, 1, 2]); const V = k.pick([0.25, 0.5, 1, 2]); const mass = C * M * V; if (Math.abs(mass * 10 - Math.round(mass * 10)) > 1e-9) return null
    const r = build(k, `${fmt(C, 2)} mol/dm³`, [`${fmt(C * 2, 2)} mol/dm³`, `${fmt(C / 2, 3)} mol/dm³`, `${fmt(mass / V, 2)} mol/dm³`, `${fmt(mass / M, 2)} mol/dm³`], [`${fmt(C + 0.3, 2)} mol/dm³`]); if (!r) return null
    return { prompt: `${fmt(mass, 1)} g of ${c.f} is dissolved in water to make ${V} dm³ of solution. Find the concentration in mol/dm³. (${arNote(c)})`, ...r,
      explanation: `Moles = ${fmt(mass, 1)} ÷ ${fmt(M, 1)} = ${fmt(mass / M, 3)} mol. Concentration = moles ÷ volume = ${fmt(mass / M, 3)} ÷ ${V} = ${fmt(C, 2)} mol/dm³.` }
  } },
  { id: 'dilution', topic: 'chm-acids-bases-and-salts', make(k) {
    const C1 = k.pick([1, 2, 0.5, 0.4, 0.2]), V1 = k.pick([10, 20, 25, 50]), V2 = k.pick([100, 200, 250, 500]); const C2 = C1 * V1 / V2
    const r = build(k, `${fmt(C2, 3)} mol/dm³`, [`${fmt(C1 * V2 / V1, 3)} mol/dm³`, `${fmt(C1 / 2, 3)} mol/dm³`, `${fmt(C1 * V1, 3)} mol/dm³`, `${fmt(C2 * 10, 3)} mol/dm³`], [`${fmt(C2 * 2, 3)} mol/dm³`]); if (!r) return null
    return { prompt: `${V1} cm³ of a ${C1} mol/dm³ solution is diluted with water to ${V2} cm³. What is the new concentration?`, ...r,
      explanation: `C₁V₁ = C₂V₂. So C₂ = ${C1} × ${V1} ÷ ${V2} = ${fmt(C2, 3)} mol/dm³.` }
  } },
  { id: 'electrons-config', topic: 'chm-atomic-structure-and-bonding', make(k) {
    const Z = k.int(3, 20); const shells = []; let left = Z; for (const cap of [2, 8, 8, 2]) { const t = Math.min(cap, left); if (t) shells.push(t); left -= t }
    const cfg = shells.join(', '); const alt = (arr) => arr.join(', ')
    const wrongA = [...shells]; wrongA[wrongA.length - 1] += 1; wrongA[0] = Math.max(1, wrongA[0] - 1)
    const w1 = alt([Z - 2 > 0 ? 2 : 1, ...[Z - 2]].filter(Boolean)); const w2 = alt(wrongA)
    const r = build(k, cfg, [w1, w2, alt([...shells].reverse()), alt([Z])], [alt([2, 8, Z - 10 > 0 ? Z - 10 : 1]), alt([2, 6, Math.max(1, Z - 8)])]); if (!r) return null
    return { prompt: `What is the electron arrangement of an atom with atomic number ${Z}?`, ...r,
      explanation: `An atom has ${Z} electrons. Fill the shells in order: the first holds 2, the second 8, and the third 8 (up to element 20). That gives ${cfg}.` }
  } },
  { id: 'valence', topic: 'chm-atomic-structure-and-bonding', make(k) {
    const Z = k.int(3, 20); const sh = []; let left = Z; for (const cap of [2, 8, 8, 2]) { const t = Math.min(cap, left); if (t) sh.push(t); left -= t }
    const val = sh[sh.length - 1]
    const r = build(k, val, [Z, sh.length, 8 - val || 7, val + 1, sh[0]], [val + 2, Math.max(1, val - 1)]); if (!r) return null
    return { prompt: `How many valence electrons does an atom of atomic number ${Z} have?`, ...r,
      explanation: `The electron arrangement is ${sh.join(', ')}. The valence electrons are the ones in the outermost shell: ${val}.` }
  } },
  { id: 'isotopes-ram', topic: 'chm-atomic-structure-and-bonding', make(k) {
    const a = k.pick([10, 35, 63, 24, 20]); const p = k.pick([10, 20, 25, 30, 40, 60, 70, 75, 80]); const ram = (a * p + (a + 2) * (100 - p)) / 100
    const r = build(k, fmt(ram, 2), [fmt(a + 1, 2), fmt((a * (100 - p) + (a + 2) * p) / 100, 2), fmt(a + 2, 2), fmt(a + p / 100, 2), fmt(ram + 0.5, 2)], [fmt(ram - 0.5, 2), fmt(ram + 1, 2)]); if (!r) return null
    return { prompt: `An element has two isotopes: ${p}% of mass number ${a} and ${100 - p}% of mass number ${a + 2}. Calculate its relative atomic mass.`, ...r,
      explanation: `Relative atomic mass = (${a} × ${p} + ${a + 2} × ${100 - p}) ÷ 100 = ${a * p + (a + 2) * (100 - p)} ÷ 100 = ${fmt(ram, 2)}.` }
  } },
  { id: 'faraday', topic: 'chm-electrochemistry', make(k) {
    const M = k.pick([['Cu', 2, 64], ['Ag', 1, 108], ['Zn', 2, 65], ['Al', 3, 27]]); const mol = k.pick([0.1, 0.2, 0.5, 1]); const I = k.pick([1, 2, 5, 10]); const Q = 96500 * mol; const t = Q / I
    const mass = mol / M[1] * M[2]
    const r = build(k, `${fmt(mass, 2)} g`, [`${fmt(mol * M[2], 2)} g`, `${fmt(mass * 2, 2)} g`, `${fmt(mass / 2, 2)} g`, `${fmt(mass * M[1], 2)} g`], [`${fmt(mass + 1, 2)} g`]); if (!r) return null
    const ion = `${M[0]}${M[1] > 1 ? sup(M[1]) : ''}⁺`
    return { prompt: `A current of ${I} A is passed through a solution containing ${ion} ions for ${t} seconds. What mass of ${M[0]} is deposited? (${M[0]} = ${M[2]}; 1 faraday = 96 500 C)`, ...r,
      explanation: `Charge = It = ${I} × ${t} = ${Q} C. Moles of electrons = ${Q} ÷ 96 500 = ${mol}. ${M[0]} needs ${M[1]} electron${M[1] > 1 ? 's' : ''} per atom, so moles of ${M[0]} = ${mol} ÷ ${M[1]} = ${fmt(mol / M[1], 4)}. Mass = ${fmt(mol / M[1], 4)} × ${M[2]} = ${fmt(mass, 2)} g.` }
  } },
  { id: 'oxidation-number', topic: 'chm-redox-reactions', make(k) {
    const T = [['Mn', 'KMnO₄', 7], ['Cr', 'K₂Cr₂O₇', 6], ['S', 'H₂SO₄', 6], ['N', 'HNO₃', 5], ['N', 'NH₃', -3], ['C', 'CO₂', 4], ['Cl', 'KClO₃', 5], ['Mn', 'MnO₂', 4], ['S', 'Na₂SO₃', 4], ['P', 'H₃PO₄', 5], ['N', 'NO₂', 4], ['Fe', 'Fe₂O₃', 3], ['Cl', 'HClO₄', 7]]
    const [el, f, ox] = k.pick(T); const show = (v) => (v > 0 ? `+${v}` : m(v))
    const r = build(k, show(ox), [show(-ox), show(ox + 1), show(ox - 1), show(ox + 2), show(ox - 2)], [show(ox * 2), '0']); if (!r) return null
    return { prompt: `What is the oxidation number of ${el} in ${f}?`, ...r,
      explanation: `Use the usual numbers (O = −2, H = +1, K and Na = +1) and make the whole compound add up to zero. That leaves ${el} = ${show(ox)}.` }
  } }
]

const ALL = { PMTH: MATHS, PPHY: PHYSICS, PCHM: CHEMISTRY }
const ID_RE = /^g\.([A-Z]+)\.(.+)\.(\d+)$/

/** Topic ids that have generated drills, for a subject. */
export function drillTopics(code) { return [...new Set((ALL[code] || []).map((t) => t.topic))] }
export function hasDrill(code, topicId) { return (ALL[code] || []).some((t) => t.topic === topicId) }
export function templateCount(code, topicId) { return (ALL[code] || []).filter((t) => t.topic === topicId).length }
export const ALL_TEMPLATES = ALL

/** One question from a template with a seed. Returns null if the numbers picked did not make a good question. */
export function makeQuestion(code, tpl, seed) {
  const kit = makeKit(rng(seed))
  const q = tpl.make(kit)
  if (!q) return null
  return { id: `g.${code}.${tpl.id}.${seed}`, prompt: q.prompt, options: q.options, correctIndex: q.correctIndex, explanation: q.explanation, topicId: tpl.topic, generated: true }
}

/** n fresh, different questions for a topic. `seedBase` makes a set repeatable (used by tests). */
export function generateSet(code, topicId, n = 10, seedBase = Math.floor(Math.random() * 1e9)) {
  const tpls = (ALL[code] || []).filter((t) => t.topic === topicId)
  if (!tpls.length) return []
  const out = [], seen = new Set()
  let seed = seedBase, tries = 0, i = 0
  while (out.length < n && tries < n * 60) {
    const tpl = tpls[i % tpls.length]; i += 1; tries += 1; seed += 7919
    const q = makeQuestion(code, tpl, seed)
    if (q && !seen.has(q.prompt)) { seen.add(q.prompt); out.push(q) }
  }
  return out
}
