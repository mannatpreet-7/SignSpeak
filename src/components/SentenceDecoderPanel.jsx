import Icon from './Icon.jsx'
import './SentenceDecoderPanel.css'

/**
 * Live view of a continuously signed sentence: the words decoded so far, the
 * word currently being spelled, dictionary suggestions, and the controls that
 * segment, correct and speak the result.
 */
export default function SentenceDecoderPanel({
  words,
  letters,
  sentenceText,
  suggestions,
  autocorrect,
  onSpace,
  onBackspace,
  onFinish,
  onClear,
  onApplySuggestion,
  onToggleAutocorrect,
  onSpeak,
  speaking = false,
  voiceAvailable = true,
}) {
  const hasContent = Boolean(sentenceText)
  return (
    <section className="decoder card card-pad" aria-labelledby="decoder-heading">
      <div className="decoder__top">
        <div>
          <span className="label">Decoded sentence</span>
          <h3 id="decoder-heading">Live sentence</h3>
        </div>
        <label className="decoder__auto">
          <input type="checkbox" checked={autocorrect} onChange={onToggleAutocorrect} />
          <span>Dictionary correction</span>
        </label>
      </div>

      <p className={`decoder__text ${hasContent ? 'has-text' : ''}`} aria-live="polite" aria-atomic="true">
        {words.map((entry) => (
          <span key={entry.id} className={`decoder__word ${entry.correctedFrom ? 'is-corrected' : ''}`} title={entry.correctedFrom ? `Corrected from “${entry.correctedFrom}”` : undefined}>
            {entry.text}{' '}
          </span>
        ))}
        {letters && <span className="decoder__pending">{letters}</span>}
        {!hasContent && <span className="decoder__empty">Start signing and the decoded sentence appears here…</span>}
      </p>

      {suggestions.length > 0 && (
        <div className="decoder__suggestions" aria-label="Word suggestions">
          <span className="decoder__suggestions-label">Did you mean</span>
          {suggestions.map((item) => (
            <button key={item.word} type="button" className="decoder__chip" onClick={() => onApplySuggestion(item.word)}>
              {item.word}
            </button>
          ))}
        </div>
      )}

      <div className="decoder__controls">
        <button type="button" className="btn btn-ghost btn-sm" onClick={onBackspace} disabled={!hasContent}>
          <Icon name="close" size={14} /> Backspace
        </button>
        <button type="button" className="btn btn-ghost btn-sm" onClick={onClear} disabled={!hasContent}>
          Clear
        </button>
        <button type="button" className="btn btn-ghost btn-sm" onClick={onSpace} disabled={!letters}>
          <Icon name="grid" size={14} /> End word
        </button>
        <button type="button" className="btn btn-ghost btn-sm" onClick={onSpeak} disabled={!voiceAvailable || !hasContent}>
          <Icon name={speaking ? 'stop' : 'sound'} size={14} /> {speaking ? 'Stop' : 'Speak'}
        </button>
        <button type="button" className="btn btn-primary btn-sm" onClick={onFinish} disabled={!hasContent}>
          <Icon name="check" size={14} /> Finish &amp; speak
        </button>
      </div>

      <p className="decoder__hint">
        <Icon name="hand" size={13} /> Drop your hand briefly to end a word, or pause longer to finish the sentence automatically.
      </p>
    </section>
  )
}
