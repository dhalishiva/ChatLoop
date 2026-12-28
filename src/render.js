import { chars, clock, initials, colors, platforms } from './model.js'
const icons = {
  back: 'M20 12H4M11 5l-7 7 7 7',
  video: 'M4 5h10q2 0 2 2v10q0 2-2 2H4q-2 0-2-2V7q0-2 2-2ZM16 10l5-3q1-.5 1 .5v9q0 1-1 .5l-5-3',
  phone:
    'M4 3Q6 1 8 4l1.5 3q.5 1.5-1 3L8 11q1.9 3.6 5.3 5l1-1q1-1 2.6-.3l3 1.6Q23 18 20 21C14 25-2 9 4 3Z',
  more: 'M12 4v.1M12 12v.1M12 20v.1',
  people:
    'M8.8 4a3.6 3.6 0 1 0 .01 0M15 5a3.2 3.2 0 1 1 0 5.7M4 14h9.6q2 0 2 2c0 7-13.6 7-13.6 0q0-2 2-2ZM18.3 14H20q2 0 2 2 0 3.6-5 4',
  seen: 'M1 12Q12-3 23 12Q12 27 1 12ZM12 9a3 3 0 1 1-.01 0',
  check: 'M4 12l5 5L20 6',
  plus: 'M12 4v16M4 12h16',
  face: 'M12 2a10 10 0 1 0 .01 0M8 14q4 5 8 0M9 9v.6M15 9v.6',
  mic: 'M9 5a3 3 0 0 1 6 0v6a3 3 0 0 1-6 0ZM5 10a7 7 0 0 0 14 0M12 17v5',
  camera: 'M3 6h4l1.5-2.5h7L17 6h4q1 0 1 2v10q0 2-2 2H4q-2 0-2-2V8q0-2 1-2ZM12 9a4 4 0 1 0 .01 0',
  send: 'M2 2.5l20 9.5-20 9.5 3-9.5ZM5 12h16',
  up: 'M6 15l6-6 6 6',
  lock: 'M6 10h12v10H6ZM8 10V7a4 4 0 1 1 8 0v3',
  finger:
    'M4 8c3-7 13-7 16 0M2 14c.6-3 1-4 1-4M21 11l1 4M4 18c1-4 0-12 8-12s6 9 9 12M6 21c3-5 0-12 6-12s3 9 7 12M9 22c2-3 1-10 3-10s0 7 4 10M12 19l1 3',
  reply: 'M10 4L2 12l8 8v-5c5 0 9 1 12 5q0-11-12-11Z',
  edit: 'M4 16L17 3q1-1 2 0l2 2q1 1 0 2L8 20l-5 1ZM15 5l4 4',
  copy: 'M8 8h13v13H8ZM4 16H3V3h13v1',
  trash: 'M3 6h18M5 6l1 15h12l1-15M9 6V3h6v3M10 10v7M14 10v7',
  shift: 'M2 13l10-10 10 10h-6v8H8v-8Z',
  del: 'M8 5h14v14H8l-7-7ZM12 9l6 6M12 15l6-6',
  enter: 'M21 5v10H4m5-5-5 5 5 5',
  cross: 'M5 5l14 14M5 19 19 5',
  grid: 'M3 3h7v7H3ZM14 3h7v7h-7ZM3 14h7v7H3ZM14 14h7v7h-7Z',
  clip: 'M9 5H5v16h14V5h-4M9 3h6v4H9ZM9 11h6M9 15h4',
}

const clip = (x) => Math.max(0, Math.min(1, x))
export function createRenderer(canvas, story, settings, plan, photos) {
  const g = canvas.getContext('2d', { alpha: false, willReadFrequently: true })
  const dark = settings.dark,
    white = '#fff',
    ink = dark ? '#f4f4f8' : '#202124',
    muted = dark ? '#bcbec9' : '#646774'
  const team = story.platform === 'teams',
    slack = story.platform === 'slack',
    wa = story.platform === 'whatsapp',
    google = story.platform === 'google_chat'
  const purple = wa
    ? dark
      ? '#2bd197'
      : '#04795f'
    : slack
      ? dark
        ? '#e6bceb'
        : '#611f69'
      : google
        ? dark
          ? '#9dc5ff'
          : '#155bc4'
        : dark
          ? '#b4b6ff'
          : '#5759bf'
  const base = dark ? (wa ? '#101b20' : slack ? '#19171d' : '#17181c') : wa ? '#efe9e1' : white
  const card = dark ? '#22252c' : white,
    field = dark ? '#33363f' : '#f0f2f6',
    divider = dark ? '#373942' : '#e7e8ee'
  const ally = dark ? (wa ? '#25363d' : '#2e3037') : wa ? white : google ? '#edf2fa' : '#f0f0f3'
  const own = dark
    ? wa
      ? '#075448'
      : google
        ? '#184481'
        : '#42416a'
    : wa
      ? '#d8fdd2'
      : google
        ? '#cee5ff'
        : '#e6e7ff'
  const groupChat = story.chat.type === 'group',
    ids = Object.keys(story.people)
  function box(x, y, w, h, r, c, stroke) {
    g.beginPath()
    g.roundRect(x, y, w, h, r)
    g.fillStyle = c
    g.fill()
    if (stroke) {
      g.strokeStyle = stroke
      g.lineWidth = 1
      g.stroke()
    }
  }
  function circle(x, y, r, c) {
    g.beginPath()
    g.arc(x, y, r, 0, Math.PI * 2)
    g.fillStyle = c
    g.fill()
  }
  function font(s, b) {
    g.font =
      (b === 1 ? '700 ' : '400 ') +
      s +
      'px Roboto, sans-serif, "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji"'
  }
  function tx(msg, x, y, s = 18, b = 0, c = ink, align = 'left') {
    font(s, b)
    g.fillStyle = c
    g.textAlign = align
    g.textBaseline = 'middle'
    g.fillText(msg, x, y + 0.5)
  }
  function width(m, s = 18, b = 0) {
    font(s, b)
    return g.measureText(m).width
  }
  function group(x, y, f, scale = 1, op = 1) {
    g.save()
    g.translate(x, y)
    g.scale(scale, scale)
    g.globalAlpha *= Math.max(0, Math.min(1, op))
    f()
    g.restore()
  }
  function ic(id, x, y, s = 24, c = ink, w = 1.7) {
    group(
      x - s / 2,
      y - s / 2,
      () => {
        g.lineCap = 'round'
        g.lineJoin = 'round'
        g.lineWidth = id == 'more' ? 3 : id == 'check' ? 2.6 : w
        g.strokeStyle = c
        g.stroke(new Path2D(icons[id]))
      },
      s / 24,
    )
  }
  function path(d, c) {
    g.fillStyle = c
    g.fill(new Path2D(d))
  }
  function shadow(f) {
    g.save()
    g.shadowColor = '#14142c26'
    g.shadowOffsetY = 4
    g.shadowBlur = 18
    f()
    g.restore()
  }
  function bar(lock, time) {
    let c = lock ? white : ink
    tx(lock ? '5G' : time, 21, 17, 15, 1, c)
    path('M342 12Q351.5 5 361 12L351.5 24Z M365 24L380 10V24Z', c)
    box(386, 10, 25, 14, 4, c)
    box(412, 14, 1.5, 6, 1, c)
    tx('87', 398.5, 17, 11, 1, lock ? '#27224a' : card, 'center')
  }
  function nav(c) {
    box(149.5, 753, 133, 5, 2.5, c)
  }
  function keyboard(s, hot, y) {
    group(0, y, () => {
      box(0, 0, 432, 278, 0, dark ? '#24252b' : '#ebedf5')
      box(0, 0, 432, 1, 0, '#d8dae4')
      for (let [i, id] of ['grid', 'face', '', 'clip', 'edit', 'mic'].entries())
        if (id) ic(id, 26 + 76 * i, 22, 21, muted)
        else tx('GIF', 178, 22, 15, 1, muted, 'center')
      let caps = !s || (hot && hot.toUpperCase() === hot && hot.toLowerCase() !== hot)
      let pop
      ;['qwertyuiop', 'asdfghjkl', '^zxcvbnm<', '#,@_.!'].forEach((row, j) => {
        let ws = [...row].map((h) => ({ '^': 54, '<': 54, '#': 62, _: 157, '!': 63 })[h] || 37.6),
          left = (432 - ws.reduce((a, b) => a + b, 0) - (row.length - 1) * 5) / 2
        ;[...row].forEach((h, i) => {
          let w = ws[i],
            x = left + w / 2,
            top = 46 + j * 51,
            k = top + 22,
            sp = '^<#!'.includes(h),
            on = hot.toLowerCase() == h || (h == '<' && hot == 'del') || (h == '_' && hot == ' ')
          box(left, top + 1, w, 45, 7, divider)
          box(
            left,
            top,
            w,
            45,
            7,
            dark
              ? on
                ? '#776bb7'
                : sp
                  ? '#363741'
                  : '#494a52'
              : on
                ? '#b8c6ee'
                : h == '!'
                  ? '#bccdf7'
                  : sp
                    ? '#d5d9e7'
                    : white,
          )
          let id = { '^': 'shift', '<': 'del', '@': 'face', '!': 'enter' }[h],
            lab = h == '#' ? '?123' : h == '_' ? 'English' : caps ? h.toUpperCase() : h
          if (id) ic(id, x, k, 22, ink)
          else tx(lab, x, k, h == '_' ? 14 : h == '#' ? 17 : 23, 0, h == '_' ? muted : ink, 'center')
          if (on && !sp && h != '_')
            pop = () => {
              box(x - 23, top - 42, 46, 83, 9, dark ? '#656984' : '#ccd5f6')
              tx(lab, x, top - 21, 28, 0, ink, 'center')
            }
          left += w + 5
        })
      })
      if (pop) pop()
    })
  }
  function fit(str, max, s = 18, b = 0) {
    if (width(str, s, b) <= max) return str
    const a = chars(str)
    while (a.length && width(a.join('') + '…', s, b) > max) a.pop()
    return a.join('') + '…'
  }
  function wrap(text, max, size) {
    let result = []
    for (const line of text.split('\n')) {
      let current = ''
      for (const token of line.split(/(\s+)/)) {
        if (current && width(current + token, size) > max) {
          result.push(current.trimEnd())
          current = ''
        }
        if (width(token, size) > max) {
          for (const ch of chars(token)) {
            if (width(current + ch, size) > max) {
              result.push(current)
              current = ''
            }
            current += ch
          }
        } else if (current || token.trim()) current += token
      }
      result.push(current.trimEnd())
    }
    return result
  }
  function avatar(id, x, y, r = 19) {
    const p = story.people[id],
      image = photos?.get(p.photo)
    g.save()
    box(x - r, y - r, r * 2, r * 2, slack ? 8 : r, p.color || colors[ids.indexOf(id) % colors.length])
    g.clip()
    if (image?.naturalWidth) g.drawImage(image, x - r, y - r, 2 * r, 2 * r)
    else tx(initials(p.name), x, y, r * 0.85, 1, '#302649', 'center')
    g.restore()
    if (team && id !== 'me') {
      circle(x + 13, y + 13, 8, base)
      circle(x + 13, y + 13, 6, '#159c5a')
      ic('check', x + 13, y + 13, 9, white)
    }
  }
  function displayName(id) {
    const p = story.people[id]
    return (p.name || 'Unnamed') + (p.role && settings.roles ? ' (' + p.role + ')' : '')
  }
  const rows = plan.items.map((item) => {
    const { msg, self } = item,
      name = displayName(msg.from)
    const max = slack ? 344 : wa ? 307 : 286
    let size = 19,
      lines = wrap(msg.text || '…', max, size)
    while (lines.length * (size + 5) > 428 && size > 13) {
      size--
      lines = wrap(msg.text, max, size)
    }
    const lineH = size + 5
    const label = fit(name, 219, 14, 1)
    const w =
      Math.max(
        wa ? 108 : 50,
        wa && !self && groupChat ? width(label, 14, 1) : 0,
        ...lines.map((l) => width(l, size)),
      ) + 28
    const h = lines.length * lineH + (slack ? 0 : wa ? 30 : 21) + (wa && !self && groupChat ? 20 : 0)
    const meta = wa ? 0 : 22
    const gap = wa ? 10 : slack ? 21 : 16
    return { ...item, lines, size, label, w, h, meta, gap, lineH }
  })
  function drawRow(row, top, t, rx) {
    const { msg, self, lines, size, w, h, meta, label, lineH } = row
    const right = wa ? 418 : 404,
      x = slack ? 66 : self ? right - w : wa ? 14 : groupChat ? 65 : 16
    const stamp = clock(msg.time)
    const y = top + meta
    if (slack || (!wa && !self && groupChat)) avatar(msg.from, 35, top + 19)
    if (slack || (!wa && !self)) {
      let sender = groupChat || slack ? label : ''
      tx(sender, x + 2, top + 9, 14, 1, slack ? ink : muted)
      tx(stamp, x + (sender ? width(sender, 14, 1) + 10 : 2), top + 9, 13, 0, muted)
    } else if (!wa) tx(stamp, right - 2, top + 9, 13, 0, muted, 'right')
    if (!slack) {
      if (wa) {
        g.save()
        g.shadowColor = '#0002'
        g.shadowBlur = 3
        g.shadowOffsetY = 1
      }
      box(x, y, w, h, google ? 21 : wa ? 10 : 15, self ? own : ally)
      if (wa) g.restore()
    }
    const showName = wa && !self && groupChat
    if (showName) tx(label, x + 13, y + 16, 14, 1, purple)
    lines.forEach((l, i) =>
      tx(l, x + (slack ? 1 : 14), y + (slack ? 13 : 20) + i * lineH + (showName ? 20 : 0), size),
    )
    if (wa) tx(stamp, x + w - (self && settings.receipts ? 32 : 10), y + h - 12, 12, 0, muted, 'right')
    if (self && settings.receipts && !slack) {
      const seen = t - row.at > 0.48 / settings.speed
      if (wa) {
        ic('check', right - 20, y + h - 12, 14, seen ? '#239ee7' : muted)
        if (seen) ic('check', right - 15, y + h - 12, 14, '#239ee7')
      } else ic(seen && team ? 'seen' : 'check', 415, y + h - 10, 15, purple)
    }
    if (rx.length) {
      const groups = new Map()
      for (const r of rx) groups.set(r.emoji, (groups.get(r.emoji) || 0) + 1)
      const entries = Array.from(groups).slice(0, 4)
      const labels = entries.map(([emoji, n]) => emoji + (n > 1 ? ' ' + n : ''))
      if (groups.size > 4) labels.push('+' + (groups.size - 4))
      const len = labels.map((l) => width(l, 16) + 16)
      let left = self && !slack ? right - len.reduce((a, b) => a + b + 4, 0) : x
      const elapsed = (t - rx.at(-1).at) * settings.speed
      const scale = 0.75 + 0.25 * clip(elapsed / 0.1) + 0.12 * Math.sin(Math.PI * clip(elapsed / 0.23))
      labels.forEach((l, i) => {
        group(
          left + len[i] / 2,
          y + h + (slack ? 17 : 11),
          () => {
            box(-len[i] / 2, -14, len[i], 28, 14, slack ? field : card, divider)
            tx(l, 0, 0, 16, 0, ink, 'center')
          },
          scale,
        )
        left += len[i] + 4
      })
    }
  }
  function header(time) {
    const tinted = slack || (wa && !dark)
    const headerColor = slack
      ? '#4b174f'
      : wa && !dark
        ? '#086658'
        : google
          ? dark
            ? '#232b39'
            : '#eaf2fe'
          : card
    const headInk = tinted ? white : ink
    box(0, 0, 432, 102, 0, headerColor)
    if (tinted) {
      box(0, 0, 432, 34, 0, card)
    }
    bar(false, time)
    ic('back', 27, 66, 24, headInk)
    if (groupChat) {
      box(53, 44, 44, 44, slack ? 9 : 22, field)
      if (slack) tx('#', 75, 66, 29, 1, purple, 'center')
      else ic('people', 75, 66, 28, purple)
    } else
      avatar(
        ids.find((id) => id !== 'me'),
        75,
        66,
        21,
      )
    tx(fit(story.chat.name || 'Chat', 194, 20, 1), 109, 56, 20, 1, headInk)
    tx(
      groupChat ? ids.length + ' members' : wa ? 'online' : slack ? 'Direct message' : 'Available',
      109,
      79,
      14,
      0,
      tinted ? '#ffffffce' : muted,
    )
    ic(slack ? 'mic' : 'video', 323, 66, 24, headInk)
    ic(google ? 'people' : 'phone', 365, 66, 24, headInk)
    ic('more', 406, 66, 21, headInk)
    box(0, 101, 432, 1, 0, divider)
  }
  function notification(t) {
    const { msg } = rows[0]
    const gradient = g.createLinearGradient(0, 0, 432, 768)
    gradient.addColorStop(0, '#101038')
    gradient.addColorStop(0.55, '#6459e8')
    gradient.addColorStop(1, '#f0a5ee')
    box(0, 0, 432, 768, 0, gradient)
    path('M0 184Q95 540 432 377V768H0Z', '#27247c70')
    path('M0 545Q197 660 432 433V768H0Z', '#26258175')
    bar(true, '')
    ic('lock', 216, 74, 23, white)
    tx(clock(msg.time).split(' ')[0], 216, 181, 98, 0, white, 'center')
    const lines = wrap(msg.text, 315, 18).slice(0, 4)
    group(
      14,
      288 - 35 * (1 - clip((t * settings.speed) / 0.23)),
      () => {
        shadow(() => box(0, 0, 404, 117 + 24 * lines.length, 25, card))
        tx(platforms[story.platform] + '   ·   now', 20, 27, 15, 1, purple)
        avatar(msg.from, 40, 77)
        tx(fit(displayName(msg.from), 299, 18, 1), 73, 66, 18, 1)
        tx(fit(story.chat.name, 299, 14), 73, 89, 14, 0, muted)
        lines.forEach((l, i) => tx(l, 73, 117 + 24 * i, 18))
      },
      1,
      1 - clip((t * settings.speed - 2.09) / 0.21) * 0.75,
    )
    ic('finger', 216, 670, 46, white)
    nav(white)
  }
  return function render(t) {
    const factor = canvas.width / 432
    g.setTransform(factor, 0, 0, factor, 0, 0)
    if (t < plan.intro) {
      notification(t)
      return
    }
    box(0, 0, 432, 768, 0, base)
    const smooth = (n) => 1 - (1 - clip(n)) ** 3
    const current = rows.find((r) => t >= r.start && t < r.at)
    const outgoing = rows.find((r) => r.self && t >= r.start && t < r.at + 0.25 / settings.speed)
    const key = outgoing
      ? smooth(((t - outgoing.start) * settings.speed) / 0.22) -
        smooth(((t - outgoing.at) * settings.speed) / 0.25)
      : 0
    const step = current?.steps.findLast((k) => k.t <= t)
    const value = step?.value || ''
    const hot = step && (t - step.t) * settings.speed < 0.092 ? step.key : ''
    const typed = wrap(value, slack ? 273 : 238, 18).slice(-3)
    const extra = (typed.length - 1) * 22
    const bottom = 678 - 253 * key - extra
    const visible = rows.filter((r) => r.at <= t)
    const now = current || visible.at(-1) || rows[0]
    g.save()
    g.beginPath()
    g.rect(0, 102, 432, bottom - 102)
    g.clip()
    if (wa) {
      g.save()
      g.globalAlpha = 0.064
      const shapes = ['face', 'camera', 'mic', 'phone', 'send', 'video', 'lock', 'people']
      for (let j = 0; j < 12; j++)
        for (let i = 0; i < 8; i++)
          ic(shapes[(i * 3 + j) % 8], i * 60 + (j % 2) * 30, 120 + j * 54, 22, ink)
      g.restore()
    }
    let total = 109
    const blocks = visible.map((row) => {
      const rx = row.reactions.filter((r) => r.at <= t).sort((a, b) => a.at - b.at)
      const enter = smooth(((t - row.at) * settings.speed) / 0.24)
      const top = total + row.gap
      total +=
        (row.gap + row.meta + row.h) * enter +
        (rx.length ? (slack ? 34 : 26) * smooth(((t - rx[0].at) * settings.speed) / 0.2) : 0)
      return { top, row, rx, enter }
    })
    let scroll = Math.max(0, total + 38 - bottom)
    // Pan through a tall message before the subsequent bubble arrives.
    const latest = blocks.at(-1)
    if (latest && (!current || current.index === latest.row.index)) {
      const overflow = Math.max(0, scroll - (latest.top - 112))
      const next = rows[latest.row.index + 1]?.start || plan.duration
      scroll -=
        overflow * (1 - smooth((t - latest.row.at - 0.35) / Math.max(0.5, next - latest.row.at - 1)))
    }
    for (const { top, row, rx, enter } of blocks) {
      if (top + row.h + 80 - scroll < 102) continue
      group(0, 14 * (1 - enter), () => drawRow(row, top - scroll, t, rx), 1, enter)
    }
    if (current && !current.self) {
      for (let i = 0; i < 3; i++)
        circle(
          24 + i * 8,
          total + 20 - scroll - 4 * Math.max(0, Math.sin(t * 10 - i * 0.79)),
          2.6,
          purple,
        )
      tx(
        fit(story.people[current.msg.from].name, 207, 14) + ' is typing…',
        55,
        total + 20 - scroll,
        14,
        0,
        muted,
      )
    }
    g.restore()
    header(clock(now?.msg.time).split(' ')[0])
    box(0, bottom, 432, 768 - bottom, 0, card)
    box(0, bottom, 432, 1, 0, divider)
    const cy = bottom + 32 + extra,
      active = !!value,
      end = active ? 377 : 341
    circle(28, cy, 14.5, purple)
    ic('plus', 28, cy, 21, card)
    box(54, bottom + 10, end - 54, 44 + extra, slack ? 9 : 22, field)
    ic('face', end - 24, cy, 24, muted)
    if (active) typed.forEach((l, i) => tx(l, 69, bottom + 32 + i * 22, 18))
    else
      tx(
        wa ? 'Message' : slack ? 'Send a message' : google ? 'Message' : 'Type a message',
        69,
        cy,
        18,
        0,
        muted,
      )
    if (key > 0.5 && (hot || t % 1 < 0.65)) box(69 + width(typed.at(-1)), cy - 11, 1.8, 22, 0, purple)
    if (active) {
      if (current.at - t < 0.12) circle(404, cy, 22, field)
      if (wa || google) circle(404, cy, 20, purple)
      ic('send', 404, cy, wa || google ? 21 : 27, wa || google ? card : purple, 2)
    } else {
      ic('camera', 364, cy, 25)
      ic('mic', 402, cy, 25)
    }
    if (key > 0) keyboard(value, hot === '⌫' ? 'del' : hot, 768 - 278 * key)
    nav(ink)
  }
}
