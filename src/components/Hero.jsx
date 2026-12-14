import { useState } from 'react'
import { Link } from 'react-router-dom'
import Icon from './Icon.jsx'
import Magnetic from './Magnetic.jsx'
import HandStage from './HandStage.jsx'
import { GESTURE_BY_ID } from '../data/gestures.js'
import './Hero.css'

const POSES = [
  { id: 'hello', word: 'Hello', hint: 'Open palm' },
  { id: 'yes', word: 'Yes', hint: 'Thumbs up' },
  { id: 'peace', word: 'Peace', hint: 'Two fingers' },
  { id: 'love', word: 'I love you', hint: 'ILY sign' },
]

export default function Hero() {
  const [poseId, setPoseId] = useState('hello')
  const pose = GESTURE_BY_ID[poseId]
  const current = POSES.find((p) => p.id === poseId) || POSES[0]

  return (
    <section className="hero">
      <div className="hero__aura" aria-hidden="true" />
      <div className="wrap wrap-wide hero__inner">
        <div className="hero__copy">
          <span className="pill hero__badge">
            <span className="dot dot-live" />
            On-device ASL fingerspelling
          </span>

          <h1 className="hero__title">
            <span className="kin" style={{ '--i': 0 }}>Speak</span>{' '}
            <span className="kin" style={{ '--i': 1 }}>with</span>
            <br />
            <span className="kin" style={{ '--i': 2 }}>your</span>{' '}
            <span className="kin hero__title-accent" style={{ '--i': 3 }}>hands.</span>
          </h1>

          <p className="hero__lead">
            SignSpeak turns the ASL manual alphabet and twelve whole-hand signs into words you
            can see and hear — decoded locally in your browser, in real time.
          </p>
          <p className="hero__detail">
            A small neural network reads 21 hand landmarks from your camera. Nothing is uploaded
            to a SignSpeak server; recognition runs on your device, and speech uses your browser’s
            own voice.
          </p>

          <div className="hero__cta">
            <Magnetic>
              <Link to="/recognition" className="btn btn-primary">
                <Icon name="camera" size={17} />
                Start communicating
              </Link>
            </Magnetic>
            <Magnetic>
              <Link to="/practice" className="btn btn-ghost">
                Explore the signs
                <Icon name="arrow" size={16} />
              </Link>
            </Magnetic>
          </div>

          <ul className="hero__trust">
            <li><Icon name="lock" size={15} /> Camera stays on-device</li>
            <li><Icon name="cpu" size={15} /> 21 landmarks, ~95% held-out accuracy</li>
            <li><Icon name="wave" size={15} /> Speaks through your browser</li>
          </ul>
        </div>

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
              </button>
            ))}
          </div>
          <p className="hero__caption">
            <Icon name="spark" size={14} />
            Illustrative pose previews — Live Recognition reports what the model actually sees.
          </p>
        </div>
      </div>
    </section>
  )
}