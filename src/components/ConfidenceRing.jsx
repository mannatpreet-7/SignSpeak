import './ConfidenceRing.css'

export default function ConfidenceRing({ value = 0, size = 92, label = 'confidence' }) {
  const stroke = 8
  const r = (size - stroke) / 2
  const c = 2 * Math.PI * r
  const pct = Math.max(0, Math.min(100, value))
  const offset = c - (pct / 100) * c

  const tone = pct >= 85 ? 'high' : pct >= 60 ? 'mid' : 'low'

  return (
    <div className={`ring ring--${tone}`} style={{ width: size, height: size }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden="true">
        <defs>
          <linearGradient id={`ring-${tone}-${size}`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor={pct >= 85 ? '#22e0ff' : pct >= 60 ? '#4b8bff' : '#ffc24b'} />
            <stop offset="1" stopColor={pct >= 85 ? '#4b8bff' : pct >= 60 ? '#22e0ff' : '#ff5d8f'} />
          </linearGradient>
        </defs>
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke="rgba(255,255,255,0.08)"
          strokeWidth={stroke}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={`url(#ring-${tone}-${size})`}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={offset}
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
          style={{ transition: 'stroke-dashoffset 0.7s cubic-bezier(0.22,0.68,0,1)' }}
        />
      </svg>
      <div className="ring__value">
        <strong>{Math.round(pct)}%</strong>
        <span>{label}</span>
      </div>
    </div>
  )
}
