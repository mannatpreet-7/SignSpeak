import { Link } from 'react-router-dom'
import SectionHeading from '../components/SectionHeading.jsx'
import Icon from '../components/Icon.jsx'
import HandCanvas from '../components/HandCanvas.jsx'
import { TECH_STACK } from '../data/features.js'
import { GESTURES } from '../data/gestures.js'
import useReveal from '../hooks/useReveal.js'
import './About.css'

const VALUES = [
  {
    icon: 'heart',
    title: 'Dignity first',
    body: 'Asking for help should never require a phone, a caregiver or an awkward wait. SignSpeak puts the words back in the hands of the person who needs them.',
  },
  {
    icon: 'shield',
    title: 'Privacy without compromise',
    body: 'Camera video and landmarks are processed in the browser and are not sent to a SignSpeak server. Dynamic recordings are saved locally only when you choose; exported files are under your control. Browser speech recognition has separate provider privacy behavior.'
  },
  {
    icon: 'layers',
    title: 'Transparent by design',
    body: 'The current recognizer is a small, inspectable set of geometric rules rather than a claimed trained neural model. Its five active pose labels and limitations are shown in the product.'
  },
]

const ROADMAP = [
  {
    phase: 'Current · Prototype',
    title: 'Local communication loop',
    items: ['Five fixed geometric pose rules', 'Browser text-to-speech', 'Typed, dictated, and gesture phrases in one session conversation'],
    state: 'done',
  },
  {
    phase: 'Current · Data collection',
    title: 'Dynamic Gesture Studio',
    items: ['Record timestamped hand landmarks', 'User-entered, unverified labels', 'Local IndexedDB and JSON backup'],
    state: 'done',
  },
  {
    phase: 'Next · Validation first',
    title: 'Reliability and evidence',
    items: ['Test recognition against held-out samples', 'Improve lifecycle and accessibility coverage', 'Only add gestures after evaluation'],
    state: 'next',
  },
]

const ACCESS_FEATURES = [
  'Skip link and visible keyboard focus styling',
  'Reduced-motion overrides in shared styles',
  'Accessible labels on key camera and speech controls',
  'Responsive layouts for the main workflows',
  'Typed messages remain available without speech recognition',
  'Accessibility coverage still needs user testing and audit',
]

export default function About() {
  useReveal()

  return (
    <div className="page about">
      {/* ---------- Hero ---------- */}
      <section className="about__hero">
        <div className="wrap wrap-wide about__heroinner">
          <div className="about__herocopy">
            <span className="pill pill-cyan about__eyebrow">
              <span className="dot" style={{ color: 'var(--cyan)' }} />
              About SignSpeak
            </span>
            <h1 className="about__title">
              Technology that <span className="gradient-text">listens</span> before it speaks
            </h1>
            <p className="lead">
              SignSpeak is a prototype exploring how a small set of visible hand poses, typed
              messages, and browser speech tools can support a short communication exchange.
              It focuses on a transparent, local camera pipeline and keeps its recognition and
              accessibility limitations explicit.
            </p>
            <div className="about__herobuttons">
              <Link to="/recognition" className="btn btn-primary">
                <Icon name="camera" size={16} />
                Try the recognition view
              </Link>
              <Link to="/speech" className="btn btn-ghost">
                <Icon name="wave" size={16} />
                Hear the speech engine
              </Link>
            </div>
          </div>
          <div className="about__heroart" aria-hidden="true">
            <div className="about__orb" />
            <HandCanvas gesture={GESTURES[8]} size={250} />
          </div>
        </div>
      </section>

      {/* ---------- Mission ---------- */}
      <section className="section">
        <div className="wrap">
          <SectionHeading
            eyebrow="Why we build"
            title="Communication is a right, not a feature"
            subtitle="SignSpeak is an assistive communication tool built around a simple principle: the person who needs to speak should never be the last to be heard."
          />

          <div className="grid grid-3">
            {VALUES.map((v) => (
              <article key={v.title} className="card card-pad card-hover reveal about__value">
                <span className="about__valueicon">
                  <Icon name={v.icon} size={21} />
                </span>
                <h3>{v.title}</h3>
                <p>{v.body}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* ---------- Story ---------- */}
      <section className="section section-tight">
        <div className="wrap">
          <div className="split split-wide about__story">
            <div className="reveal">
              <span className="label">Our story</span>
              <h2>A small communication loop, built to be inspected</h2>
              <p>
                SignSpeak explores a practical communication loop: turn a small set of visible
                hand poses into text, let someone review the words, then use a browser voice if
                they want them spoken aloud. Typed messages remain available when camera or voice
                features are unavailable.
              </p>
              <p>
                This is a prototype, not a substitute for an interpreter or a complete sign-language
                system. Its camera and landmark path runs in the browser; optional speech recognition
                follows the browser provider’s own processing and privacy behavior.
              </p>
              <div className="about__quote">
                <Icon name="spark" size={18} />
                <p>
                  “Accessibility is not a feature we add. It is a standard we hold ourselves to,
                  starting with the people who use this most.”
                </p>
              </div>
            </div>

            <div className="card card-pad reveal about__statcard">
              <span className="label">Project at a glance</span>
              <ul className="about__stats">
                <li>
                  <strong>5</strong>
                  <span>Fixed geometric pose rules currently accepted</span>
                </li>
                <li>
                  <strong>21</strong>
                  <span>Hand landmarks from the local tracker</span>
                </li>
                <li>
                  <strong>0</strong>
                  <span>Paid API dependencies in the app</span>
                </li>
                <li>
                  <strong>Local</strong>
                  <span>Camera frames and landmarks stay in the browser</span>
                </li>
              </ul>
              <div className="about__statcardfoot">
                <Icon name="lock" size={14} />
                Camera frames and landmarks are processed locally; speech providers are separate.
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ---------- Tech stack ---------- */}
      <section className="section">
        <div className="wrap">
          <SectionHeading
            eyebrow="Under the hood"
            title="A browser-first technical stack"
            subtitle="React and Vite host a local MediaPipe camera path plus browser-provided speech APIs. Third-party notices are kept with their assets; this project has no declared license file yet."
          />

          <div className="grid grid-3 reveal">
            {TECH_STACK.map((t) => (
              <div key={t.name} className={`card card-pad tech tone-${t.tone}`}>
                <span className="tech__dot" />
                <div>
                  <strong>{t.name}</strong>
                  <span>{t.role}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ---------- Accessibility ---------- */}
      <section className="section section-tight">
        <div className="wrap">
          <div className="split about__access">
            <div className="card card-pad reveal">
              <span className="label">Accessibility foundations</span>
              <h2>Designed for practical access, still to be tested</h2>
              <p className="about__accesslead">
                The app has keyboard, motion, labeling, and responsive-design foundations. They do
                not replace testing with Deaf and disabled people or an independent accessibility audit.
              </p>
              <ul className="about__checklist">
                {ACCESS_FEATURES.map((f) => (
                  <li key={f}>
                    <Icon name="check" size={15} />
                    {f}
                  </li>
                ))}
              </ul>
            </div>

            <div className="card card-pad reveal about__roadmap">
              <span className="label">Roadmap</span>
              <h2>Where SignSpeak goes next</h2>
              <ol className="about__phases">
                {ROADMAP.map((p) => (
                  <li key={p.phase} className={`phase phase--${p.state}`}>
                    <span className="phase__marker" aria-hidden="true" />
                    <div>
                      <span className="phase__name">{p.phase}</span>
                      <strong>{p.title}</strong>
                      <ul>
                        {p.items.map((i) => (
                          <li key={i}>{i}</li>
                        ))}
                      </ul>
                    </div>
                  </li>
                ))}
              </ol>
            </div>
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
                Prototype · limitations disclosed
              </span>
              <h2>Help us validate the gesture engine</h2>
              <p>
                The next step is careful testing with varied hands, camera conditions, and held-out
                samples before changing the five current pose rules or adding more labels.
              </p>
              <div className="cta__actions">
                <Link to="/recognition" className="btn btn-primary">
                  <Icon name="play" size={16} />
                  Open the app
                </Link>
                <Link to="/" className="btn btn-ghost">
                  Back to dashboard
                </Link>
              </div>
            </div>
            <div className="cta__art" aria-hidden="true">
              <HandCanvas gesture={GESTURES[2]} size={180} />
            </div>
          </div>
        </div>
      </section>
    </div>
  )
}
