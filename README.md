# ChatLoop

Make a video of a fictional conversation. The editor, preview, audio synthesis, and MP4 encoder all run in the browser. The production build consists of static files. It uses no API keys, servers for rendering, database, accounts or chat integrations.

## Create a short

1. Press Play on the sample to see the full exchange. The initial still shows a typing moment. Drag the timeline to start from a particular point.
2. Choose Teams, Google Chat, WhatsApp, Slack, ChatGPT or Claude. Change the group name or switch to a direct chat. These are independent visual interpretations of the apps.
3. In People, edit names, roles, colours or avatars. The participant with ID `me` owns the phone. Only this participant types and sends on screen. Other participants appear as incoming messages.
4. Edit messages inline. Use the avatar to jump to a message. The three-dot menu handles pauses, reactions, duplicate, delete, reordering and an optional draft typed and deleted before a reply.
5. Try a dark chat or lock screen in Playback. Preview speed and sound controls also affect the export. The opening notification requires an incoming first message.
6. Choose a size next to Preview or in Playback. Choose Export video and keep the tab open. Download the resulting MP4 when it is ready.

## Assistant conversations

ChatGPT and Claude are scripted styles. You write both sides and only your prompts animate on the keyboard. The assistant replies progressively, with no external AI request. The chat type is locked to direct and the two sender keys are `me` and `ai`. Switch between the two assistants to reuse your script. Your regular conversation and assistant script are saved separately in this browser. See the [assistant example](public/ChatLoop-AI-Sample.json).

## Video sizes

The same layout and resolution are used for preview and MP4. Message lines reflow and the keyboard adapts to the frame. The default stays at 1080 × 1920 for existing drafts.

| Format | Resolution options |
| --- | --- |
| 9:16 portrait | 1080 × 1920 or 720 × 1280 |
| 4:5 feed | 1080 × 1350 |
| 1:1 square | 1080 × 1080 |
| 16:9 landscape | 1920 × 1080 or 1280 × 720 |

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
