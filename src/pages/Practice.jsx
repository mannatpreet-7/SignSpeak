import { Link } from 'react-router-dom'
import HandCanvas from '../components/HandCanvas.jsx'
import Icon from '../components/Icon.jsx'
import { GESTURES } from '../data/gestures.js'
import { ASL_ALPHABET } from '../data/aslAlphabet.js'
import './Practice.css'

const SIGN_IDS = ['hello', 'yes', 'peace', 'point', 'fist']
const SIGNS = GESTURES.filter((gesture) => SIGN_IDS.includes(gesture.id))

export default function Practice() {
  return (
    <div className="page practice-page">
      <div className="wrap wrap-wide">
        <header className="pixel-page-heading">
          <span className="eyebrow"><span className="pixel-status-mark" /> Practice · ASL fingerspelling</span>
          <h1>Practise the <span>manual alphabet</span></h1>
          <p className="lead">
            Review the 26 handshapes the recogniser knows. Shape a letter in front of the camera and
            hold it steady — Live Recognition names it, describes it, and spells it into a word.
          </p>
        </header>

        <div className="practice-note" role="note">
          <Icon name="shield" size={18} />
          <p>
            Descriptions follow the American manual alphabet. The model recognises static handshapes,
            not grammar or motion, so J and Z are shown with their movement noted. Practice is
            self-guided; no progress is stored.
          </p>
        </div>

        <section className="practice-alphabet" aria-label="ASL fingerspelling letters">
          {ASL_ALPHABET.map((item) => (
            <article className="pixel-card practice-letter" key={item.letter}>
              <div className="practice-letter__head">
                <span className="practice-letter__glyph">{item.letter}</span>
                {item.motion && <span className="practice-letter__motion">Motion</span>}
              </div>
              <p>{item.description}</p>
            </article>
          ))}
        </section>

        <section className="practice-signs">
          <div className="practice-signs__head">
            <div>
              <span className="label">Whole-hand signs</span>
              <h2>Phrase signs you can also try</h2>
            </div>
            <span className="pill">{SIGNS.length} signs · geometry rules</span>
          </div>
          <div className="practice-signs__grid">
            {SIGNS.map((gesture) => (
              <article className="pixel-card practice-card" key={gesture.id}>
                <div className="practice-card__art"><HandCanvas gesture={gesture} size={132} showJoints={false} /></div>
                <h3>{gesture.name}</h3>
                <p className="practice-card__phrase">{gesture.aka} · <strong>{gesture.phrases[0]}</strong></p>
                <span className="practice-card__status">{gesture.description}</span>
              </article>
            ))}
          </div>
        </section>

        <section className="practice-next pixel-card">
          <div>
            <span className="eyebrow">Ready to try?</span>
            <h2>Camera practice, at your pace</h2>
            <p>
              Camera use starts only when you choose, and the model runs locally in your browser.
              Live Recognition includes a practice challenge that asks for a random letter.
            </p>
          </div>
          <Link className="btn btn-primary" to="/recognition"><Icon name="communicate" size={17} /> Open Live Recognition</Link>
        </section>
      </div>
    </div>
  )
}
