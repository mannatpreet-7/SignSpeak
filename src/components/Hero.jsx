import { useState } from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'motion/react'
import Icon from './Icon.jsx'
import HandStage from './HandStage.jsx'
import { GESTURE_BY_ID } from '../data/gestures.js'
import './Hero.css'

const POSES = [
  { id: 'hello', word: 'Hello', hint: 'Open palm' },
  { id: 'yes', word: 'Yes', hint: 'Thumbs up' },
  { id: 'peace', word: 'Peace', hint: 'Two fingers' },
  { id: 'love', word: 'I love you', hint: 'ILY sign' },
]

const container = { hidden: {}, show: { transition: { staggerChildren: 0.09, delayChildren: 0.05 } } }
const item = {
  hidden: { opacity: 0, y: 28 },
  show: { opacity: 1, y: 0, transition: { duration: 0.72, ease: [0.16, 1, 0.3, 1] } },
}

export default function Hero() {
  const [poseId, setPoseId] = useState('hello')
  const pose = GESTURE_BY_ID[poseId]
  const current = POSES.find((p) => p.id === poseId) || POSES[0]

  return (
    <section className="hero">
      <div className="hero__grid wrap wrap-wide">
        <motion.div className="hero__copy" variants={container} initial="hidden" animate="show">
          <motion.span className="overline" variants={item}>
            On-device ASL fingerspelling
          </motion.span>

          <motion.h1 className="hero__title" variants={item}>
            Speak with
            <br />
            your <span className="serif hero__accent">hands</span>.
          </motion.h1>

          <motion.p className="lead hero__lead" variants={item}>
            A browser-native communication tool that reads the ASL manual alphabet and twelve
            whole-hand signs from your camera, then writes and speaks the result — without sending
            a frame anywhere.
          </motion.p>

          <motion.div className="hero__actions" variants={item}>
            <Link to="/recognition" className="btn btn-primary">
              Start communicating
              <Icon name="arrow" size={16} />
            </Link>
            <Link to="/practice" className="hero__textlink">
              Explore the signs
            </Link>
          </motion.div>

          <motion.ul className="hero__trust" variants={item}>
            <li><span className="index-num">01</span> Camera stays on-device</li>
            <li><span className="index-num">02</span> 21 landmarks · ~95% held-out</li>
            <li><span className="index-num">03</span> Speaks through your browser</li>
          </motion.ul>
        </motion.div>

        <div className="hero__stage-wrap">
          <HandStage
            gesture={pose}
            label="Live 3D pose"
            output={current.word}
            outputLabel="Speaks"
            hint="Drag the hand · move your cursor"
          />

          <div className="hero__poses" role="group" aria-label="Preview a gesture pose">
            {POSES.map((p) => (
              <button
                key={p.id}
                type="button"
                className={`hero__pose ${p.id === poseId ? 'is-active' : ''}`}
                onClick={() => setPoseId(p.id)}
                aria-pressed={p.id === poseId}
              >
                <span className="hero__pose-word">{p.word}</span>
                <span className="hero__pose-hint">{p.hint}</span>
                {p.id === poseId && (
                  <motion.span
                    layoutId="hero-pose-underline"
                    className="hero__pose-underline"
                    transition={{ type: 'spring', stiffness: 520, damping: 42 }}
                  />
                )}
              </button>
            ))}
          </div>

          <p className="hero__caption">
            Illustrative pose previews — Live Recognition reports what the model actually sees.
          </p>
        </div>
      </div>
    </section>
  )
}