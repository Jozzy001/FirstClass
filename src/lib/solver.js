// Equation solvers for the calculator tools.

/** Roots of ax² + bx + c = 0. Returns { kind: 'two'|'one'|'complex'|'linear'|'none'|'any', roots, discriminant }. */
export function solveQuadratic(a, b, c) {
  if (![a, b, c].every(Number.isFinite)) return null
  if (a === 0) {
    if (b === 0) return { kind: c === 0 ? 'any' : 'none', roots: [] }
    return { kind: 'linear', roots: [-c / b || 0] }
  }
  const d = b * b - 4 * a * c
  if (d > 0) {
    // the stable form avoids losing digits when b is large
    const q = -0.5 * (b + Math.sign(b || 1) * Math.sqrt(d))
    const r = [q / a, c / q].sort((x, y) => x - y)
    return { kind: 'two', roots: r, discriminant: d }
  }
  if (d === 0) return { kind: 'one', roots: [-b / (2 * a) || 0], discriminant: 0 }
  return { kind: 'complex', roots: [{ re: -b / (2 * a) || 0, im: Math.sqrt(-d) / (2 * a) }, { re: -b / (2 * a) || 0, im: -Math.sqrt(-d) / (2 * a) }], discriminant: d }
}

/** Solve A·x = b for a square system (2x2 or 3x3) by Gaussian elimination with partial pivoting. Returns { x } or { error }. */
export function solveLinear(A, b) {
  const n = b.length
  const M = A.map((row, i) => [...row, b[i]])
  if (M.some((r) => r.some((v) => !Number.isFinite(v)))) return { error: 'Fill in every box with a number' }
  for (let col = 0; col < n; col++) {
    let piv = col
    for (let r = col + 1; r < n; r++) if (Math.abs(M[r][col]) > Math.abs(M[piv][col])) piv = r
    if (Math.abs(M[piv][col]) < 1e-12) return { error: 'No single answer: the equations repeat each other or contradict' }
    ;[M[col], M[piv]] = [M[piv], M[col]]
    for (let r = col + 1; r < n; r++) {
      const f = M[r][col] / M[col][col]
      for (let k = col; k <= n; k++) M[r][k] -= f * M[col][k]
    }
  }
  const x = new Array(n).fill(0)
  for (let i = n - 1; i >= 0; i--) {
    let s = M[i][n]
    for (let k = i + 1; k < n; k++) s -= M[i][k] * x[k]
    x[i] = s / M[i][i]
  }
  return { x }
}
