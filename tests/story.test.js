import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import {
  timeline,
  defaults,
  validate,
  parseStory,
  clock,
  chars,
  nextTime,
  platforms,
  isAI,
  aiStory,
  formats,
  videoSize,
} from '../src/model.js'
const assistantSample = () => JSON.parse(readFileSync('src/ai-sample.json'))
const sample = () => JSON.parse(readFileSync('src/sample.json'))
test('bundled story, AI prompt and download agree', () => {
  const s = validate(sample())
  assert.deepEqual(parseStory(readFileSync('public/ChatLoop-Sample.json', 'utf8')), s)
  assert.deepEqual(
    parseStory(
      readFileSync('public/ChatLoop-AI-Template.md', 'utf8').split('```json')[1].split('```')[0],
    ),
    s,
  )
})
test('only the viewer types, erasing the draft before sending', () => {
  for (const platform of Object.keys(platforms)) {
    const story = validate(
      isAI(platform) ? aiStory(platform, assistantSample()) : { ...sample(), platform },
    )
    const plan = timeline(story)
    assert.ok(plan.duration > 15 && plan.duration < 35)
    for (const item of plan.items) {
      if (item.msg.from !== 'me') assert.deepEqual(item.steps, [])
      else {
        assert.equal(item.steps.at(-1).value, item.msg.text)
        assert.ok(item.steps.at(-1).t < item.at)
        if (item.msg.draft) {
          const j = item.steps.findIndex((s) => s.value === item.msg.draft)
          assert.ok(j >= 0)
          assert.ok(item.steps.slice(j + 1).some((step) => step.value === ''))
        }
      }
    }
  }
})
test('reaction offsets and clock labels are independent of playback speed', () => {
  const s = sample(),
    normal = timeline(s),
    double = timeline(s, { ...defaults, speed: 2 })
  const final = double.items.at(-1)
  assert.equal(normal.duration, 2 * double.duration)
  assert.ok(Math.abs(final.reactions[0].at - final.at - 0.35) < 0.001)
  assert.equal(final.msg.time, '09:21')
  assert.equal(nextTime('09:59'), '10:00')
  assert.equal(clock('00:05'), '12:05 AM')
  assert.equal(clock('12:05'), '12:05 PM')
  assert.equal(chars('👩🏽‍💻').length, 1)
})
test('direct chat with optional lock screen', () => {
  const s = sample()
  delete s.people.naman
  s.chat = { type: 'direct', name: 'Sara' }
  s.messages = [s.messages[0], s.messages[3]]
  assert.ok(timeline(validate(s), { ...defaults, intro: true }).intro > 0)
  s.messages.shift()
  assert.equal(timeline(validate(s), { ...defaults, intro: true }).intro, 0)
})
test('invalid JSON structure, times, people, drafts and reactions are rejected', () => {
  for (const corrupt of [
    (s) => (s.platform = 'email'),
    (s) => (s.chat.type = 'direct'),
    (s) => (s.messages[0].draft = 'No'),
    (s) => (s.messages[1].from = 'unknown'),
    (s) => (s.messages[2].time = '09:00'),
    (s) => (s.messages[0].pauseMs = -1),
    (s) => (s.messages.at(-1).reactions[0].by = 'unknown'),
    (s) => (s.people.me.photo = 'https://example.org/image.jpg'),
  ]) {
    const s = sample()
    corrupt(s)
    assert.throws(() => validate(s))
  }
})

test('AI styles are always direct, even on JSON import', () => {
  const s = assistantSample()
  assert.deepEqual(parseStory(readFileSync('public/ChatLoop-AI-Sample.json', 'utf8')), s)
  for (const platform of ['chatgpt', 'claude']) {
    const story = aiStory(platform, s)
    assert.equal(validate(story).chat.type, 'direct')
    assert.deepEqual(story.messages, s.messages)
    assert.throws(() => validate({ ...story, chat: { ...story.chat, type: 'group' } }), /direct chat/)
    assert.throws(() => validate({ ...story, people: { ...story.people, guest: { name: 'Guest' } } }))
    assert.throws(() =>
      validate({ ...story, people: { me: { name: 'You' }, guest: { name: 'Guest' } } }),
    )
    assert.throws(() =>
      validate({ ...story, messages: [story.messages[0], { ...story.messages[1], draft: 'oops' }] }),
    )
  }
})
test('assistant text streams without keyboard events, then reactions appear', () => {
  const s = assistantSample()
  s.messages[1].reactions = [{ by: 'me', emoji: '👏', afterMs: 500 }]
  const plan = timeline(s, { ...defaults, speed: 2, intro: true })
  const reply = plan.items[1]
  assert.equal(plan.intro, 0)
  assert.equal(reply.steps.length, 0)
  assert(reply.complete > reply.at)
  assert(reply.complete < plan.items[2].start)
  assert.equal(reply.reactions[0].at, reply.complete + 0.25)
  assert(!plan.sounds.some((e) => e.t >= reply.start && e.t < reply.complete))
})
test('all output dimensions are even, with portrait as the existing draft default', () => {
  assert.deepEqual(videoSize({}), formats.portrait)
  assert.deepEqual(videoSize({ format: 'missing' }), formats.portrait)
  assert.deepEqual(
    Object.values(formats).map((f) => f.width + 'x' + f.height),
    ['1080x1920', '1080x1350', '1080x1080', '1920x1080', '720x1280', '1280x720'],
  )
  for (const format of Object.keys(formats)) {
    const f = videoSize({ format })
    assert.equal((f.width % 2) + (f.height % 2), 0)
    assert.equal(timeline(sample(), { ...defaults, format }).duration, timeline(sample()).duration)
  }
})
