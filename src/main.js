import '@fontsource/roboto/latin-400.css'
import '@fontsource/roboto/latin-700.css'
import {
  createIcons,
  FileText,
  Upload,
  Download,
  MessagesSquare,
  Users,
  SlidersHorizontal,
  Maximize2,
  Minimize2,
  Plus,
  Play,
  Pause,
  Volume2,
  VolumeX,
  CheckCheck,
  Ellipsis,
  Trash2,
  ArrowDown,
  ArrowUp,
  X,
  Copy,
  FileJson,
  RotateCcw,
  Check,
  Clapperboard,
  SmilePlus,
  ChevronDown,
} from 'lucide'
import sample from './sample.json'
import aiSample from './ai-sample.json'
import { isAI, aiStory, formats, videoSize } from './model.js'
import {
  platforms,
  colors,
  defaults,
  validate,
  timeline,
  parseStory,
  initials,
  timer,
  nextTime,
} from './model'
import { logo } from './logos'
import { createRenderer } from './render'
import { soundtrack } from './audio'
const $ = (q) => document.querySelector(q)
const $$ = (q) => [...document.querySelectorAll(q)]
const html = (s) =>
  String(s ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;')
const icon = (n) => `<i data-lucide="${n}"></i>`
const icons = () =>
  createIcons({
    icons: {
      FileText,
      Upload,
      Download,
      MessagesSquare,
      Users,
      SlidersHorizontal,
      Maximize2,
      Minimize2,
      Plus,
      Play,
      Pause,
      Volume2,
      VolumeX,
      CheckCheck,
      Ellipsis,
      Trash2,
      ArrowDown,
      ArrowUp,
      X,
      Copy,
      FileJson,
      RotateCcw,
      Check,
      Clapperboard,
      SmilePlus,
      ChevronDown,
    },
  })
const btn = (name, title, attrs = '') =>
  `<button class="bare" title="${html(title)}" aria-label="${html(title)}" ${attrs}>${icon(name)}</button>`
const key = 'chatloop.studio.1'
let story = structuredClone(sample),
  settings = { ...defaults },
  activeTab = 'story',
  plan,
  render,
  pos = 0,
  playing = false,
  raf,
  audio,
  source,
  audioTrack,
  saveId,
  timeout,
  busy = false,
  downloadUrl,
  lastStory,
  alternate
const photos = new Map()
const editor = $('#editor'),
  dialog = $('#dialog'),
  screen = $('#screen')
function checkDraft(candidate) {
  // Partly edited drafts may contain empty fields. Check their shape before reuse.
  let copy = structuredClone(candidate)
  copy.chat.name ||= 'Chat'
  for (const p of Object.values(copy.people)) p.name ||= 'Person'
  for (const m of copy.messages) {
    m.text ||= '…'
    m.time = '09:00'
  }
  if (!copy.messages.some((m) => m.from === 'me')) copy.messages[0].from = 'me'
  validate(copy)
}
try {
  const saved = JSON.parse(localStorage.getItem(key))
  if (saved?.story) {
    checkDraft(saved.story)
    story = saved.story
    settings = { ...defaults, ...saved.settings }
    if (!Object.hasOwn(formats, settings.format)) settings.format = defaults.format
    if (saved.alternate) {
      checkDraft(saved.alternate)
      if (isAI(saved.alternate.platform) !== isAI(story.platform)) alternate = saved.alternate
    }
  }
} catch {}
function notify(text) {
  clearTimeout(timeout)
  $('#notice').textContent = text
  timeout = setTimeout(() => ($('#notice').textContent = ''), 4500)
}
function save() {
  clearTimeout(saveId)
  try {
    localStorage.setItem(key, JSON.stringify({ story, settings, alternate }))
    $('#save').innerHTML = icon('check-check') + ' Saved on device'
  } catch {
    $('#save').textContent = 'Storage full · download JSON'
  }
  icons()
}
function hydrate() {
  for (const person of Object.values(story.people)) {
    if (!person.photo || photos.has(person.photo)) continue
    const img = new Image()
    img.onload = () => paint()
    img.src = person.photo
    photos.set(person.photo, img)
  }
}
function pixels() {
  const { width, height } = videoSize(settings)
  return width + ' × ' + height
}
function wireSize(select) {
  select.innerHTML = Object.entries(formats)
    .map(([id, f]) => `<option value="${id}">${f.label} · ${f.width} × ${f.height}</option>`)
    .join('')
  select.value = settings.format
  select.onchange = () => {
    const resume = playing
    settings.format = select.value
    refresh()
    if (resume) play()
  }
}
wireSize($('#format'))
function paint() {
  render?.(pos)
  $('#seek').max = plan.duration
  $('#seek').value = pos
  $('#seek').style.setProperty('--pct', (100 * pos) / plan.duration + '%')
  $('#position').textContent = timer(pos)
  $('#duration').textContent = timer(plan.duration)
}
function refresh(index) {
  pause()
  hydrate()
  const { width, height } = videoSize(settings)
  if (screen.width !== width || screen.height !== height) {
    screen.width = width
    screen.height = height
  }
  screen.style.aspectRatio = width + '/' + height
  screen.style.width = 'min(100cqw, ' + (100 * width) / height + 'cqh)'
  $('#format').value = settings.format
  if ($('#videoSize')) $('#videoSize').value = settings.format
  plan = timeline(story, settings)
  audioTrack = null
  render = createRenderer(screen, story, settings, plan, photos)
  if (index !== undefined) {
    untouched = true
    pos = Math.min(plan.duration, (plan.items[index]?.complete ?? 0) + 0.65 / settings.speed)
  } else pos = Math.min(pos, plan.duration)
  $('#speed').value = settings.speed
  const sound = $('#sound')
  sound.innerHTML = icon(settings.sound ? 'volume-2' : 'volume-x')
  sound.title = settings.sound ? 'Mute preview and export' : 'Enable sound'
  sound.setAttribute('aria-label', sound.title)
  paint()
  clearTimeout(saveId)
  saveId = setTimeout(save, 200)
  icons()
}
function poster() {
  refresh()
  if (isAI(story.platform)) {
    const reply = plan.items.find((i) => !i.self)
    if (reply) {
      const shown = screen.height > screen.width ? plan.items.filter((i) => !i.self)[1] || reply : reply
      pos = Math.min(plan.duration, shown.complete + 0.36 / settings.speed)
      paint()
      return
    }
  }
  const first = plan.items.find((i) => i.self)
  pos = first ? Math.max(0, first.at - 0.19 / settings.speed) : Math.min(plan.duration, 4)
  paint()
}
function updatePlay() {
  $('#play').innerHTML = icon(playing ? 'pause' : 'play')
  $('#play').setAttribute('aria-label', playing ? 'Pause' : 'Play')
  icons()
}
function pause() {
  if (!playing) return
  cancelAnimationFrame(raf)
  playing = false
  if (source) {
    source.stop()
    source.disconnect()
    source = null
  }
  updatePlay()
}
let untouched = true
function play() {
  if (playing) {
    pause()
    return
  }
  if (untouched || pos >= plan.duration - 0.015) pos = 0
  untouched = false
  if (settings.sound && plan.duration > 300)
    notify('Previewing silently. Shorten the story to 5 minutes to export with sound.')
  if (settings.sound && plan.duration <= 300) {
    try {
      audio ??= new AudioContext()
      audio.resume().catch(() => {})
      audioTrack ??= soundtrack(plan)
      source = audio.createBufferSource()
      source.buffer = audioTrack
      source.connect(audio.destination)
      source.start(0, pos)
    } catch {
      notify('Audio unavailable in this browser. Playing silently.')
    }
  }
  playing = true
  updatePlay()
  const start = performance.now() - pos * 1000
  function tick() {
    pos = Math.min(plan.duration, (performance.now() - start) / 1000)
    paint()
    if (pos >= plan.duration) pause()
    else raf = requestAnimationFrame(tick)
  }
  tick()
}
$('#play').onclick = screen.onclick = play
$('#seek').oninput = (e) => {
  pause()
  untouched = false
  pos = +e.target.value
  paint()
}
$('#sound').onclick = () => {
  const resume = playing
  settings.sound = !settings.sound
  refresh()
  if (activeTab === 'playback') tabs()
  if (resume) play()
}
$('#speed').onchange = (e) => {
  let fraction = pos / plan.duration,
    resume = playing
  settings.speed = +e.target.value
  refresh()
  pos = fraction * plan.duration
  paint()
  if (resume) play()
}
function expand() {
  const big = $('#preview').classList.toggle('big')
  $('#expand').innerHTML = icon(big ? 'minimize-2' : 'maximize-2')
  $('#expand').setAttribute('aria-label', big ? 'Exit expanded preview' : 'Expand preview')
  $('#expand').title = $('#expand').getAttribute('aria-label')
  document.body.style.overflow = big ? 'hidden' : ''
  icons()
}
$('#expand').onclick = expand
document.addEventListener('keydown', (e) => {
  if (dialog.open) return
  if (e.key === 'Escape' && $('.big')) expand()
  if (e.code === 'Space' && e.target === document.body) {
    e.preventDefault()
    play()
  }
})
function modal(title, content) {
  pause()
  $('#dialogInner').innerHTML =
    `<div class="row"><h2>${html(title)}</h2><div class="spacer"></div>${btn('x', 'Close', 'id="close"')}</div>${content}<div id="problem" role="alert"></div>`
  $('#close').onclick = () => dialog.close()
  icons()
  if (!dialog.open) dialog.showModal()
}
dialog.oncancel = (e) => {
  if (busy) e.preventDefault()
}
dialog.onclose = () => {
  const v = dialog.querySelector('video')
  if (v) {
    v.pause()
    v.removeAttribute('src')
    v.load()
  }
  if (downloadUrl) {
    URL.revokeObjectURL(downloadUrl)
    downloadUrl = null
  }
}
function problem(error) {
  $('#problem').textContent = error.message || error
}
function options(id) {
  return Object.entries(story.people)
    .map(
      ([key, p]) =>
        `<option value="${key}" ${id === key ? 'selected' : ''}>${key === 'me' ? 'Me' : html(p.name || 'Unnamed')}</option>`,
    )
    .join('')
}
function avatar(id) {
  const p = story.people[id],
    color = p.color || colors[Object.keys(story.people).indexOf(id) % colors.length]
  return p.photo
    ? `<img alt="" src="${html(p.photo)}">`
    : `<span class="avatar" style="background:${color};margin:0">${html(initials(p.name))}</span>`
}
function row(m, i) {
  const p = story.people[m.from]
  return `<article class="line ${m.from === 'me' ? 'mine' : ''}" data-index="${i}">
 <button class="avatar" title="Preview message ${i + 1}" aria-label="Preview message ${i + 1}">${avatar(m.from)}</button>
 <div class="msgbody">
 <div class="row"><select aria-label="Sender ${i + 1}">${options(m.from)}</select>${p.role && settings.roles ? `<span class="role">${html(p.role)}</span>` : ''}<div class="spacer"></div>
 <input type="time" aria-label="Time ${i + 1}" value="${html(m.time)}"></div>
 <textarea rows="1" maxlength="400" placeholder="Type a message…" aria-label="Message ${i + 1}">${html(m.text)}</textarea>
 <div class="hints">${m.draft ? `<span>Erased draft · ${html(m.draft)}</span>` : ''}${m.pauseMs != null ? `<span>${m.pauseMs} ms pause</span>` : ''}${(m.reactions || []).map((r) => `<span>${html(r.emoji)} ${html(story.people[r.by].name)}</span>`).join('')}</div></div>
 ${btn('ellipsis', 'Message ' + (i + 1) + ' options')}</article>`
}
function auto(el) {
  el.style.height = 'auto'
  el.style.height = el.scrollHeight + 'px'
}
function rows(focus) {
  const container = $('.messages'),
    scroll = container.scrollTop
  container.innerHTML = story.messages.map(row).join('')
  $('.count').textContent = story.messages.length
  $$('.line').forEach((el, i) => {
    const m = story.messages[i],
      text = el.querySelector('textarea')
    auto(text)
    el.querySelector('.avatar').onclick = () => {
      untouched = false
      refresh(i)
    }
    el.querySelector('select').onchange = (e) => {
      m.from = e.target.value
      if (m.from !== 'me') delete m.draft
      refresh(i)
      rows()
    }
    el.querySelector('input').oninput = (e) => {
      m.time = e.target.value
      refresh(i)
    }
    text.oninput = () => {
      m.text = text.value
      auto(text)
      refresh(i)
    }
    el.querySelector('.bare').onclick = () => edit(i)
  })
  container.scrollTop = scroll
  if (focus !== undefined) {
    const target = $$('.line')[focus]
    target.scrollIntoView({ block: 'nearest' })
    target.querySelector('textarea').focus({ preventScroll: true })
  }
  icons()
}
function conversation() {
  editor.innerHTML = `<div class="setup"><div class="label">Chat style<div class="platforms">${Object.entries(
    platforms,
  )
    .map(
      ([id, label]) =>
        `<button data-platform="${id}" aria-pressed="${id === story.platform}" class="${id === story.platform ? 'on' : ''}">${logo(id)}${label}</button>`,
    )
    .join('')}</div></div>
 ${
   isAI(story.platform)
     ? `<div class="ai-info">${logo(story.platform)}<div><h3>Me &amp; ${platforms[story.platform]}</h3><small>Write both sides. Your prompts type on screen and replies stream in.</small></div></div>`
     : ` <div class="chatmeta"><label>Chat type<select id="type"><option value="group">Group chat</option><option value="direct">Direct chat</option></select></label>
 <label>${story.chat.type === 'group' ? 'Group name' : 'Person name'}<input id="name" maxlength="60" value="${html(story.chat.name)}"></label></div>`
 }</div>
 <div class="row msghead"><h2>Messages</h2><span class="count"></span><div class="spacer"></div><button class="bare" id="tools">Story tools ${icon('chevron-down')}</button></div>
 <div class="messages"></div><div class="footer"><button id="add" class="add">${icon('plus')}Add message</button><button class="mobile" id="watch">${icon('clapperboard')} Preview</button></div>`
  rows()
  $('#watch').onclick = expand
  $$('.platforms button').forEach(
    (b) =>
      (b.onclick = () => {
        const platform = b.dataset.platform
        if (story.platform === platform) return
        const ai = isAI(platform)
        if (ai !== isAI(story.platform)) {
          const current = story
          story = alternate || structuredClone(ai ? aiSample : sample)
          alternate = current
          lastStory = undefined
        }
        if (ai) story = aiStory(platform, story)
        else story.platform = platform
        tabs()
        untouched = true
        poster()
        save()
      }),
  )
  if (!isAI(story.platform)) {
    $('#name').oninput = (e) => {
      story.chat.name = e.target.value
      if (story.chat.type === 'direct') {
        const id = other()
        story.people[id].name = e.target.value.slice(0, 32)
        rows()
      }
      refresh()
    }
    if (story.chat.type === 'direct') $('#name').maxLength = 32
    $('#type').value = story.chat.type
    $('#type').onchange = (e) => {
      if (e.target.value === 'group') {
        story.chat = { type: 'group', name: 'Team chat' }
        tabs()
        refresh()
      } else {
        e.target.value = 'group'
        const people = Object.keys(story.people).filter((id) => id !== 'me')
        if (people.length === 1) return direct(people[0])
        modal(
          'Switch to a direct chat',
          `<p>Keep your messages and one other person’s messages. You can restore the current group from Story tools.</p><label>Chat with<select id="partner">${people.map((id) => `<option value="${id}">${html(story.people[id].name)}</option>`).join('')}</select></label><button class="primary" id="convert">Create direct chat</button>`,
        )
        $('#convert').onclick = () => {
          direct($('#partner').value)
          dialog.close()
        }
      }
    }
  }
  $('#add').onclick = () => {
    if (story.messages.length >= 120) return notify('Each story can have up to 120 messages.')
    const prev = story.messages.at(-1)
    story.messages.push({
      from: prev?.from === 'me' ? other() : 'me',
      time: nextTime(prev?.time),
      text: '',
    })
    rows(story.messages.length - 1)
    refresh(story.messages.length - 1)
  }
  $('#tools').onclick = tools
}
function other() {
  return Object.keys(story.people).find((id) => id !== 'me')
}
function direct(id) {
  lastStory = structuredClone(story)
  story.chat = { type: 'direct', name: story.people[id].name }
  story.people = { [id]: story.people[id], me: story.people.me }
  story.messages = story.messages.filter((m) => story.people[m.from])
  for (const m of story.messages)
    if (m.reactions) m.reactions = m.reactions.filter((r) => story.people[r.by])
  if (!story.messages.length) story.messages.push({ from: id, text: '', time: '09:00' })
  tabs()
  poster()
  untouched = true
}
function edit(i) {
  const m = story.messages[i]
  const rx = structuredClone(m.reactions || [])
  modal(
    'Message ' + (i + 1),
    `<p>${html(story.people[m.from].name)} · ${html(m.text.slice(0, 90))}</p>
 ${m.from === 'me' ? `<label>Type and erase before sending<input maxlength="160" id="draft" value="${html(m.draft)}" placeholder="Optional unsent draft"></label>` : ''}
 <label>Pause before message (ms)<input id="gap" type="number" min="0" max="10000" placeholder="Automatic" value="${m.pauseMs ?? ''}"></label>
 <div class="row"><h3>Reactions</h3><div class="spacer"></div><button id="addReaction">${icon('smile-plus')}Add reaction</button></div>
 <div id="reactions"></div>
 <div class="row">${btn('arrow-up', 'Move up', 'id="up"') + btn('arrow-down', 'Move down', 'id="down"') + btn('copy', 'Duplicate', 'id="copy"') + btn('trash-2', 'Delete message', 'id="remove"')}<div class="spacer"></div><button class="primary" id="apply">Done</button></div>`,
  )
  function rebuild() {
    $('#reactions').innerHTML =
      (rx.length ? '<small>React as · Emoji · Delay in ms</small>' : '') +
      rx
        .map(
          (r) =>
            `<div class="row rx"><select aria-label="React as">${options(r.by)}</select><input aria-label="Emoji" maxlength="32" value="${html(r.emoji)}"><input aria-label="Reaction delay" type="number" value="${r.afterMs}" min="0" max="10000">${btn('x', 'Remove reaction')}</div>`,
        )
        .join('')
    $$('.rx').forEach((el, j) => {
      el.querySelector('select').onchange = (e) => (rx[j].by = e.target.value)
      el.querySelector('input').oninput = (e) => (rx[j].emoji = e.target.value)
      el.querySelector('[type=number]').oninput = (e) => (rx[j].afterMs = +e.target.value)
      el.querySelector('button').onclick = () => {
        rx.splice(j, 1)
        rebuild()
      }
    })
    icons()
  }
  rebuild()
  $('#addReaction').onclick = () => {
    if (rx.length < 24) {
      rx.push({ by: m.from === 'me' ? other() : 'me', emoji: '😂', afterMs: 600 })
      rebuild()
    }
  }
  $('#up').disabled = i === 0
  $('#down').disabled = i === story.messages.length - 1
  $('#copy').disabled = story.messages.length >= 120
  $('#remove').disabled = story.messages.length === 1
  function commit(mode) {
    const change = { ...m, reactions: rx }
    if (!rx.length) delete change.reactions
    if ($('#draft')?.value) change.draft = $('#draft').value
    else delete change.draft
    if ($('#gap').value !== '') change.pauseMs = +$('#gap').value
    else delete change.pauseMs
    const list = story.messages
    if (mode !== 'remove') {
      if (!$('#gap').checkValidity()) return problem('Use a pause from 0 to 10000 ms.')
      try {
        validate({
          ...story,
          messages: [
            { ...change, time: '09:00', text: 'ok' },
            { time: '09:01', text: 'ok', from: 'me' },
          ],
        })
      } catch (err) {
        return problem(err)
      }
    }
    lastStory = structuredClone(story)
    list[i] = change
    if (mode === 'remove') list.splice(i, 1)
    if (mode === 'copy') list.splice(++i, 0, structuredClone(change))
    if (mode === 'up' || mode === 'down') {
      const j = i + (mode === 'up' ? -1 : 1)
      ;[list[i].time, list[j].time] = [list[j].time, list[i].time]
      ;[list[i], list[j]] = [list[j], list[i]]
      i = j
    }
    i = Math.min(i, list.length - 1)
    dialog.close()
    rows(i)
    refresh(i)
    pos = Math.min(
      plan.duration,
      plan.items[i].complete +
        Math.max(0.65, ...plan.items[i].reactions.map((r) => r.afterMs / 1000 + 0.35)) / settings.speed,
    )
    paint()
  }
  for (const mode of ['apply', 'up', 'down', 'copy', 'remove'])
    $('#' + mode).onclick = () => commit(mode)
}
function people() {
  if (isAI(story.platform)) {
    editor.innerHTML = `<div class="subpage"><h2>People</h2><p>One-on-one chat with ${platforms[story.platform]}. You write the prompts and replies in Conversation.</p>
   <div class="person"><label>Your name · Me<input id="yourName" maxlength="32" value="${html(story.people.me.name)}"></label></div>
   <div class="person">${logo(story.platform)}<h3>${platforms[story.platform]}</h3></div></div>`
    $('#yourName').oninput = (e) => {
      story.people.me.name = e.target.value
      refresh()
    }
    return
  }
  const group = story.chat.type === 'group'
  editor.innerHTML = `<div class="subpage"><h2>People</h2><p>Only Me types on screen. Tap an avatar to add a photo.</p>
 ${Object.entries(story.people)
   .map(
     ([id, p], i) => `<div class="person" data-id="${id}">
 <button class="avatar" aria-label="Change avatar for ${html(p.name)}">${avatar(id)}</button>
 <input aria-label="Avatar colour for ${html(p.name)}" type="color" value="${p.color || colors[i % colors.length]}">
 <label>${id === 'me' ? 'Your name · Me' : 'Name'}<input type="text" maxlength="32" value="${html(p.name)}"></label>
 <label>Role<input type="text" maxlength="32" value="${html(p.role)}" placeholder="Optional"></label>
 ${id !== 'me' && group ? btn('trash-2', 'Remove ' + p.name) : ''}</div>`,
   )
   .join('')}
 ${group ? `<button class="add" id="addPerson">${icon('plus')}Add person</button>` : '<p>Switch to a group chat to add more people.</p>'}</div>`
  $$('.person').forEach((el) => {
    const id = el.dataset.id,
      p = story.people[id]
    const update = () => {
      el.querySelector('button').innerHTML = avatar(id)
      refresh()
    }
    el.querySelector('input[type=color]').oninput = (e) => {
      p.color = e.target.value
      update()
    }
    const [name, role] = el.querySelectorAll('[type=text]')
    name.oninput = (e) => {
      p.name = e.target.value
      if (!group && id !== 'me') story.chat.name = p.name
      update()
    }
    role.oninput = (e) => {
      p.role = e.target.value
      refresh()
    }
    el.querySelector('button').onclick = () => {
      modal(
        'Avatar',
        `<p>Select a photo to crop it to a square on this device.</p><input type="file" id="photo" accept="image/png,image/jpeg,image/webp">${p.photo ? '<button id="resetPhoto">Use initials</button>' : ''}`,
      )
      if (p.photo)
        $('#resetPhoto').onclick = () => {
          delete p.photo
          dialog.close()
          update()
        }
      $('#photo').onchange = async (e) => {
        try {
          const file = e.target.files[0]
          if (!file) return
          if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type) || file.size > 10e6)
            throw Error('Choose a JPG, PNG or WebP below 10 MB.')
          const img = await createImageBitmap(file),
            size = Math.min(img.width, img.height)
          const c = document.createElement('canvas')
          c.width = c.height = 160
          c.getContext('2d').drawImage(
            img,
            (img.width - size) / 2,
            (img.height - size) / 2,
            size,
            size,
            0,
            0,
            160,
            160,
          )
          img.close()
          p.photo = c.toDataURL('image/jpeg', 0.88)
          dialog.close()
          update()
        } catch (error) {
          problem(error)
        }
      }
    }
    const remove = el.querySelector('.bare')
    if (remove)
      remove.onclick = () => {
        if (Object.keys(story.people).length === 2) return notify('Keep at least two people.')
        if (story.messages.some((m) => m.from === id || m.reactions?.some((r) => r.by === id)))
          return notify('Reassign this person’s messages and reactions first.')
        delete story.people[id]
        tabs()
        refresh()
      }
  })
  if (group)
    $('#addPerson').onclick = () => {
      if (Object.keys(story.people).length >= 24) return notify('You can add up to 24 people.')
      let n = 1
      while (story.people['person' + n]) n++
      story.people['person' + n] = { name: 'Person ' + n, role: '' }
      tabs()
      refresh()
      const field = $('.person:last-of-type input[type=text]')
      field.focus()
      field.select()
    }
}
function playback() {
  const toggles = [
    ['dark', 'Dark chat', 'Use the dark theme in the video.'],
    ['sound', 'Sound effects', 'Notification pings, key taps and reactions.'],
    ['intro', 'Lock screen opening', 'Show the first incoming message as a notification.'],
    ['receipts', 'Read receipts', 'Show delivery and read indicators in supported styles.'],
    ['roles', 'Show job titles', 'Include roles beside names in group chats.'],
  ]
  if (isAI(story.platform)) toggles.splice(2)
  editor.innerHTML = `<div class="subpage"><h2>Playback</h2><p>Adjust the video speed below the preview. Clock times are only labels.</p>
 <label class="size-setting">Video size<select id="videoSize"></select></label>\n <label class="setting"><span>Typing speed<small id="rate">${settings.keySpeed} characters per second</small></span><input id="rateInput" type="range" min="6" max="26" value="${settings.keySpeed}"></label>
 ${toggles.map(([id, name, desc]) => `<label class="setting"><span>${name}<small>${desc}</small></span><input type="checkbox" data-setting="${id}" ${settings[id] ? 'checked' : ''}></label>`).join('')}</div>`
  wireSize($('#videoSize'))
  $('#rateInput').oninput = (e) => {
    settings.keySpeed = +e.target.value
    $('#rate').textContent = settings.keySpeed + ' characters per second'
    poster()
  }
  $$('[data-setting]').forEach(
    (el) =>
      (el.onchange = () => {
        settings[el.dataset.setting] = el.checked
        refresh()
        if (el.dataset.setting === 'intro') {
          pos = plan.intro ? Math.min(1, plan.intro / 2) : 0
          paint()
          if (el.checked && !plan.intro) notify('Start with an incoming message to see the lock screen.')
        }
      }),
  )
}
function tabs() {
  $$('[data-tab]').forEach((el) => {
    el.classList.toggle('selected', el.dataset.tab === activeTab)
    el.setAttribute('aria-pressed', el.dataset.tab === activeTab)
  })
  ;({ story: conversation, people, playback })[activeTab]()
  icons()
}
$$('[data-tab]').forEach(
  (el) =>
    (el.onclick = () => {
      activeTab = el.dataset.tab
      tabs()
    }),
)
function example() {
  return isAI(story.platform)
    ? aiStory(story.platform, aiSample)
    : { ...sample, platform: story.platform }
}
function load(s) {
  if (isAI(s.platform) !== isAI(story.platform)) alternate = story
  lastStory = structuredClone(story)
  story = structuredClone(s)
  activeTab = 'story'
  dialog.close()
  tabs()
  untouched = true
  poster()
  save()
}
function tools() {
  modal(
    'Story tools',
    `<button id="jsonOut">${icon('file-json')}Download story JSON</button><button id="try">${icon('rotate-ccw')}Load example</button><button id="clear">Start a blank conversation</button>${lastStory ? '<button id="undo">Restore previous story</button>' : ''}`,
  )
  $('#jsonOut').onclick = () => {
    try {
      validate(story)
    } catch (err) {
      return problem(err)
    }
    const a = document.createElement('a')
    a.href = URL.createObjectURL(
      new Blob([JSON.stringify(story, null, 2)], { type: 'application/json' }),
    )
    a.download = 'ChatLoop-Story.json'
    a.click()
    setTimeout(() => URL.revokeObjectURL(a.href), 30000)
  }
  $('#try').onclick = () => load(example())
  $('#clear').onclick = () =>
    load({
      ...story,
      messages: [{ time: '09:15', from: isAI(story.platform) ? 'me' : other(), text: '' }],
    })
  if (lastStory) $('#undo').onclick = () => load(lastStory)
}
$('#templates').onclick = () =>
  modal(
    'Write a story with AI',
    `<p>Give the prompt file to any AI along with your topic. Ask for a single JSON story. Paste the result into Import JSON.</p>
 <a class="button primary" href="/ChatLoop-AI-Template.md" download>${icon('download')}Download AI template</a>
 <a class="button" href="/ChatLoop-Sample.json" download>${icon('file-json')}Download group chat JSON</a>
 <a class="button" href="/ChatLoop-AI-Sample.json" download>${icon('file-json')}Download AI chat JSON</a>
 <p>Only messages from <strong>me</strong> are typed. Open a message’s ••• menu to set a draft, pause or emoji reaction.</p>`,
  )
$('#import').onclick = () => {
  modal(
    'Import JSON',
    `<p>Choose a ChatLoop JSON file or paste a story below. This will replace the current conversation.</p>
 <input id="file" type="file" accept=".json,application/json"><textarea id="json" aria-label="Story JSON" placeholder="Paste your story JSON here…" spellcheck="false"></textarea><div class="actions"><button id="demo">Use example</button><button id="load" class="primary">Import story</button></div>`,
  )
  $('#file').onchange = async (e) => {
    const file = e.target.files[0]
    if (!file) return
    if (file.size > 5000000) return problem('Choose a JSON file smaller than 5 MB.')
    $('#json').value = await file.text()
  }
  $('#demo').onclick = () => ($('#json').value = JSON.stringify(example(), null, 2))
  $('#load').onclick = () => {
    try {
      const s = parseStory($('#json').value)
      load(s)
      notify('Imported ' + s.messages.length + ' messages')
    } catch (err) {
      problem(err)
    }
  }
}
$('#export').onclick = async () => {
  pause()
  try {
    validate(story)
    if (plan.duration > 300)
      throw Error('Keep exports under 5 minutes. Shorten the story or increase playback speed.')
  } catch (err) {
    notify(err.message)
    return
  }
  const abort = new AbortController()
  busy = true
  modal(
    'Exporting video',
    `<p>${pixels()} · 30 fps · MP4</p><progress max="1" value="0"></progress><p id="progress">Preparing the encoder… Keep this tab open.</p><button id="cancel">Cancel export</button>`,
  )
  $('#cancel').onclick = $('#close').onclick = () => {
    abort.abort()
    $('#progress').textContent = 'Cancelling…'
  }
  try {
    const { encode } = await import('./export')
    await Promise.all(
      Object.values(story.people)
        .filter((p) => p.photo)
        .map((p) => photos.get(p.photo).decode()),
    )
    const blob = await encode(
      { story, settings, plan, photos },
      (v) => {
        $('progress').value = v
        $('#progress').textContent = Math.floor(100 * v) + '% · Rendering on this device'
      },
      abort.signal,
    )
    abort.signal.throwIfAborted()
    downloadUrl = URL.createObjectURL(blob)
    modal(
      'Your video is ready',
      `<p>${pixels()} · MP4 · ${(blob.size / 1e6).toFixed(1)} MB</p><video controls playsinline style="max-height:48dvh;width:100%" src="${downloadUrl}"></video><a class="button primary" download="ChatLoop.mp4" href="${downloadUrl}">${icon('download')}Download MP4</a>`,
    )
  } catch (err) {
    if (abort.signal.aborted) dialog.close()
    else {
      console.error(err)
      modal(
        'Export could not finish',
        '<p>Try the latest Chrome on a desktop or turn off sound in Playback and try again. Your story is still saved on this device.</p>',
      )
      problem(err)
    }
  } finally {
    busy = false
  }
}
window.addEventListener('pagehide', save)
window.addEventListener('resize', () => $$('.line textarea').forEach(auto))
tabs()
updatePlay()
poster()
save()
Promise.all([
  document.fonts.load('400 19px Roboto'),
  document.fonts.load('700 14px Roboto'),
  document.fonts.ready,
]).then(() => {
  refresh()
  $$('.line textarea').forEach(auto)
})
