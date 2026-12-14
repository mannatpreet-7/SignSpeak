import { useId } from 'react'

/** SignSpeak brand mark: an open hand rising into a speech bubble. */
export default function BrandMark({ size = 34 }) {
  const id = useId().replace(/[:]/g, '')
  const grad = `bm-${id}`
  return (
    <svg width={size} height={size} viewBox="0 0 40 40" fill="none" aria-hidden="true">
      <defs>
        <linearGradient id={grad} x1="6" y1="34" x2="34" y2="6" gradientUnits="userSpaceOnUse">
          <stop stopColor="#2f4dff" />
          <stop offset="0.55" stopColor="#5b74ff" />
          <stop offset="1" stopColor="#9a7bff" />
        </linearGradient>
      </defs>
      <rect x="1.5" y="1.5" width="37" height="37" rx="12" fill={`url(#${grad})`} />
      <rect x="1.5" y="1.5" width="37" height="37" rx="12" stroke="rgba(255,255,255,0.35)" strokeWidth="1" />
      {/* Finger bars */}
      <rect x="10" y="12" width="4.2" height="13" rx="2.1" fill="#fff" />
      <rect x="16.4" y="9" width="4.2" height="16" rx="2.1" fill="#fff" />
      <rect x="22.8" y="11" width="4.2" height="14" rx="2.1" fill="#fff" />
      {/* Palm + thumb */}
      <path
        d="M9.5 24.5c0 3 2.4 5.4 5.4 5.4h7.4c2.6 0 4.7-2.1 4.7-4.7v-2.4c0-1.3-1-2.3-2.3-2.3-.8 0-1.5.4-1.9 1 0-1.9-1.5-3.4-3.4-3.4h-1.6c-1.3 0-2.3 1-2.3 2.3v-4c0-1.3-1-2.3-2.3-2.3s-2.3 1-2.3 2.3v8.1c0 .5-.4.9-.9.9h-.2Z"
        fill="#fff"
        opacity="0.95"
      />
      {/* Speech dot */}
      <circle cx="30.4" cy="9.6" r="3.4" fill="#cde0ff" />
      <circle cx="30.4" cy="9.6" r="1.3" fill="#2f4dff" />
    </svg>
  )
}
