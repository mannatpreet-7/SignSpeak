import HandCanvas from './HandCanvas.jsx'
import './DetectedCard.css'

const FEEDBACK = {
  'camera-off': {
    title: 'Camera off',
    detail: 'Start the camera to look for a hand.',
    quality: 'Not scored',
  },
  paused: {
    title: 'Camera paused',
    detail: 'Resume the camera to continue recognition.',
    quality: 'Not scored',
  },
  loading: {
    title: 'Loading hand tracker',
    detail: 'The local MediaPipe hand tracker is starting.',
    quality: 'Not scored',
  },
  looking: {
    title: 'Looking for hand',
    detail: 'Place one hand inside the camera frame.',
    quality: 'No pose score yet',
  },
  'hand-detected': {
    title: 'Hand detected',
    detail: 'Try one of the five supported poses.',
    quality: 'No pose match yet',
  },
  recognizing: {
    title: 'Recognising',
    detail: 'Keep your pose steady while the match is checked across frames.',
    quality: 'Checking stability',
  },
  'low-confidence': {
    title: 'Ambiguous pose',
    detail: 'No result accepted. Adjust your hand and hold the pose steady.',
    quality: 'Low rule margin',
  },
  recognized: {
    title: 'Gesture recognised',
    detail: 'Stable pose accepted.',
    quality: 'Clear geometric match',
  },
}

export default function DetectedCard({ detection, status: fallbackStatus = 'looking', speaking = false }) {
  const status = ['camera-off', 'paused', 'loading'].includes(fallbackStatus)
    ? fallbackStatus
    : detection?.status || fallbackStatus
  const feedback = FEEDBACK[status] || FEEDBACK.looking
  const recognized = status === 'recognized'
  const gesture = recognized ? detection?.gesture : null
  const phrase = recognized ? detection?.phrase : null

  return (
    <div className={`detected card card-pad detected--${status}`}>
      <div className="detected__head">
        <div>
          <span className="label">Recognition feedback</span>
          <h3 className="detected__name">{recognized && gesture ? gesture.name : feedback.title}</h3>
          <p className="detected__aka">{feedback.detail}</p>
        </div>
        <div
          className={`detected__quality detected__quality--${status}`}
          role="status"
          aria-live="polite"
          title="Rule-based angle margin, not a probability score"
        >
          <span className="detected__quality-dot" />
          {speaking && recognized ? 'Speaking' : feedback.quality}
        </div>
      </div>

      <div className="detected__body">
        <div className="detected__art">
          {gesture ? (
            <HandCanvas gesture={gesture} size={120} showJoints={false} />
          ) : (
            <div className="detected__placeholder" aria-hidden="true">
              <span /><span /><span />
            </div>
          )}
        </div>

        <div className="detected__phrase">
          <span className="label">{recognized ? speaking ? 'Speaking now' : 'Accepted phrase' : 'No definite result'}</span>
          <p className="detected__quote" aria-live="polite">
            {phrase ? `“${phrase}”` : status === 'low-confidence' ? 'Adjust and try again' : '—'}
          </p>
          <span className="detected__hint">
            {recognized
              ? 'A clear match against the five-pose geometry rules · not a probability or ISL translation score.'
              : 'Uncertain poses are not added to the sentence or sent to the Voice Agent.'}
          </span>
        </div>
      </div>
    </div>
  )
}
