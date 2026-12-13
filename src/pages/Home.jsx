import { Link } from 'react-router-dom'
import Hero from '../components/Hero.jsx'
import SectionHeading from '../components/SectionHeading.jsx'
import Icon from '../components/Icon.jsx'
import HandCanvas from '../components/HandCanvas.jsx'
import { FEATURES, STEPS, STATS } from '../data/features.js'
import { GESTURES } from '../data/gestures.js'
import { ASL_ALPHABET } from '../data/aslAlphabet.js'
import useReveal from '../hooks/useReveal.js'
import './Home.css'

const ACTIVE_POSE_OUTPUTS = {
  hello: 'Hello',
  yes: 'Yes',
  fist: 'I need help',
  peace: 'Peace',
  point: 'I need this',
}
const ACTIVE_POSES = GESTURES.filter((gesture) => Object.hasOwn(ACTIVE_POSE_OUTPUTS, gesture.id))

export default function Home() {
  useReveal()

  return (
    <div className="page">
      <Hero />

      {/* ---------- Stats band ---------- */}
      <section className="stats-band">
        <div className="wrap">
          <div className="stats-grid reveal">
            {STATS.map((s) => (
              <div key={s.label} className="stat">
                <span className="stat__value gradient-text">{s.value}</span>
                <span className="stat__label">{s.label}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ---------- Features ---------- */}
      <section className="section" id="features">
        <div className="wrap">
          <SectionHeading
            eyebrow="Capabilities"
            title="A working recogniser, made understandable"
            subtitle="Fingerspell the ASL alphabet with an on-device model, express whole-hand phrases, and speak the result. Every recognised shape is described in plain language."
          />

          <div className="grid grid-3">
            {FEATURES.map((f) => (
              <article key={f.id} className={`card card-pad card-hover card-glow feature reveal accent-${f.accent}`}>
                <span className="feature__icon">
                  <Icon name={f.icon} size={22} />
                </span>
                <h3>{f.title}</h3>
                <p>{f.body}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* ---------- How it works ---------- */}
      <section className="section section-tight how" id="how">
        <div className="wrap">
          <SectionHeading
            eyebrow="Pipeline"
            title="Four steps from gesture to voice"
            subtitle="A short, inspectable pipeline; recognition speed and quality vary by device and conditions."
            center
          />

          <div className="steps">
            {STEPS.map((s, i) => (
              <div key={s.n} className="step reveal">
                <div className="step__card">
                  <span className="step__n">{s.n}</span>
                  <span className="step__icon">
                    <Icon name={s.icon} size={20} />
                  </span>
                  <h3>{s.title}</h3>
                  <p>{s.body}</p>
                </div>
                {i < STEPS.length - 1 && (
                  <span className="step__arrow" aria-hidden="true">
                    <Icon name="arrow" size={18} />
                  </span>
                )}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ---------- Recognition vocabulary ---------- */}
      <section className="section" id="library">
        <div className="wrap">
          <SectionHeading
            eyebrow="Recognition vocabulary"
            title="Twenty-six letters, spelled and spoken"
            subtitle="The trained model recognises the static ASL manual alphabet. J and Z involve motion, so they are marked as motion letters. Whole-hand phrases use transparent geometric rules."
          />

          <div className="home-alphabet reveal" aria-label="ASL fingerspelling letters">
            {ASL_ALPHABET.map((item) => (
              <span key={item.letter} className={`home-alphabet__chip ${item.motion ? 'is-motion' : ''}`} title={item.description}>
                {item.letter}
              </span>
            ))}
          </div>

          <div className="scroll-x gesture-strip reveal">
            {ACTIVE_POSES.map((g) => (
              <article key={g.id} className={`card card-pad gesture-card accent-${g.accent}`}>
                <div className="gesture-card__art">
                  <HandCanvas gesture={g} size={104} showJoints={false} />
                </div>
                <h3 className="gesture-card__name">{g.name}</h3>
                <span className="gesture-card__aka">{g.aka}</span>
                <ul className="gesture-card__phrases">
                  <li>Recognised output: “{ACTIVE_POSE_OUTPUTS[g.id]}”</li>
                </ul>
              </article>
            ))}
          </div>

          <div className="center-action reveal">
            <Link to="/recognition" className="btn btn-ghost">
              Open the live recogniser
              <Icon name="arrow" size={16} />
            </Link>
          </div>
        </div>
      </section>

      {/* ---------- CTA ---------- */}
      <section className="section-tight">
        <div className="wrap">
          <div className="cta card reveal">
            <div className="cta__glow" aria-hidden="true" />
            <div className="cta__copy">
              <span className="pill pill-cyan">
                <span className="dot" style={{ color: 'var(--cyan)' }} />
                Ready when you are
              </span>
              <h2>Turn on your camera and say it with your hands</h2>
              <p>
                Fingerspell a word or sign a whole-hand phrase in Live Recognition, then read or speak
                the result. Camera frames and landmarks stay in this browser; optional speech features
                follow your browser or operating-system provider’s privacy behaviour.
              </p>
              <div className="cta__actions">
                <Link to="/recognition" className="btn btn-primary">
                  <Icon name="camera" size={16} />
                  Launch Live Recognition
                </Link>
                <Link to="/speech" className="btn btn-ghost">
                  Try Text-to-Speech
                </Link>
              </div>
            </div>
            <div className="cta__art" aria-hidden="true">
              <HandCanvas gesture={GESTURES[4]} size={190} />
            </div>
          </div>
        </div>
      </section>
    </div>
  )
}
