import { motion } from 'motion/react'
import './SectionHeading.css'

export default function SectionHeading({ eyebrow, title, subtitle, center = false, id }) {
  return (
    <motion.div
      className={`section-head ${center ? 'center' : ''}`}
      initial={{ opacity: 0, y: 26 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-70px' }}
      transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
    >
      {eyebrow && (
        <span className="eyebrow">
          <span className="dot" />
          {eyebrow}
        </span>
      )}
      <h2 id={id}>{title}</h2>
      {subtitle && <p>{subtitle}</p>}
    </motion.div>
  )
}