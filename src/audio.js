// Synthesize short, original interface sounds once for playback and export.
export function soundtrack(plan) {
  const rate = 44100
  const buffer = new AudioBuffer({
    numberOfChannels: 1,
    length: Math.ceil(plan.duration * rate),
    sampleRate: rate,
  })
  const samples = buffer.getChannelData(0)
  function tone(t, start, end, decay, gain) {
    const offset = Math.floor(t * rate)
    for (let i = 0; i < rate * decay * 6 && i + offset < samples.length; i++) {
      const sec = i / rate
      samples[offset + i] +=
        gain *
        Math.sin(2 * Math.PI * (end * sec + (start - end) * 0.014 * (1 - Math.exp(-sec / 0.014)))) *
        Math.exp(-sec / decay) *
        Math.min(1, sec * 1100)
    }
  }
  for (const { t, kind } of plan.sounds) {
    switch (kind) {
      case 'ping':
        tone(t, 880, 862, 0.16, 0.25)
        tone(t + 0.11, 1200, 1220, 0.18, 0.2)
        break
      case 'receive':
        tone(t, 406, 771, 0.05, 0.32)
        tone(t + 0.042, 1150, 1150, 0.1, 0.11)
        break
      case 'send':
        tone(t, 300, 610, 0.06, 0.3)
        tone(t + 0.04, 503, 1250, 0.09, 0.14)
        break
      case 'pop':
        tone(t, 470, 921, 0.045, 0.22)
        break
      case 'click':
        tone(t, 1230, 703, 0.006, 0.125)
        tone(t, 414, 270, 0.012, 0.135)
        break
      case 'delete':
        tone(t, 709, 390, 0.009, 0.11)
        break
    }
  }
  for (let i = 0; i < samples.length; i++) samples[i] = Math.tanh(1.65 * samples[i])
  return buffer
}
