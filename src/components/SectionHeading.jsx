import './SectionHeading.css'

export default function SectionHeading({ eyebrow, title, subtitle, center = false, id }) {
  return (
    <div className={`section-head ${center ? 'center' : ''} reveal`}>
      {eyebrow && (
        <span className="eyebrow">
          <span className="dot" style={{ color: 'var(--cyan)' }} />
          {eyebrow}
        </span>
      )}
      <h2 id={id}>{title}</h2>
      {subtitle && <p>{subtitle}</p>}
    </div>
  )
}
