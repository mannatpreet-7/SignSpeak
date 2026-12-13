import { useEffect } from 'react'
import HandCanvas from './HandCanvas.jsx'
import Icon from './Icon.jsx'
import './Viewport.css'
import './RecognitionTracking.css'

export default function Viewport({
  stream,
  demoGesture,
  mode = 'letters',
  running,
  paused,
  mirror,
  onToggleMirror,
  onStart,
  onPause,
  onStop,
  fps,
  videoRef,
  canvasRef,
  detection,
  trackingLoading,
}) {
  useEffect(() => {
    if (!videoRef.current || !stream) return
    videoRef.current.srcObject = stream
    const playPromise = videoRef.current.play()
    if (playPromise?.catch) playPromise.catch(() => {})
  }, [stream, videoRef])

  const letters = mode === 'letters' || mode === 'sentences'
  const status = !running
    ? 'Camera off'
    : paused
      ? 'Camera paused'
      : trackingLoading
        ? 'Loading hand model'
        : detection?.status === 'hand-detected'
          ? 'Hand detected'
          : detection?.status === 'recognizing'
            ? 'Recognising'
            : detection?.status === 'recognized'
              ? 'Sign recognised'
              : detection?.status === 'low-confidence'
                ? 'Ambiguous pose'
                : 'Looking for hand'
  const feedbackHint = detection?.status === 'low-confidence'
    ? 'Not sure yet · adjust your hand and hold steady'
    : detection?.status === 'recognizing'
      ? 'Reading the sign · keep it steady'
      : detection?.status === 'recognized'
        ? 'Sign recognised'
        : detection?.status === 'hand-detected'
          ? (mode === 'sentences'
            ? 'Hand detected · sign letters or a word'
            : letters ? 'Hand detected · shape a letter and hold' : 'Hand detected · try a whole-hand sign')
          : 'Place one hand in the frame'

  return (
    <div className="viewport card">
      <div className="viewport__bar">
        <span className={`pill ${running && !paused ? 'pill-mint' : 'pill-blue'}`}>
          <span className={`dot ${running && !paused ? 'dot-live' : ''}`} />
          {status}
        </span>
        <div className="viewport__bar-right">
          <span className="viewport__fps">{running && !paused ? fps : 0} FPS</span>
          <button
            type="button"
            className={`viewport__mirror ${mirror ? 'is-on' : ''}`}
            onClick={onToggleMirror}
            aria-label="Toggle mirrored preview"
            aria-pressed={mirror}
          >
            <Icon name="access" size={14} />
            Mirror
          </button>
        </div>
      </div>

      <div className={`viewport__stage ${mirror ? 'is-mirrored' : ''} ${paused ? 'is-paused' : ''} ${running && !paused && !trackingLoading ? 'is-scanning' : ''} ${detection?.status === 'recognized' ? 'is-recognized' : ''}`}>
        <video ref={videoRef} className="viewport__video" playsInline muted autoPlay />
        <canvas ref={canvasRef} className="viewport__landmarks" aria-hidden="true" />

        {!stream && (
          <div className="viewport__mock">
            <div className="viewport__mesh" aria-hidden="true" />
            {demoGesture
              ? <HandCanvas gesture={demoGesture} size={230} className="viewport__hand" />
              : <div className="viewport__mock-letters" aria-hidden="true"><span>A</span><span>B</span><span>C</span></div>}
            <div className="viewport__mockbadge">
              <Icon name="camera" size={13} />
              Camera preview · ready when you are
            </div>
          </div>
        )}

        {paused && <div className="viewport__paused">Camera paused</div>}
        {running && !paused && trackingLoading && (
          <div className="viewport__loading"><span className="viewport__spinner" /> Loading hand tracker…</div>
        )}
        {running && !paused && !trackingLoading && (
          <div className={`viewport__target-hint ${detection?.status === 'low-confidence' ? 'is-low' : ''} ${detection?.status === 'recognized' ? 'is-recognized' : ''}`}>
            {feedbackHint}
          </div>
        )}

        <div className="viewport__frame" aria-hidden="true">
          <span className="viewport__corner viewport__corner--tl" />
          <span className="viewport__corner viewport__corner--tr" />
          <span className="viewport__corner viewport__corner--bl" />
          <span className="viewport__corner viewport__corner--br" />
        </div>

        <div className="viewport__hud">
          <span className="viewport__huditem">
            <span className={`dot ${detection ? 'dot-live' : ''}`} style={{ color: detection ? 'var(--mint)' : '#a6abc5' }} />
            {detection?.handPresent ? '1 hand tracked' : 'No hand detected'}
          </span>
          <span className="viewport__huditem">21 landmarks</span>
          <span className="viewport__huditem">MediaPipe Hands</span>
        </div>
      </div>

      <div className="viewport__controls">
        <div className="viewport__control-actions">
          {!running ? (
            <button type="button" className="btn btn-primary" onClick={onStart}>
              <Icon name="camera" size={15} />
              Start Camera
            </button>
          ) : (
            <>
              <button type="button" className="btn btn-ghost" onClick={onPause}>
                <span className="viewport__pause-icon" aria-hidden="true">{paused ? '▶' : 'Ⅱ'}</span>
                {paused ? 'Resume Camera' : 'Pause Camera'}
              </button>
              <button type="button" className="btn btn-ghost viewport__stop" onClick={onStop}>
                <Icon name="stop" size={15} />
                Stop Camera
              </button>
            </>
          )}
        </div>
        <span className="viewport__tip">
          <Icon name="lock" size={13} />
          Video stays on this device
        </span>
      </div>
    </div>
  )
}
