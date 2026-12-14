import useTilt from '../hooks/useTilt.js'
import './TiltCard.css'

/**
 * A bento card that leans toward the cursor and carries a soft moving
 * spotlight. Pure CSS transforms — no layout thrash, reduced-motion aware.
 */
export default function TiltCard({ as: Tag = 'article', className = '', children, ...rest }) {
  const { ref, onPointerMove, onPointerLeave } = useTilt()
  return (
    <Tag
      ref={ref}
      className={`tilt-card ${className}`}
      onPointerMove={onPointerMove}
      onPointerLeave={onPointerLeave}
      {...rest}
    >
      <span className="tilt-card__spot" aria-hidden="true" />
      <div className="tilt-card__layer">{children}</div>
    </Tag>
  )
}
