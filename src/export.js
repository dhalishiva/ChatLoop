import { videoSize } from './model.js'
import {
  Output,
  BufferTarget,
  Mp4OutputFormat,
  CanvasSource,
  AudioBufferSource,
  canEncodeVideo,
  canEncodeAudio,
} from 'mediabunny'
import { createRenderer } from './render'
import { soundtrack } from './audio'

export async function encode({ story, settings, plan, photos }, progress, signal) {
  const canvas = document.createElement('canvas')
  const { width, height } = videoSize(settings)
  canvas.width = width
  canvas.height = height
  const fps = 30,
    frames = Math.ceil(plan.duration * fps),
    bitrate = width * height < 1_000_000 ? 3_500_000 : 6_000_000
  if (!(await canEncodeVideo('avc', { width, height, bitrate, frameRate: fps }))) {
    throw Error(
      'This browser cannot encode H.264 at this size. Select a 720p preset or change browsers. Try a current version of Chrome, Edge or Safari with hardware acceleration enabled.',
    )
  }
  if (
    settings.sound &&
    !(await canEncodeAudio('aac', { numberOfChannels: 1, sampleRate: 44100, bitrate: 96000 }))
  ) {
    const { registerAacEncoder } = await import('@mediabunny/aac-encoder')
    registerAacEncoder()
  }
  signal.throwIfAborted()
  const output = new Output({
    format: new Mp4OutputFormat({ fastStart: 'in-memory' }),
    target: new BufferTarget(),
  })
  const video = new CanvasSource(canvas, { codec: 'avc', bitrate, keyFrameInterval: 2 })
  output.addVideoTrack(video, { frameRate: fps })
  const audio = settings.sound ? new AudioBufferSource({ codec: 'aac', bitrate: 96000 }) : null
  if (audio) output.addAudioTrack(audio)
  const render = createRenderer(canvas, story, settings, plan, photos)
  try {
    await output.start()
    // Feed audio and video in interleaved chunks to keep both encoders moving.
    const track = audio ? soundtrack(plan) : null
    const pcm = track?.getChannelData(0)
    for (let i = 0; i < frames; i++) {
      signal.throwIfAborted()
      if (audio && i % fps === 0) {
        const from = (i / fps) * track.sampleRate,
          part = pcm.subarray(from, from + track.sampleRate)
        if (part.length) {
          const block = new AudioBuffer({
            length: part.length,
            sampleRate: track.sampleRate,
            numberOfChannels: 1,
          })
          block.copyToChannel(part, 0)
          await audio.add(block)
        }
      }
      render(i / fps)
      await video.add(i / fps, 1 / fps)
      if (i % 6 === 0) {
        progress(i / frames)
        await new Promise((r) => setTimeout(r, 0))
      }
    }
    video.close()
    audio?.close()
    await output.finalize()
    return new Blob([output.target.buffer], { type: 'video/mp4' })
  } catch (err) {
    if (output.state === 'started') await output.cancel().catch(() => {})
    throw err
  }
}
