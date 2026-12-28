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
} from '../src/model.js'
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
    const story = validate({ ...sample(), platform })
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
