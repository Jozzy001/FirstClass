#!/usr/bin/env python3
"""Turn the FOT question packs for ONE subject into Alma Online course files.

  python3 scripts/import-jamb.py <fot-project-folder> english JENG "Use of English"

Writes src/data/<code>_questions.json (+ the diagrams into public/figures/). Re-running it is safe:
it rebuilds the questions file from the packs every time. It never touches <code>_notes.json or
<code>_lessons.json, which hold the hand-written notes.
"""
import base64, hashlib, json, os, re, sys, collections

fot, subject, code, title = sys.argv[1:5]
root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
norm = lambda s: re.sub(r'[^a-z0-9]', '', str(s).lower())

# topic titles come from FOT's syllabus file (the ids are what the packs use)
syl = open(os.path.join(fot, 'src/data/syllabus.js'), encoding='utf8').read()
block = re.search(r"\n  %s: \{(.*?)\n  \},?\n" % re.escape(subject), syl, re.S)
titles = dict(re.findall(r"t\('([a-z0-9-]+)', '((?:[^'\\]|\\.)*)'", block.group(1) if block else syl))
titles = {k: v.replace("\\'", "'") for k, v in titles.items()}
titles.update({'eng-mixed': 'Mixed Practice: Older Past Questions', 'eng-wounds-to-wings': 'Wounds to Wings (2027 JAMB Novel)'})

index = [m for m in json.load(open(os.path.join(fot, 'public/packs/index.json'))) if m['subject'] == subject]
index.sort(key=lambda m: (m['id'].startswith('fot-'), m['id']))   # JAMB past questions first, FOT classwork after

DROP_TOPICS = {'eng-lekki-headmaster'}   # the 2025 and 2026 set text; JAMB replaced it with Wounds to Wings for 2027
SOUND_TOPICS = {'eng-consonants', 'eng-vowels', 'eng-word-stress', 'eng-emphatic-stress'}
SOUND_WORDS = re.compile(r'sound|pronounc|stress|syllable|rhym|underlin|capital|emphasi|phonetic|vowel|consonant', re.I)
EXTRA_TITLES = {'eng-mixed': 'Mixed Practice: Older Past Questions'}
passages, topics, seen = {}, collections.OrderedDict(), {}
stats = collections.Counter()
figdir = os.path.join(root, 'public', 'figures')
os.makedirs(figdir, exist_ok=True)

def save_image(data_url):
    m = re.match(r'data:image/(\w+);base64,(.*)$', data_url, re.S)
    if not m: return None
    raw = base64.b64decode(m.group(2))
    name = f"{code.lower()}-{hashlib.sha1(raw).hexdigest()[:10]}.{'webp' if m.group(1) == 'webp' else m.group(1)}"
    with open(os.path.join(figdir, name), 'wb') as f: f.write(raw)
    return name

for meta in index:
    pack = json.load(open(os.path.join(fot, 'public/packs', meta['file']), encoding='utf8'))
    pk = {p['key']: p for p in pack.get('passages', [])}
    classwork = meta['id'].startswith('fot-')
    for q in pack['questions']:
        opts = q['options']
        a = q.get('answer')
        same = lambda o: re.sub(r'\s+', ' ', o.strip().lower()).rstrip('.')   # keeps apostrophes: Students / Student's are different options
        if not (isinstance(a, int) and 0 <= a < len(opts)) or len(set(map(same, opts))) != len(opts):
            stats['skipped: unusable answer or repeated options'] += 1
            continue
        psg = pk.get(q.get('passageKey'))
        key = norm((psg or {}).get('text', ''))[:80] + '|' + norm(q['text']) + '|' + norm('|'.join(opts))
        exp = (q.get('explanation') or '').strip()
        if key in seen:
            stats['duplicates removed'] += 1
            prev = seen[key]
            if len(exp) > len(prev.get('explanation', '')) + 20 and not re.match(r'^the correct answer is', exp, re.I): prev['explanation'] = exp
            continue
        pkey = None
        if psg:
            pkey = hashlib.sha1((norm(psg.get('title', '')) + norm(psg.get('text', ''))).encode()).hexdigest()[:8]
            if pkey not in passages:
                p = {'title': psg.get('title', ''), 'text': psg.get('text', '')}
                if psg.get('image'): p['image'] = save_image(psg['image'])
                passages[pkey] = p
        tid = q['topicId']
        if tid in DROP_TOPICS:
            stats['dropped: retired or FOT-only topic'] += 1
            continue
        text = q['text'].strip()
        opts = [re.sub(r'\s*•\s*$', '', o).strip() for o in opts]          # stray bullet left by the WhatsApp export
        opts = [re.sub(r'(\.\s*ANSWER KEY|\s*🔥SYNONYMS|\s+Synonyms|\s+iful building)\s*$', '', o).strip() for o in opts]  # export junk glued to the last option
        if tid in SOUND_TOPICS and not SOUND_WORDS.search(text):
            if classwork and tid == 'eng-emphatic-stress':
                text = 'The word in capitals carries the emphatic stress. Choose the question the sentence answers: ' + text
            elif classwork:
                stats['dropped: classwork item with no question text'] += 1
                continue
            else:
                tid = 'eng-mixed'                                                   # old grammar/meaning item filed under a sound topic
                stats['moved to mixed practice'] += 1
        n = len(topics.setdefault(tid, []))
        if not exp: exp = f'The correct answer is “{opts[a]}”.'
        item = {'id': f'{code.lower()}-{tid}-{n + 1:03d}', 'prompt': text, 'options': opts, 'correctIndex': a, 'explanation': exp}
        if q.get('year'): item['year'] = q['year']
        item['source'] = 'FOT classwork' if classwork else (pack.get('source') or 'JAMB past question')
        if pkey: item['passageKey'] = pkey
        if q.get('image'): item['image'] = save_image(q['image'])
        topics[tid].append(item); seen[key] = item
        stats['kept'] += 1

ordered = [t for t in titles if t in topics] + [t for t in topics if t not in titles]
out_topics = [{'id': t, 'title': titles.get(t, t.split('-', 1)[-1].replace('-', ' ').title()), 'questions': topics[t]} for t in ordered if t in topics]
out = {'courseCode': code, 'title': title,
       'note': 'JAMB past questions and class practice questions from Flash Online Tutorials, with duplicates removed. Passages are stored once and shared.',
       'passages': passages, 'topics': out_topics}
path = os.path.join(root, 'src', 'data', f'{code.lower()}_questions.json')
# hand-written explanations replace the bare 'The correct answer is ...' lines (scripts/jeng-explanations.json)
try:
    better = json.load(open(os.path.join(os.path.dirname(__file__), 'jeng-explanations.json'), encoding='utf8'))
except OSError:
    better = {}
applied = 0
for t in out['topics']:
    for q in t['questions']:
        if q['id'] in better:
            q['explanation'] = better[q['id']]; applied += 1
print('hand-written explanations applied:', applied)
json.dump(out, open(path, 'w', encoding='utf8'), ensure_ascii=False, separators=(',', ':'))
print(dict(stats), '| topics', len(out_topics), '| passages', len(passages), '| file KB', os.path.getsize(path) // 1024)
