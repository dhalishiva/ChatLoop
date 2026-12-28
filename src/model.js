export const platforms = {
  teams: 'Teams',
  google_chat: 'Google Chat',
  whatsapp: 'WhatsApp',
  slack: 'Slack',
}
export const colors = ['#beadff', '#83ddca', '#ffba94', '#94c8ff', '#ffabce', '#f3d486']
export const defaults = {
  speed: 1,
  sound: true,
  dark: false,
  intro: false,
  roles: true,
  receipts: true,
  keySpeed: 15,
}
const segmenter = new Intl.Segmenter(undefined, { granularity: 'grapheme' })
export function chars(s) {
  return Array.from(segmenter.segment(s), (x) => x.segment)
}
export function clock(s) {
  if (!s) return '—'
  const [h, m] = s.split(':')
  return (+h % 12 || 12) + ':' + m + (+h >= 12 ? ' PM' : ' AM')
}
export function timer(t) {
  return Math.floor(t / 60) + ':' + String(Math.floor(t % 60)).padStart(2, '0')
}
export function initials(name) {
  return (
    name
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((w) => chars(w)[0])
      .join('')
      .toUpperCase() || '?'
  )
}
export function nextTime(time) {
  if (!time) return '09:00'
  const [h, m] = time.split(':').map(Number),
    n = Math.min(1439, h * 60 + m + 1)
  return [Math.floor(n / 60), n % 60].map((i) => String(i).padStart(2, '0')).join(':')
}
const assert = (ok, msg) => {
  if (!ok) throw new Error(msg)
}
const string = (x, n) => typeof x === 'string' && x.trim().length && x.length <= n
const object = (x) => x && typeof x === 'object' && !Array.isArray(x)
const delay = (x) => Number.isInteger(x) && x >= 0 && x <= 10000
export function validate(s) {
  assert(
    s?.version === 1 && Object.hasOwn(platforms, s.platform) && typeof s.platform === 'string',
    'Use version 1 and a supported platform.',
  )
  assert(
    ['direct', 'group'].includes(s.chat?.type) && string(s.chat.name, 60),
    'Choose group or direct and enter a chat name (up to 60 characters).',
  )
  assert(object(s.people) && Object.hasOwn(s.people, 'me'), 'Include a participant with the key “me”.')
  const ids = Object.keys(s.people)
  assert(ids.length >= 2 && ids.length <= 24, 'Include 2 to 24 people.')
  assert(
    s.chat.type === 'group' || ids.length === 2,
    'A direct chat needs just you and one other person.',
  )
  for (const [id, p] of Object.entries(s.people)) {
    assert(
      /^[a-z][a-z0-9_-]{0,31}$/.test(id) && id !== 'constructor',
      'Use short lowercase participant IDs starting with a letter.',
    )
    assert(
      string(p?.name, 32) &&
        (p.role === undefined || (typeof p.role === 'string' && p.role.length <= 32)),
      'Check names and roles (up to 32 characters).',
    )
    assert(
      p.color === undefined || (/^#[a-f0-9]{6}$/i.test(p.color) && typeof p.color === 'string'),
      'Use hex colours like #c9baff.',
    )
    assert(
      p.photo === undefined ||
        (typeof p.photo === 'string' &&
          /^data:image\/(jpeg|png|webp);base64,[a-zA-Z0-9+/=]{1,150000}$/.test(p.photo)),
      'Use the People tab to add a small avatar.',
    )
  }
  assert(
    Array.isArray(s.messages) && s.messages.length && s.messages.length <= 120,
    'Add 1 to 120 messages.',
  )
  let previous = ''
  s.messages.forEach((m, i) => {
    const tag = 'Message ' + (i + 1) + ' — '
    assert(object(m) && ids.includes(m.from), tag + 'unknown sender.')
    assert(
      typeof m.time === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(m.time) && m.time >= previous,
      tag + 'use chronological times in HH:MM format.',
    )
    previous = m.time
    assert(string(m.text, 400), tag + 'enter a message up to 400 characters.')
    assert(
      m.draft === undefined || (m.from === 'me' && typeof m.draft === 'string' && m.draft.length <= 160),
      tag + 'only “me” can use an unsent draft (up to 160 characters).',
    )
    assert(m.pauseMs === undefined || delay(m.pauseMs), tag + 'pause must be 0–10000 ms.')
    if (m.reactions !== undefined) {
      assert(
        Array.isArray(m.reactions) && m.reactions.length <= 24,
        tag + 'use an array of up to 24 reactions.',
      )
      for (const r of m.reactions)
        assert(
          ids.includes(r?.by) && string(r.emoji, 32) && chars(r.emoji).length === 1 && delay(r.afterMs),
          tag + 'check each reactor, emoji and delay (0–10000 ms).',
        )
    }
  })
  assert(
    s.messages.some((m) => m.from === 'me'),
    'Add at least one message from “me”.',
  )
  return s
}
// Clock labels belong to the story. Playback is measured separately in seconds.
export function timeline(story, settings = defaults) {
  const sounds = [],
    speed = settings.speed,
    tap = (t, kind) => sounds.push({ t: t / speed, kind })
  const intro = settings.intro && story.messages[0]?.from !== 'me' && story.messages.length ? 2.3 : 0
  if (intro) tap(0.05, 'ping')
  let cursor = intro,
    last = 0
  const items = story.messages.map((msg, index) => {
    const self = msg.from === 'me',
      steps = []
    let t = cursor + (msg.pauseMs ?? (index ? 350 : 0)) / 1000
    const start = t
    if (self) {
      t += 0.28
      const enter = (text) => {
        let str = ''
        for (const ch of chars(text)) {
          str += ch
          steps.push({ t: t / speed, value: str, key: ch })
          tap(t, 'click')
          t += (/\s/.test(ch) ? 1.32 : /[.!?,]/.test(ch) ? 1.75 : 1) / settings.keySpeed
        }
      }
      if (msg.draft) {
        enter(msg.draft)
        t += 0.65
        let letters = chars(msg.draft)
        while (letters.length) {
          letters.pop()
          steps.push({ t: t / speed, value: letters.join(''), key: '⌫' })
          tap(t, 'delete')
          t += 0.033
        }
        t += 0.28
      }
      enter(msg.text)
      t += 0.28
      tap(t, 'send')
    } else {
      if (index) t += 0.62
      if (index || !intro) tap(t + 0.035, index ? 'receive' : 'ping')
    }
    const reactions = (msg.reactions || []).map((r) => {
      const at = t + r.afterMs / 1000
      tap(at, 'pop')
      last = Math.max(last, at + 0.95)
      return { ...r, at: at / speed }
    })
    cursor = t + Math.max(self ? 0.94 : 1.14, chars(msg.text).length * (self ? 0.027 : 0.049))
    return { msg, self, index, start: start / speed, at: t / speed, steps, reactions }
  })
  return {
    items,
    intro: intro / speed,
    duration: Math.max(1, (Math.max(last, cursor) + 1.1) / speed),
    sounds: sounds.sort((a, b) => a.t - b.t),
  }
}
export function parseStory(raw) {
  const s = JSON.parse(
    raw
      .trim()
      .replace(/^```(?:json)?\s*/i, '')
      .replace(/\s*```$/, ''),
  )
  return validate(s)
}
