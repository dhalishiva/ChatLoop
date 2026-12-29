# ChatLoop story prompt

Write a fictional chat short about [TOPIC]. Use [PLATFORM] and [GROUP OR DIRECT CHAT]. Give the conversation a believable opening, a specific conflict, and a short final line that lands the joke. Aim for 6–10 messages. Keep each message easy to read on a phone. Return one valid JSON object only, with double quotes, no comments and no Markdown fences.

## Format

- Set `version` to 1. Choose one `platform` from `teams`, `google_chat`, `whatsapp`, `slack`, `chatgpt` or `claude`.
- For `chatgpt` or `claude` use only a direct chat with exactly two participant keys, `me` and `ai`. Set the chat name and the AI participant name to `ChatGPT` or `Claude`, matching the platform. Write both sides of a fictional exchange. Start with a short prompt from `me`. Give the assistant a concise, useful or funny reply. Its answer streams in automatically. Never add a draft to an AI reply.
- For the four messaging platforms, a group can use `"chat": {"type": "group", "name": "Production Support"}`. For a direct chat use `"chat": {"type": "direct", "name": "Sara"}` and include exactly two people, Sara and the viewer.
- Give each person a unique, stable lowercase key in `people`. Use `name` for the display name and optionally `role` for the job title. The viewer always has the key `me`. A person keeps the same key even if their role is hidden.
- Write `messages` in playback order. Each needs `time` as a 24-hour HH:MM string, `from` as a person key, and `text` as the message to display. Use one day in chronological order. Tied times are fine.
- Only `me` types on screen and taps Send. Other people’s messages arrive complete. Assistant responses appear progressively. An optional `draft` on a message from `me` is typed and erased before the real reply. The draft never appears in a sent bubble.
- Clock times are labels. The proposed player formats 09:15 as 9:15 AM and chooses reading pauses automatically. Optional `pauseMs` overrides the gap before that message starts, in milliseconds. A gap of three minutes on the clock should take only a few seconds in the video.
- To react, add a `reactions` array to the message receiving the reaction. Each item uses `by` for the person key, `emoji` for a single emoji, and `afterMs` for the delay after that bubble appears. Use nonnegative integer milliseconds. Reactions are separate from emojis typed inside a message.
- Check that each sender and reactor exists, the viewer sends at least one message and no other participant has a draft.

## Example output

```json
{
  "version": 1,
  "platform": "teams",
  "chat": {"type": "group", "name": "Production Support"},
  "people": {
    "sara": {"name": "Sara", "role": "Manager"},
    "naman": {"name": "Naman", "role": "SRE"},
    "me": {"name": "Steve", "role": "Engineer"}
  },
  "messages": [
    {"time": "09:15", "from": "sara", "text": "Good morning! ☀️"},
    {"time": "09:16", "from": "naman", "text": "Morning"},
    {"time": "09:18", "from": "sara", "text": "Steve, are you free this weekend?"},
    {"time": "09:19", "from": "me", "draft": "Depends who's asking.", "text": "Is this about the release?"},
    {"time": "09:19", "from": "sara", "text": "Just need someone on standby."},
    {"time": "09:20", "from": "me", "text": "Is it paid?"},
    {"time": "09:21", "from": "sara", "text": "No, it's voluntary."},
    {"time": "09:21", "from": "me", "pauseMs": 1200, "text": "Oh good. I was worried I had to do it.", "reactions": [
      {"by": "naman", "emoji": "😂", "afterMs": 700}
    ]}
  ]
}
```
\n## Assistant conversation example\n\n```json\n{
  "version": 1,
  "platform": "chatgpt",
  "chat": {"type": "direct", "name": "ChatGPT"},
  "people": {"me": {"name": "Steve"}, "ai": {"name": "ChatGPT"}},
  "messages": [
    {"time": "17:54", "from": "me", "text": "How do I politely say “I told you so” at work?"},
    {"time": "17:54", "from": "ai", "text": "Try “As mentioned in my previous email…”"},
    {"time": "17:55", "from": "me", "text": "I sent 6 emails.", "draft": "They ignored me."},
    {"time": "17:55", "from": "ai", "text": "In that case, just forward the first one."},
    {"time": "17:56", "from": "me", "text": "Should I add a message?"},
    {"time": "17:56", "from": "ai", "text": "No. Let the timestamp do the talking."}
  ]
}
```\n