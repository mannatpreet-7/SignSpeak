import { useMemo, useState } from 'react'
import { PHRASE_CATEGORIES } from '../data/gestures.js'
import './QuickPhrases.css'

export default function QuickPhrases({ onPick }) {
  const [active, setActive] = useState(PHRASE_CATEGORIES[0].id)
  const category = useMemo(
    () => PHRASE_CATEGORIES.find((c) => c.id === active) || PHRASE_CATEGORIES[0],
    [active]
  )

  return (
    <div className="card card-pad quick">
      <div className="quick__head">
        <span className="label">Quick phrases</span>
        <p className="quick__hint">Tap any phrase to add it to the transcript and speak it aloud.</p>
      </div>

      <div className="quick__tabs" role="tablist" aria-label="Phrase categories">
        {PHRASE_CATEGORIES.map((c) => (
          <button
            key={c.id}
            type="button"
            role="tab"
            aria-selected={active === c.id}
            className={`quick__tab ${active === c.id ? 'is-active' : ''}`}
            onClick={() => setActive(c.id)}
          >
            <span aria-hidden="true">{c.icon}</span>
            {c.title}
          </button>
        ))}
      </div>

      <div className="quick__grid">
        {category.phrases.map((p) => (
          <button key={p} type="button" className="quick__phrase" onClick={() => onPick(p)}>
            {p}
          </button>
        ))}
      </div>
    </div>
  )
}
