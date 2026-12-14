import { Link } from 'react-router-dom'
import Hero from '../components/Hero.jsx'
import SectionHeading from '../components/SectionHeading.jsx'
import Icon from '../components/Icon.jsx'
import HandCanvas from '../components/HandCanvas.jsx'
import TiltCard from '../components/TiltCard.jsx'
import Magnetic from '../components/Magnetic.jsx'
import GestureLab from '../components/GestureLab.jsx'
import { FEATURES, STEPS, STATS } from '../data/features.js'
import { GESTURES } from '../data/gestures.js'
import { ASL_ALPHABET } from '../data/aslAlphabet.js'
import { useParallax } from '../hooks/useScroll.js'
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

const BENTO = [
  { ...FEATURES[0], span: 'span-3' },
  { ...FEATURES[1], span: 'span-3' },
  { ...FEATURES[2], span: 'span-2' },
  { ...FEATURES[3], span: 'span-2' },
  { ...FEATURES[4], span: 'span-2' },
  { ...FEATURES[5], span: 'span-3' },
  { ...FEATURES[6], span: 'span-3' },
]

const MARQUEE = [
  'ASL fingerspelling',
  'On-device recognition',
  '21 landmarks',
  'Browser voice',
  'Privacy-first',
  'Sentence decoding',
  'Whole-hand signs',
]

export default function Home() {
  useReveal()
  const drift = useParallax(0.06)

  return (
    <div className="page home">
      <Hero />

      {/* ---------- Kinetic marquee ---------- */}
      <div className="marquee" aria-hidden="true">
        <div className="marquee__track">
          {[...MARQUEE, ...MARQUEE].map((word, i) => (
            <span key={`${word}-${i}`} className="marquee__item">
              {word}
              <span className="marquee__sep">✳</span>
            </span>
          ))}
        </div>
      </div>

      {/* ---------- Stats band ---------- */}
      <section className="stats-band">
        <div className="wrap">
          <div className="stats-grid reveal">
            {STATS.map((s) => (
              <div key={s.label} className="stat">
                <span className="stat__value">{s.value}</span>
                <span className="stat__label">{s.label}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ---------- Bento features ---------- */}
      <section className="section" id="features">
        <div className="wrap">
          <SectionHeading
            eyebrow="Capabilities"
            title="A working recogniser, made understandable"
            subtitle="Fingerspell the ASL alphabet with an on-device model, express whole-hand phrases, and speak the result. Every recognised shape is described in plain language."
          />

          <div className="bento">
            {BENTO.map((f, i) => (
              <TiltCard key={f.id} className={`bento__item card ${f.span} accent-${f.accent}`}>
                <span className="bento__index">{String(i + 1).padStart(2, '0')}</span>
                <span className="bento__icon">
                  <Icon name={f.icon} size={22} />
                </span>
                <h3>{f.title}</h3>
                <p>{f.body}</p>
              </TiltCard>
            ))}
          </div>
        </div>
      </section>

      {/* ---------- Gesture lab ---------- */}
      <section className="section section-lab" id="lab">
        <div className="wrap">
          <SectionHeading
            eyebrow="Interactive lab"
            title="Watch a gesture become a word — and a voice"
            subtitle="Rotate the hand, switch poses, and hear the meaning spoken aloud. This is a guided preview of the same gesture → text → speech idea that Live Recognition runs on your camera feed."
          />
          <div className="reveal">
            <GestureLab />
          </div>
        </div>
      </section>

      {/* ---------- Story / pipeline ---------- */}
      <section className="section story" id="how">
        <span className="story__glyph" ref={drift} aria-hidden="true">shape</span>
        <div className="wrap story__grid">
          <div className="story__intro">
            <span className="eyebrow">The pipeline</span>
            <h2>Four steps from gesture to voice</h2>
            <p>
              A short, inspectable pipeline. Recognition speed and quality vary by device,
              lighting, framing and hand visibility.
            </p>
            <div className="story__legend">
              <span><Icon name="lock" size={15} /> Local by default</span>
              <span><Icon name="cpu" size={15} /> No server round-trip</span>
            </div>
          </div>

          <ol className="story__steps">
            {STEPS.map((s) => (
              <li key={s.n} className="story__step reveal">
                <span className="story__n">{s.n}</span>
                <div className="story__body">
                  <span className="story__icon"><Icon name={s.icon} size={19} /></span>
                  <h3>{s.title}</h3>
                  <p>{s.body}</p>
                </div>
              </li>
            ))}
          </ol>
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
              <span
                key={item.letter}
                className={`home-alphabet__chip ${item.motion ? 'is-motion' : ''}`}
                title={item.description}
              >
                {item.letter}
              </span>
            ))}
          </div>

          <div className="scroll-x gesture-strip reveal">
            {ACTIVE_POSES.map((g) => (
              <TiltCard key={g.id} className={`gesture-card card accent-${g.accent}`}>
                <div className="gesture-card__art">
                  <HandCanvas gesture={g} size={104} showJoints={false} />
                </div>
                <h3 className="gesture-card__name">{g.name}</h3>
                <span className="gesture-card__aka">{g.aka}</span>
                <ul className="gesture-card__phrases">
                  <li>Meaning: “{ACTIVE_POSE_OUTPUTS[g.id]}”</li>
                </ul>
              </TiltCard>
            ))}
          </div>

          <div className="center-action reveal">
            <Magnetic>
              <Link to="/recognition" className="btn btn-ghost">
                Open the live recogniser
                <Icon name="arrow" size={16} />
              </Link>
            </Magnetic>
          </div>
        </div>
      </section>

      {/* ---------- CTA ---------- */}
      <section className="section-tight">
        <div className="wrap">
          <div className="cta reveal">
            <div className="cta__glow" aria-hidden="true" />
            <div className="cta__copy">
              <span className="pill pill-cyan">
                <span className="dot" style={{ color: 'var(--blue)' }} />
                Ready when you are
              </span>
              <h2>Turn on your camera and say it with your hands</h2>
              <p>
                Fingerspell a word or sign a whole-hand phrase in Live Recognition, then read or
                speak the result. Camera frames and landmarks stay in this browser; optional speech
                features follow your browser or operating system provider’s privacy behaviour.
              </p>
              <div className="cta__actions">
                <Magnetic>
                  <Link to="/recognition" className="btn btn-primary">
                    <Icon name="camera" size={16} />
                    Launch Live Recognition
                  </Link>
                </Magnetic>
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