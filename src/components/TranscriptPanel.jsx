import { useEffect, useRef } from 'react'
import './TranscriptPanel.css'

const TIME_FMT = new Intl.DateTimeFormat(undefined, {
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
})

export default function TranscriptPanel({ entries, onSpeak, onClear, speakingId }) {
  const listRef = useRef(null)

  useEffect(() => {
    if (listRef.current) {
      listRef.current.scrollTop = listRef.current.scrollHeight
    }
  }, [entries])

  return (
    <div className="card card-pad transcript">
      <div className="transcript__head">
        <div>
          <span className="label">Live transcript</span>
          <h3 className="transcript__title">
            {entries.length} {entries.length === 1 ? 'entry' : 'entries'}
          </h3>
        </div>
        {entries.length > 0 && (
          <button type="button" className="btn btn-ghost btn-sm" onClick={onClear}>
            Clear
          </button>
        )}
      </div>

      <div className="transcript__list" ref={listRef} aria-live="polite">
        {entries.length === 0 ? (
          <div className="transcript__empty">
            <span className="transcript__emptyicon">✋</span>
            <p>Recognised phrases will appear here in real time.</p>
            <span>Start a session and sign to begin.</span>
          </div>
        ) : (
          entries.map((e) => (
            <article key={e.id} className="trow">
              <span className="trow__time">{TIME_FMT.format(new Date(e.at))}</span>
              <div className="trow__main">
                <div className="trow__top">
                  <span className="trow__gesture">
                    {e.gesture?.emoji} {e.gesture?.name}
                  </span>
                  <span className="trow__conf">{e.manual ? 'Manual phrase' : e.matchQuality === 'clear' ? 'Clear pose match' : 'Not scored'}</span>
                </div>
                <p className="trow__text">{e.text}</p>
              </div>
              <button
                type="button"
                className={`trow__play ${speakingId === e.id ? 'is-speaking' : ''}`}
                onClick={() => onSpeak(e)}
                aria-label={`Speak: ${e.text}`}
              >
                <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                  <path d="M8 5.6 18 12 8 18.4V5.6Z" />
                </svg>
              </button>
            </article>
          ))
        )}
      </div>
    </div>
  )
}
