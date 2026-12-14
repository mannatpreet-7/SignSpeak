import { useRef } from 'react'
import { Link } from 'react-router-dom'
import { motion, useScroll, useTransform } from 'motion/react'
import Hero from '../components/Hero.jsx'
import SectionHeading from '../components/SectionHeading.jsx'
import Icon from '../components/Icon.jsx'
import HandCanvas from '../components/HandCanvas.jsx'
import GestureLab from '../components/GestureLab.jsx'
import { FEATURES, STEPS, STATS } from '../data/features.js'
import { GESTURES } from '../data/gestures.js'
import { ASL_ALPHABET } from '../data/aslAlphabet.js'
import { SIGN_LIBRARY } from '../data/signLibrary.js'
import './Home.css'

const FEATURED = [FEATURES[0], FEATURES[1], FEATURES[2], FEATURES[3], FEATURES[4], FEATURES[5]]
const SPECIMENS = SIGN_LIBRARY.filter((sign) => sign.gesture)

const MARQUEE = [
  'ASL fingerspelling',
  'On-device recognition',
  '21 landmarks',
  'Browser voice',
  'Privacy-first',
  'Sentence decoding',
  'Whole-hand signs',
]

const STATEMENT = 'Every handshape becomes a word. Every pause becomes meaning. Nothing leaves your device.'

function ScrollWord({ children, progress, range }) {
  const opacity = useTransform(progress, range, [0.14, 1])
  return (
    <motion.span className="statement__word" style={{ opacity }}>
      {children}{' '}
    </motion.span>
  )
}

export default function Home() {
  const statementRef = useRef(null)
  const { scrollYProgress } = useScroll({
    target: statementRef,
    offset: ['start 0.85', 'end 0.35'],
  })
  const words = STATEMENT.split(' ')

  return (
    <div className="page home">
      <Hero />

      {/* ---------- Kinetic marquee ---------- */}
      <div className="marquee" aria-hidden="true">
        <div className="marquee__track">
          {[...MARQUEE, ...MARQUEE].map((word, i) => (
            <span key={`${word}-${i}`} className="marquee__item">
              {word}
              <span className="marquee__sep">✦</span>
            </span>
          ))}
        </div>
      </div>

      {/* ---------- Manifesto statement (scroll-driven) ---------- */}
      <section className="statement" ref={statementRef}>
        <div className="wrap">
          <p className="statement__text">
            {words.map((word, i) => (
              <ScrollWord
                key={`${word}-${i}`}
                progress={scrollYProgress}
                range={[i / words.length, (i + 1.4) / words.length]}
              >
                {word}
              </ScrollWord>
            ))}
          </p>

          <div className="stats-row">
            {STATS.map((s) => (
              <div key={s.label} className="stat">
                <span className="stat__value">{s.value}</span>
                <span className="stat__label">{s.label}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ---------- Capabilities (editorial rows) ---------- */}
      <section className="section caps" id="features">
        <div className="wrap caps__grid">
          <div className="caps__intro">
            <span className="overline">Capabilities</span>
            <h2>A working recogniser, made understandable</h2>
            <p>
              Fingerspell the ASL alphabet with an on-device model, express whole-hand phrases, and
              speak the result. Every recognised shape is described in plain language.
            </p>
            <Link to="/about" className="hero__textlink">How it works</Link>
          </div>

          <ol className="caps__list">
            {FEATURED.map((f, i) => (
              <motion.li
                key={f.id}
                className="caps__row"
                initial={{ opacity: 0, y: 22 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: '-60px' }}
                transition={{ duration: 0.6, delay: i * 0.05, ease: [0.16, 1, 0.3, 1] }}
              >
                <span className="caps__index">{String(i + 1).padStart(2, '0')}</span>
                <div className="caps__body">
                  <h3>
                    <span className="caps__icon"><Icon name={f.icon} size={16} /></span>
                    {f.title}
                  </h3>
                  <p>{f.body}</p>
                </div>
              </motion.li>
            ))}
          </ol>
        </div>
      </section>

      {/* ---------- Gesture lab ---------- */}
      <section className="section section-lab" id="lab">
        <div className="wrap">
          <SectionHeading
            eyebrow="Interactive lab"
            title="Watch a gesture become a word — and a voice"
            subtitle="Rotate the hand, switch poses, and hear the meaning spoken aloud. A guided preview of the gesture → text → speech idea that Live Recognition runs on your camera feed."
          />
          <GestureLab />
        </div>
      </section>

      {/* ---------- Pipeline (scroll-driven storytelling) ---------- */}
      <section className="section story" id="how">
        <div className="wrap story__grid">
          <div className="story__intro">
            <span className="overline">The pipeline</span>
            <h2>Four steps from gesture to voice</h2>
            <p>
              A short, inspectable pipeline. Recognition speed and quality vary by device, lighting,
              framing and hand visibility.
            </p>
            <div className="story__legend">
              <span><Icon name="lock" size={15} /> Local by default</span>
              <span><Icon name="cpu" size={15} /> No server round-trip</span>
            </div>
          </div>

          <ol className="story__steps">
            {STEPS.map((s, i) => (
              <motion.li
                key={s.n}
                className="story__step"
                initial={{ opacity: 0, x: 26 }}
                whileInView={{ opacity: 1, x: 0 }}
                viewport={{ once: true, margin: '-70px' }}
                transition={{ duration: 0.6, delay: i * 0.06, ease: [0.16, 1, 0.3, 1] }}
              >
                <span className="story__n">{s.n}</span>
                <div className="story__body">
                  <span className="story__icon"><Icon name={s.icon} size={18} /></span>
                  <h3>{s.title}</h3>
                  <p>{s.body}</p>
                </div>
              </motion.li>
            ))}
          </ol>
        </div>
      </section>

      {/* ---------- Vocabulary ---------- */}
      <section className="section" id="library">
        <div className="wrap">
          <SectionHeading
            eyebrow="Recognition vocabulary"
            title="Twenty-six letters, spelled and spoken"
            subtitle="The trained model recognises the static ASL manual alphabet. J and Z involve motion, so they are marked as motion letters. Whole-hand phrases use transparent geometric rules."
          />

          <div className="letter-grid" aria-label="ASL fingerspelling letters">
            {ASL_ALPHABET.map((item) => (
              <span
                key={item.letter}
                className={`letter-grid__cell ${item.motion ? 'is-motion' : ''}`}
                title={item.description}
              >
                {item.letter}
              </span>
            ))}
          </div>

          <div className="specimens">
            {SPECIMENS.map((g) => (
              <motion.article
                key={g.id}
                className="specimen"
                initial={{ opacity: 0, y: 18 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: '-40px' }}
                transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
              >
                <span className="specimen__art"><HandCanvas gesture={g.gesture} size={64} showJoints={false} /></span>
                <span className="specimen__meta">
                  <strong>{g.name}</strong>
                  <em>{g.aka}</em>
                </span>
                <span className="specimen__meaning">“{g.word}”</span>
              </motion.article>
            ))}
          </div>

          <div className="center-action">
            <Link to="/recognition" className="hero__textlink">
              Open the live recogniser
              <Icon name="arrow" size={16} />
            </Link>
          </div>
        </div>
      </section>

      {/* ---------- CTA ---------- */}
      <section className="section-tight">
        <div className="wrap">
          <div className="cta">
            <div className="cta__glow" aria-hidden="true" />
            <div className="cta__copy">
              <span className="pill pill-cyan">
                <span className="dot" />
                Ready when you are
              </span>
              <h2>Turn on your camera and say it with your hands</h2>
              <p>
                Fingerspell a word or sign a whole-hand phrase in Live Recognition, then read or
                speak the result. Camera frames and landmarks stay in this browser; optional speech
                features follow your browser or operating system provider’s privacy behaviour.
              </p>
              <div className="cta__actions">
                <Link to="/recognition" className="btn btn-primary">
                  Launch Live Recognition
                  <Icon name="arrow" size={16} />
                </Link>
                <Link to="/speech" className="btn btn-ghost">Try Text-to-Speech</Link>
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