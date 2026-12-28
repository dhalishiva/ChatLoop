# ChatLoop

Make a vertical video of a fictional conversation. The editor, preview, audio synthesis, and MP4 encoder all run in the browser. The production build consists of static files. It uses no API keys, servers for rendering, database, accounts or chat integrations.

## Create a short

1. Press Play on the sample to see the full exchange. The initial still shows a typing moment. Drag the timeline to start from a particular point.
2. Choose Teams, Google Chat, WhatsApp or Slack. Change the group name or switch to a direct chat. These are independent visual interpretations of the apps.
3. In People, edit names, roles, colours or avatars. The participant with ID `me` owns the phone. Only this participant types and sends on screen. Other participants appear as incoming messages.
4. Edit messages inline. Use the avatar to jump to a message. The three-dot menu handles pauses, reactions, duplicate, delete, reordering and an optional draft typed and deleted before a reply.
5. Try a dark chat or lock screen in Playback. Preview speed and sound controls also affect the export. The opening notification requires an incoming first message.
6. Choose Export video and keep the tab open. Download the resulting MP4 when it is ready.

## AI and JSON

Give the [prompt file](public/ChatLoop-AI-Template.md) and a topic to a writing model, then paste the resulting single JSON object or choose a local file in Import JSON. See the [sample](public/ChatLoop-Sample.json). Story tools downloads the current JSON. Video settings are local preferences and do not travel in this file. Photos in exported stories are embedded as data URLs.

The editor stores the current draft in local storage on this device. Importing or starting over replaces it. The previous story can be restored from Story tools during the session. Download a copy before clearing browser data or switching devices. ChatLoop never contacts the messaging services or sends messages.

## Run locally

Use Node 22.12+ or 24 and npm.

```sh
npm ci
npm test
npm run dev
```

For a production check run `npm run build` followed by `npm run preview`. In Vercel, import the repo using Vite, the default root and the `dist` output directory. No environment variables are required.

## Rendering

The timeline in `src/model.js` separates HH:MM clock labels from animation time. Preview and export use the same canvas renderer and sound generator. MP4 export uses Mediabunny with the browser's H.264 encoder and native AAC when available. The optional AAC encoder loads on demand. Use HTTPS or localhost with a current WebCodecs-capable browser. H.264 encoding support at 1080 × 1920 varies by device. If unavailable, try desktop Chrome or Edge. Emoji and supported scripts depend on the fonts on the device.

One story supports 2–24 people, up to 120 messages, up to 400 characters per message, and a maximum export duration of five minutes. Keep messages short for readability. Use original or authorized content and make it clear when a conversation is fictional.

## Dependencies

Inter and Roboto are bundled locally via Fontsource. Interface icons use Lucide. Media processing uses [Mediabunny](https://github.com/Vanilagy/mediabunny) and its [AAC extension](https://www.npmjs.com/package/@mediabunny/aac-encoder), which includes an FFmpeg-based AAC encoder. Refer to the pinned packages for their licenses and source notices. ChatLoop is independent of the messaging platforms it depicts.
