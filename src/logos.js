// Reuse the same vector marks for the style selector and video.
export const claudeMark = Array.from({ length: 12 }, (_, i) => {
  const a = (i * Math.PI) / 6 + 0.13,
    r = 12 + (i % 3)
  return [a, r]
})
const paths = {
  claude: claudeMark
    .map(
      ([a, r]) =>
        '<path stroke="#e18358" stroke-linecap="round" stroke-width="2.8" d="M15 15L' +
        (15 + r * Math.cos(a)) +
        ' ' +
        (15 + r * Math.sin(a)) +
        '"/>',
    )
    .join(''),
  chatgpt: Array.from(
    { length: 6 },
    (_, i) =>
      '<path fill="none" stroke="currentColor" stroke-width="1.85" stroke-linejoin="round" transform="rotate(' +
      i * 60 +
      ',15,15)" d="M15 10.6l-5.8 3.35V8.1a6.2 6.2 0 0 1 11.75-2.75"/>',
  ).join(''),
  teams:
    '<circle cx="23" cy="7" r="4" fill="#5052a7"/><rect x="19" y="12" width="10" height="13" rx="4" fill="#5052a7"/><circle cx="15" cy="6" r="5" fill="#9096ff"/><path d="M7 12H23V21A8 8 0 0 1 7 21Z" fill="#7b83ec"/><rect y="7" width="17" height="17" rx="2" fill="#5559c9"/><path d="M4 11 H13M8.5 11V21" stroke="white" stroke-width="2.4"/>',
  google_chat:
    '<path d="M3 3h22v6H9v15H3Z" fill="#34a853"/><path d="M3 9h6V3Z" fill="#fbbc04"/><path fill="#188038" d="M9 9h18v15H15l-6 5Z"/><path d="M9 9h12v9H9Z" fill="#42d38e"/><path d="M21 3h6v6h-6Z" fill="#4285f4"/>',
  whatsapp:
    '<path fill="#25d366" stroke="#fff" stroke-width="1.5" d="M4 22A13 13 0 1 1 9 27L2 29Z"/><path fill="white" d="M9 8q2-1 3 1l1 3-2 2q2 4 6 5l2-2 4 2q0 4-5 4Q7 20 7 11Z"/>',
  slack: ['#36c5f0', '#2eb67d', '#ecb22e', '#e01e5a']
    .map(
      (c, i) =>
        '<g transform="rotate(' +
        i * 90 +
        ' 15 15)" fill="' +
        c +
        '"><rect x="1" y="9" width="13" height="5.5" rx="2.75"/><path d="M14 7h-3a3 3 0 1 1 3-3Z"/></g>',
    )
    .join(''),
}
export const logo = (id) =>
  '<svg viewBox="0 0 30 30" aria-hidden="true" class="brand">' + paths[id] + '</svg>'
