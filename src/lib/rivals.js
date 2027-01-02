// The nudges that keep students competing: "Ada just passed you", "Tunde is 40 XP ahead", "take a mock to fight back".
// Pure text-building lives here so it can be tested; the page only fetches the neighbours and shows the result.

const KEY = 'fc_rival_v1'

export function readLast(uid) {
  try {
    return JSON.parse(window.localStorage.getItem(`${KEY}_${uid}`) || 'null')
  } catch {
    return null
  }
}
export function saveLast(uid, value) {
  try {
    window.localStorage.setItem(`${KEY}_${uid}`, JSON.stringify(value))
  } catch { /* storage blocked: the message simply repeats next time */ }
}

/**
 * Decides what to say. `near` = { mine, above, below } from the board, `last` = what we saw last time.
 * Returns { kind, text, rival } or null. Kinds: passed, gap, chased, lead, start.
 */
export function rivalMessage(near, last, { kind = 'weekly' } = {}) {
  if (!near) return null
  const { mine, above, below } = near
  const span = kind === 'weekly' ? 'this week' : 'overall'
  if (above && last?.belowUid && above.uid === last.belowUid && above.xp > mine) {
    return { kind: 'passed', rival: above, gap: above.xp - mine, text: `${above.name} just passed you ${span}! They are ${above.xp - mine} XP ahead. Take a mock test and take your place back.` }
  }
  if (above && above.xp > mine && above.xp - mine <= 200) {
    return { kind: 'gap', rival: above, gap: above.xp - mine, text: `${above.name} is only ${above.xp - mine} XP ahead of you ${span}. One mock test could put you in front.` }
  }
  if (below && mine > below.xp && mine - below.xp <= 120) {
    return { kind: 'chased', rival: below, gap: mine - below.xp, text: `${below.name} is ${mine - below.xp} XP behind you and closing in. Study a little more to stay ahead.` }
  }
  if (!above && below) {
    return { kind: 'lead', rival: below, gap: mine - below.xp, text: `You are in first place ${span}! Keep going to hold it.` }
  }
  if (above) {
    return { kind: 'gap', rival: above, gap: above.xp - mine, text: `${above.name} is ${above.xp - mine} XP ahead of you ${span}. Answer a few more questions to close the gap.` }
  }
  return null
}

/** The bit we remember, so the next visit can spot "they passed you". */
export function rememberOf(near) {
  return near ? { belowUid: near.below ? near.below.uid : null, aboveUid: near.above ? near.above.uid : null, mine: near.mine } : null
}

/** Small daily encouragement when there is no rival message to show. */
export function studyNudge(date = new Date(), { exam = false } = {}) {
  const lines = exam
    ? [
        'Students who take a mock every week score much higher on exam day. Take one today.',
        'Fix one weak topic today. Small wins add up to a big UTME score.',
        'Ten past questions a day keeps the fear away. Start now.',
        'The best time to practise was yesterday. The second best is now.',
        'Beat your last mock score today. You know you can.'
      ]
    : [
        'Answer 20 questions today and keep your streak alive.',
        'One topic test today moves you up the board.',
        'Your future CGPA is built one study session at a time. Start one now.',
        'Take the daily challenge. It is only five questions.',
        'Revise your weakest topic first. It is the fastest way to climb.'
      ]
  const day = Math.floor(date.getTime() / 86400000)
  return lines[day % lines.length]
}
