import ConfidenceRing from './ConfidenceRing.jsx'
import HandCanvas from './HandCanvas.jsx'
import './SignResultCard.css'

const STATUS_COPY = {
  'camera-off': { title: 'Camera off', detail: 'Start the camera to recognise a hand.' },
  paused: { title: 'Camera paused', detail: 'Resume to continue recognising.' },
  loading: { title: 'Loading hand tracker', detail: 'The local MediaPipe hand tracker is starting.' },
  looking: { title: 'Looking for a hand', detail: 'Hold one hand clearly inside the frame.' },
  'hand-detected': { title: 'Hand in frame', detail: 'Shape a letter with your hand and hold it steady.' },
  recognizing: { title: 'Reading the sign', detail: 'Hold the shape steady while it is confirmed across frames.' },
  'low-confidence': { title: 'Not sure yet', detail: 'Adjust your hand and hold it steady for a moment.' },
  recognized: { title: 'Sign recognised', detail: 'Stable shape accepted.' },
}

export default function SignResultCard({ candidate, status, mode, speaking = false }) {
  const letter = candidate?.kind === 'letter' ? candidate : null
  const sign = candidate?.kind === 'sign' ? candidate : null
  const idle = !candidate || status === 'camera-off' || status === 'paused' || status === 'loading' ||
    status === 'looking' || status === 'hand-detected'

  if (idle && !letter && !sign) {
    const copy = STATUS_COPY[status] || STATUS_COPY.looking
    return (
      <div className={`result card card-pad result--idle result--${status}`}>
        <div className="result__head">
          <div>
            <span className="label">{mode === 'signs' ? 'Sign recognition' : 'Fingerspelling'}</span>
            <h3 className="result__title">{copy.title}</h3>
            <p className="result__sub">{copy.detail}</p>
          </div>
          <span className="result__badge result__badge--idle">{status === 'loading' ? 'Loading' : 'Waiting'}</span>
        </div>
        <div className="result__placeholder" aria-hidden="true">
          <span /><span /><span /><span /><span />
        </div>
      </div>
    )
  }

  if (sign) {
    const entry = sign.sign || sign.gesture || null
    const art = entry?.gesture || null
    const name = entry?.name || sign.phrase || 'Sign'
    const description = entry?.description
    const word = sign.phrase || entry?.word || ''
    return (
      <div className={`result card card-pad result--sign result--${status}`}>
        <div className="result__head">
          <div>
            <span className="label">Gesture result</span>
            <h3 className="result__title">{name}</h3>
            <p className="result__sub">{entry?.aka || (sign.letterOverlap ? 'Also an ASL letter shape' : 'Whole-hand sign')}</p>
          </div>
          <span className={`result__badge ${status === 'recognized' ? 'is-live' : ''}`} aria-live="polite">
            {speaking ? 'Speaking' : status === 'recognized' ? 'Recognised' : 'Reading…'}
          </span>
        </div>
        <div className="result__body">
          <div className="result__art">
            {art
              ? <HandCanvas gesture={art} size={132} showJoints={false} />
              : <span className="result__emoji" aria-hidden="true">{entry?.emoji || '🖐️'}</span>}
          </div>
          <div className="result__meta">
            <span className="label">Output</span>
            <p className="result__phrase" aria-live="polite">“{word}”</p>
            <p className="result__desc">{description}</p>
          </div>
        </div>
      </div>
    )
  }

  const confidencePct = Math.round((letter.confidence || 0) * 100)
  const committed = status === 'recognized'
  const info = letter.info
  return (
    <div className={`result card card-pad result--letter result--${status}`}>
      <div className="result__head">
        <div>
          <span className="label">Fingerspelling result</span>
          <h3 className="result__title">
            {committed ? `Letter ${letter.letter} added` : `Reading letter ${letter.letter}`}
          </h3>
          <p className="result__sub">
            {letter.quality === 'low' ? 'Similar to another letter — hold steady.' : 'Trained ASL model · 26 letters'}
          </p>
        </div>
        <span className={`result__badge ${committed ? 'is-live' : ''}`} aria-live="polite">
          {speaking ? 'Speaking' : committed ? 'Added' : 'Reading…'}
        </span>
      </div>

      <div className="result__body">
        <div className="result__hero">
          <div className="result__letter" aria-hidden="true">{letter.letter}</div>
          <ConfidenceRing value={confidencePct} size={96} label="confidence" />
        </div>

        <div className="result__meta">
          <div className="result__desc-head">
            <span className="label">How to shape it</span>
            {info?.motion && <span className="result__motion">Motion letter</span>}
          </div>
          <p className="result__desc">{info?.description || 'Letter shape recognised by the ASL model.'}</p>

          <span className="label result__alt-title">Runner-up guesses</span>
          <ul className="result__alts">
            {letter.alternatives.slice(1, 4).map((alt) => (
              <li key={alt.letter}>
                <span className="result__alt-letter">{alt.letter}</span>
                <span className="result__alt-bar"><i style={{ width: `${Math.round(alt.confidence * 100)}%` }} /></span>
                <span className="result__alt-pct">{Math.round(alt.confidence * 100)}%</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  )
}
