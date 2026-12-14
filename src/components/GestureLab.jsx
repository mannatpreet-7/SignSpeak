import { useEffect, useState } from 'react'
import Icon from './Icon.jsx'
import HandStage from './HandStage.jsx'
import { SIGN_LIBRARY } from '../data/signLibrary.js'
import useSpeechSynthesis from '../hooks/useSpeechSynthesis.js'
import './GestureLab.css'

// Every entry here is a documented sign with a matching illustrated pose.
const LAB_GESTURES = SIGN_LIBRARY.filter((sign) => sign.gesture)

function useTypewriter(text, speed = 55) {
  const [out, setOut] = useState(text)
  useEffect(() => {
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      setOut(text)
      return undefined
    }
    setOut('')
    let i = 0
    const timer = setInterval(() => {
      i += 1
      setOut(text.slice(0, i))
      if (i >= text.length) clearInterval(timer)
    }, speed)
    return () => clearInterval(timer)
  }, [text, speed])
  return out
}

export default function GestureLab() {
  const [activeId, setActiveId] = useState(LAB_GESTURES[0]?.id)
  const [note, setNote] = useState([])
  const active = LAB_GESTURES.find((g) => g.id === activeId) || LAB_GESTURES[0]
  const meaning = active.word
  const typed = useTypewriter(meaning)
  const { supported, speak, speaking, error } = useSpeechSynthesis()

  const addToNote = () => {
    setNote((prev) => (prev[prev.length - 1] === meaning ? prev : [...prev, meaning]).slice(-6))
  }

  return (
    <div className="lab">
      <div className="lab__stage">
        <HandStage gesture={active.gesture} label="Interactive gesture lab" hint="Drag to rotate · tap a pose" />
      </div>

      <div className="lab__panel">
        <div className="lab__flows">
          <span className="lab__flow"><Icon name="hand" size={15} /> Gesture</span>
          <span className="lab__arrow" aria-hidden="true">→</span>
          <span className="lab__flow"><Icon name="message" size={15} /> Text</span>
          <span className="lab__arrow" aria-hidden="true">→</span>
          <span className="lab__flow"><Icon name="wave" size={15} /> Speech</span>
        </div>

        <div className="lab__word" aria-live="polite">
          <span className="lab__word-label">This sign carries the meaning</span>
          <strong>{typed || '\u00a0'}<span className="lab__caret" aria-hidden="true" /></strong>
        </div>

        <div className="lab__pose-grid" role="group" aria-label="Choose a gesture pose">
          {LAB_GESTURES.map((g) => (
            <button
              key={g.id}
              type="button"
              className={`lab__pose ${g.id === active.id ? 'is-active' : ''}`}
              onClick={() => setActiveId(g.id)}
              aria-pressed={g.id === active.id}
            >
              <span className="lab__pose-name">{g.name}</span>
              <span className="lab__pose-aka">{g.aka}</span>
            </button>
          ))}
        </div>

        <div className="lab__actions">
          <button type="button" className="btn btn-primary btn-sm" onClick={() => speak(meaning)} disabled={!supported}>
            <Icon name="sound" size={16} />
            {speaking ? 'Speaking…' : 'Speak it'}
          </button>
          <button type="button" className="btn btn-ghost btn-sm" onClick={addToNote}>
            <Icon name="send" size={15} />
            Add to note
          </button>
          {!supported && <span className="lab__note-hint">Speech is unavailable in this browser.</span>}
          {error && supported && <span className="lab__note-hint">{error}</span>}
        </div>

        <div className="lab__note" aria-live="polite">
          <span className="lab__note-label">Your note</span>
          {note.length === 0 ? (
            <span className="lab__note-empty">Add a few signs to build a phrase here.</span>
          ) : (
            <p className="lab__note-text">{note.join(' · ')}</p>
          )}
        </div>

        <p className="lab__disclaimer">
          Pose previews are illustrative drawings, not live predictions. The trained model and the
          geometric sign rules power Live Recognition — open it to see what is actually detected.
        </p>
      </div>
    </div>
  )
}