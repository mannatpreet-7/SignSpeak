import Icon from './Icon.jsx'
import './SentencePanel.css'

export default function SentencePanel({ text, onClear }) {
  return (
    <section className="sentence-panel card card-pad" aria-labelledby="sentence-heading">
      <div className="sentence-panel__top">
        <div>
          <span className="label">Your message</span>
          <h3 id="sentence-heading">Sentence builder</h3>
        </div>
        <button type="button" className="btn btn-ghost btn-sm" onClick={onClear} disabled={!text}>
          <Icon name="close" size={14} />
          Clear Text
        </button>
      </div>
      <p className={`sentence-panel__text ${text ? 'has-text' : ''}`} aria-live="polite" aria-atomic="true">
        {text || 'Your recognised signs will come together here.'}
      </p>
      <div className="sentence-panel__foot">
        <span><span className="dot" /> Added from your hand gestures</span>
        <span>{text.length} characters</span>
      </div>
    </section>
  )
}
