import './RangeControl.css'

export default function RangeControl({ label, value, min, max, step = 0.05, onChange, format }) {
  const pct = ((value - min) / (max - min)) * 100
  return (
    <div className="range">
      <div className="range__top">
        <span className="label range__label">{label}</span>
        <span className="range__value">{format ? format(value) : value}</span>
      </div>
      <input
        type="range"
        className="range__input"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(parseFloat(e.target.value))}
        style={{ '--pct': `${pct}%` }}
        aria-label={label}
      />
    </div>
  )
}
