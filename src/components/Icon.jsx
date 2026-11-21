/** Inline SVG icon set — no icon-font or CDN dependency. */
const PATHS = {
  camera: (
    <>
      <path d="M3 8.5A2.5 2.5 0 0 1 5.5 6h1.2a2 2 0 0 0 1.7-1l.7-1.2a1 1 0 0 1 .85-.48h4a1 1 0 0 1 .85.48l.7 1.2a2 2 0 0 0 1.7 1h1.2A2.5 2.5 0 0 1 21 8.5v8A2.5 2.5 0 0 1 18.5 19h-13A2.5 2.5 0 0 1 3 16.5v-8Z" />
      <circle cx="12" cy="12.5" r="3.6" />
    </>
  ),
  wave: (
    <>
      <path d="M4 12v3a5 5 0 0 0 5 5h3a5 5 0 0 0 5-5v-6" />
      <path d="M8 10.5V5.2a1.6 1.6 0 0 1 3.2 0v4.6" />
      <path d="M11.2 9.8V4.4a1.6 1.6 0 0 1 3.2 0v5.4" />
      <path d="M14.4 9.8V6.2a1.6 1.6 0 0 1 3.2 0v7.3" />
    </>
  ),
  shield: (
    <>
      <path d="M12 3 5 6v5.4c0 4.3 2.9 8.1 7 9.6 4.1-1.5 7-5.3 7-9.6V6l-7-3Z" />
      <path d="m9 12 2.2 2.2L15.5 10" />
    </>
  ),
  grid: (
    <>
      <rect x="3.5" y="3.5" width="7" height="7" rx="2" />
      <rect x="13.5" y="3.5" width="7" height="7" rx="2" />
      <rect x="3.5" y="13.5" width="7" height="7" rx="2" />
      <rect x="13.5" y="13.5" width="7" height="7" rx="2" />
    </>
  ),
  bolt: <path d="M13.2 2.5 4.8 13.2h5.6l-.6 8.3 8.4-10.7h-5.6l.6-8.3Z" />,
  access: (
    <>
      <circle cx="12" cy="4.6" r="1.9" />
      <path d="M5 8.6c2.3.9 4.6 1.3 7 1.3s4.7-.4 7-1.3" />
      <path d="M12 9.9v4.4m0 0-3.2 6m3.2-6 3.2 6" />
    </>
  ),
  hand: (
    <>
      <path d="M8.4 12.4V6a1.5 1.5 0 0 1 3 0v4.6" />
      <path d="M11.4 10.4V4.6a1.5 1.5 0 0 1 3 0v5.8" />
      <path d="M14.4 10.4V6.8a1.5 1.5 0 0 1 3 0v5.6c0 3.6-2.4 6.1-5.7 6.1h-.8c-2.1 0-3.4-.9-4.6-2.4l-1.9-2.7a1.5 1.5 0 0 1 2.3-1.9l1.3 1.3" />
    </>
  ),
  spark: (
    <>
      <path d="M12 3.2 13.9 9l5.8 1.9-5.8 1.9L12 18.6 10.1 12.8 4.3 10.9 10.1 9 12 3.2Z" />
      <path d="M18.6 15.8 19.4 18l2.2.8-2.2.8-.8 2.2-.8-2.2-2.2-.8 2.2-.8.8-2.2Z" />
    </>
  ),
  play: <path d="M8 5.6 18 12 8 18.4V5.6Z" />,
  stop: <rect x="6.5" y="6.5" width="11" height="11" rx="2.5" />,
  mic: (
    <>
      <rect x="9" y="3" width="6" height="11" rx="3" />
      <path d="M5.5 11.5a6.5 6.5 0 0 0 13 0" />
      <path d="M12 18v3" />
    </>
  ),
  check: <path d="m5 12.5 4.5 4.5L19 7.5" />,
  arrow: <path d="M5 12h13m0 0-5.5-5.5M18 12l-5.5 5.5" />,
  search: <><circle cx="10.8" cy="10.8" r="6.6" /><path d="m16 16 4.5 4.5" /></>,
  lock: (
    <>
      <rect x="4.5" y="10" width="15" height="10.5" rx="2.5" />
      <path d="M8 10V7.5a4 4 0 0 1 8 0V10" />
    </>
  ),
  globe: (
    <>
      <circle cx="12" cy="12" r="8.6" />
      <path d="M3.6 12h16.8M12 3.4c2.2 2.4 3.3 5.4 3.3 8.6S14.2 18.2 12 20.6c-2.2-2.4-3.3-5.4-3.3-8.6S9.8 5.8 12 3.4Z" />
    </>
  ),
  heart: (
    <path d="M12 20s-7.4-4.4-7.4-9.4A4.2 4.2 0 0 1 12 8.2a4.2 4.2 0 0 1 7.4 2.4C19.4 15.6 12 20 12 20Z" />
  ),
  layers: (
    <>
      <path d="m12 3.5 8.5 4.4L12 12.3 3.5 7.9 12 3.5Z" />
      <path d="m4 12 8 4.2 8-4.2" />
      <path d="m4 16.1 8 4.2 8-4.2" />
    </>
  ),
  cpu: (
    <>
      <rect x="6.5" y="6.5" width="11" height="11" rx="2.5" />
      <path d="M10 3v3.5M14 3v3.5M10 17.5V21M14 17.5V21M3 10h3.5M3 14h3.5M17.5 10H21M17.5 14H21" />
    </>
  ),
  close: <path d="m6 6 12 12M18 6 6 18" />,
  message: <path d="M20 11.4a7.2 7.2 0 0 1-.9 3.5 7.4 7.4 0 0 1-6.6 4.1 7.2 7.2 0 0 1-3.5-.9L4 19l.9-4.1a7.2 7.2 0 0 1-.9-3.5 7.4 7.4 0 0 1 4.1-6.6 7.2 7.2 0 0 1 3.5-.9h.5a7.4 7.4 0 0 1 7 7v.5Z" />,
  send: <path d="m22 2-7 20-4-9-9-4 20-7ZM22 2 11 13" />,
  sound: <>
    <path d="M11 5 6 9H3v6h3l5 4V5Z" />
    <path d="M15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13" />
  </>,
}

export default function Icon({ name, size = 22, stroke = 1.6, className = '', style = {} }) {
  const path = PATHS[name] || PATHS.spark
  return (
    <svg
      className={`icon ${className}`}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={stroke}
      strokeLinecap="round"
      strokeLinejoin="round"
      style={style}
      aria-hidden="true"
    >
      {path}
    </svg>
  )
}
