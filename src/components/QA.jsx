import React from 'react'

// One look for every question and every solution in the app (lessons, practice, tests, JAMB and Post-UTME):
//   a QUESTION box, and a separate SOLUTION box that shows the right answer first, then the working.

export function Rich({ text }) {
  const parts = String(text == null ? '' : text).split('**')
  return parts.map((p, i) => (i % 2 ? <strong key={i} className="font-semibold">{p}</strong> : <React.Fragment key={i}>{p}</React.Fragment>))
}

/** The question, in its own box. `n` shows "Question 3". Children are the question text (and any figure). */
export function QuestionBox({ n, label = 'Question', children, className = '' }) {
  return (
    <div className={`q-box rounded-xl border-2 border-cobalt/20 bg-cobalt-pale/60 border-l-[6px] border-l-cobalt px-4 py-3.5 mb-3 ${className}`} data-testid="question-box">
      <div className="font-mono text-[11px] font-bold uppercase tracking-wider text-cobalt-deep mb-1.5">{n ? `${label} ${n}` : label}</div>
      <div className="text-[15.5px] font-medium leading-relaxed whitespace-pre-wrap">{children}</div>
    </div>
  )
}

// The working is shown one step per line when the explanation has line breaks, otherwise as plain text.
function Steps({ text }) {
  const lines = String(text == null ? '' : text).split(/\n+/).map((l) => l.trim()).filter(Boolean)
  if (lines.length < 2) return <p className="text-[14.5px] leading-relaxed"><Rich text={lines[0] || ''} /></p>
  return (
    <ol className="space-y-1.5">
      {lines.map((l, i) => (
        <li key={i} className="step-in flex gap-2.5 text-[14.5px] leading-relaxed" style={{ '--i': i }}>
          <span className="font-mono text-[11px] font-bold text-graphite/40 mt-1 shrink-0 w-4 text-right">{i + 1}.</span>
          <span><Rich text={l} /></span>
        </li>
      ))}
    </ol>
  )
}

/**
 * The solution, in its own box below the question.
 *  ok = true (answered correctly), false (wrong), null (not answered: just show the solution)
 *  answer = the right answer as text (for example "B. 12 m/s")
 */
export function SolutionBox({ ok = null, answer, children, explanation, testId, className = '' }) {
  const tone = ok === false ? 'border-rose/40 bg-rose-pale' : 'border-mint/40 bg-mint-pale'
  const head = ok === true ? 'Correct' : ok === false ? 'Not quite' : 'Solution'
  return (
    <div className={`sol-box solution-in rounded-xl border-2 px-4 py-3.5 mt-3 ${tone} ${className}`} data-testid={testId || 'solution-box'}>
      <div className="flex items-center justify-between mb-2">
        <span className="font-mono text-[11px] font-bold uppercase tracking-wider text-graphite/65">Solution</span>
        {ok !== null && <span className={`text-[12px] font-extrabold ${ok ? 'text-mint' : 'text-rose'}`}>{ok ? '✓ ' : '✗ '}{head}</span>}
      </div>
      {answer && <div className="text-[14.5px] font-bold mb-2 bg-white/70 rounded-lg px-3 py-2"><span className="text-mint">Answer:</span> <Rich text={answer} /></div>}
      {children || <Steps text={explanation} />}
    </div>
  )
}

/** "B. text" for an option, tolerating options that are pictures or objects. */
export function answerLine(options, index) {
  const o = options && options[index]
  const letter = String.fromCharCode(65 + index)
  return typeof o === 'string' && o ? `${letter}. ${o}` : `Option ${letter}`
}
