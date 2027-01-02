import assert from 'node:assert/strict'
import { prepareText, toChunks, buildQueue } from './speech.js'
assert.equal(prepareText('Mr. Okafor paid ₦1,500 (about 5%) — e.g. cash.'), 'Mister Okafor paid 1,500 naira, about 5 percent, , for example, cash.'.replace(', ,', ','))
assert.match(prepareText('Read Mark 4:35-41 today'), /Mark 4, verses 35 to 41/)
assert.match(prepareText('See John 3:16.'), /John 3, verse 16\./)
assert.equal(prepareText('**Bold** and `code` ▸ text'), 'Bold and code text')
// sentences keep their punctuation; decimals and abbreviations do not split
const c = toChunks('He asked, "Who is there?" Nobody answered! The price rose by 3.5 percent. Mr. Bello left.')
assert.deepEqual(c, ['He asked, Who is there?', 'Nobody answered!', 'The price rose by 3.5 percent.', 'Mister Bello left.'])
// long sentences are cut at commas, never mid-word
const long = ('word '.repeat(30) + ', ').repeat(4) + 'end.'
const lc = toChunks(long, 200)
assert.ok(lc.length >= 3 && lc.every((x) => x.length <= 205), JSON.stringify(lc.map((x) => x.length)))
// queue marks the last chunk of each unit and pauses there
const q = buildQueue([{ id: 'a', text: 'One. Two.' }, { id: 'b', text: 'Three.', pause: 900 }])
assert.equal(q.length, 2); assert.equal(q[0].last, true); assert.equal(q[1].pause, 900); assert.equal(q[0].text, 'One. Two.')
assert.deepEqual(toChunks(''), []); assert.deepEqual(toChunks('...'), [])
console.log('speech ok')
assert.match(prepareText('Creation, Genesis 1:1–2:25: God created'), /Genesis 1, verse 1, to chapter 2, verse 25/)
console.log('speech ok 2')
// dialogue is separated from narration and gets its own pitch; a heading is slower
const d = buildQueue([{ id: 'h', text: 'Chapter one', kind: 'heading' }, { id: 's', text: 'He said, "Come here now." She ran.' }])
assert.equal(d[0].rate, 0.92); assert.ok(d.some((x) => x.pitch > 1 && /Come here now/.test(x.text))); assert.ok(d.some((x) => x.pitch === 1 && /She ran/.test(x.text)))
assert.ok(buildQueue([{ id: 'x', text: 'A. '.repeat(200) }]).every((x) => x.text.length <= 235))
console.log('speech ok 3')
