import Icon from './Icon.jsx'
import './TextBuilder.css'

/**
 * Fingerspelling text builder: letters accumulate into a word, words commit
 * into a sentence. All controls also work with keyboard/mouse, so the feature
 * is usable without the camera.
 */
export default function TextBuilder({
  word,
  sentence,
  onSpace,
  onBackspace,
  onClearWord,
  onClearAll,
  onSpeakWord,
  onSpeakSentence,
  speakingWord = false,
  speakingSentence = false,
  voiceAvailable = true,
}) {
  const hasWord = Boolean(word)
  const hasSentence = Boolean(sentence)
  return (
    <section className="builder card card-pad" aria-labelledby="builder-heading">
      <div className="builder__top">
        <div>
          <span className="label">Fingerspelled word</span>
          <h3 id="builder-heading">Spell it out</h3>
        </div>
        <div className="builder__word-controls">
          <button type="button" className="btn btn-ghost btn-sm" onClick={onBackspace} disabled={!hasWord}>
            <Icon name="close" size={14} /> Delete
          </button>
          <button type="button" className="btn btn-ghost btn-sm" onClick={onClearWord} disabled={!hasWord}>
            Clear
          </button>
          <button type="button" className="btn btn-primary btn-sm" onClick={onSpace}>
            <Icon name="arrow" size={14} /> Space
          </button>
        </div>
      </div>

      <p className={`builder__word ${hasWord ? 'has-text' : ''}`} aria-live="polite" aria-atomic="true">
        {hasWord ? word : <span className="builder__empty">Recognised letters appear here…</span>}
        <span className="builder__caret" aria-hidden="true" />
      </p>

      <div className="builder__sentence">
        <div className="builder__sentence-head">
          <span className="label">Message so far</span>
          <div className="builder__sentence-actions">
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={onSpeakSentence}
              disabled={!voiceAvailable || !hasSentence}
            >
              <Icon name={speakingSentence ? 'stop' : 'sound'} size={14} />
              {speakingSentence ? 'Stop' : 'Speak message'}
            </button>
            <button type="button" className="btn btn-ghost btn-sm" onClick={onClearAll} disabled={!hasSentence && !hasWord}>
              <Icon name="close" size={14} /> Clear all
            </button>
          </div>
        </div>
        <p className={`builder__sentence-text ${hasSentence ? 'has-text' : ''}`} aria-live="polite">
          {hasSentence ? sentence : 'Commit a word with Space to build a message.'}
        </p>
        <div className="builder__foot">
          <button type="button" className="builder__speak-word" onClick={onSpeakWord} disabled={!voiceAvailable || !hasWord}>
            <Icon name={speakingWord ? 'stop' : 'sound'} size={14} /> {speakingWord ? 'Stop word' : 'Speak this word'}
          </button>
          <span>{sentence.length} characters</span>
        </div>
      </div>
    </section>
  )
}
