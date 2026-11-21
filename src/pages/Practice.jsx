import { Link } from 'react-router-dom'
import HandCanvas from '../components/HandCanvas.jsx'
import Icon from '../components/Icon.jsx'
import { GESTURES } from '../data/gestures.js'

const OUTPUTS = { hello: 'Hello', yes: 'Yes', fist: 'I need help', peace: 'Peace', point: 'I need this' }
const SUPPORTED = GESTURES.filter((gesture) => Object.hasOwn(OUTPUTS, gesture.id))

export default function Practice() {
  return (
    <div className="page practice-page">
      <div className="wrap wrap-wide">
        <header className="pixel-page-heading">
          <span className="eyebrow"><span className="pixel-status-mark" /> Practice · five demo poses</span>
          <h1>Practice the <span>basics</span></h1>
          <p className="lead">Review the small set of hand-pose examples used by the current camera prototype. Choose a pose, hold it in view, and check the text result in Live Communication.</p>
        </header>
        <div className="practice-note" role="note">
          <Icon name="shield" size={18} />
          <p>These are generic geometric hand-pose mappings, not verified ISL signs. Practice is self-guided; no progress or accuracy score is stored.</p>
        </div>
        <section className="practice-grid" aria-label="Current prototype pose examples">
          {SUPPORTED.map((gesture, index) => (
            <article className="pixel-card practice-card" key={gesture.id}>
              <div className="practice-card__art"><HandCanvas gesture={gesture} size={148} showJoints={false} /></div>
              <span className="practice-card__number">POSE {String(index + 1).padStart(2, '0')}</span>
              <h2>{gesture.name}</h2>
              <p className="practice-card__phrase">Current prototype output: <strong>{OUTPUTS[gesture.id]}</strong></p>
              <span className="practice-card__status">Unverified as an ISL sign</span>
            </article>
          ))}
        </section>
        <section className="practice-next pixel-card">
          <div><span className="eyebrow">Ready to try?</span><h2>Camera practice, at your pace</h2><p>Camera use starts only when you choose. The hand tracker runs locally in this browser; uncertain poses are not added to your message.</p></div>
          <Link className="btn btn-primary" to="/recognition"><Icon name="communicate" size={17} /> Open Live Communication</Link>
        </section>
      </div>
    </div>
  )
}
