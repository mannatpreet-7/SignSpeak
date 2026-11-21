import Icon from './Icon.jsx'
import RangeControl from './RangeControl.jsx'
import './VoiceAgentPanel.css'

export default function VoiceAgentPanel({
  supported,
  enabled,
  speaking,
  speakingId,
  speakingPhrase,
  queuedCount,
  voiceError,
  voices,
  voiceURI,
  onVoiceChange,
  volume,
  onVolumeChange,
  rate,
  onRateChange,
  lastPhrase,
  onReplay,
}) {
  const status = !supported
    ? 'Speech synthesis unavailable'
    : speaking
      ? 'Speaking now'
      : speakingId
        ? 'Preparing voice…'
        : enabled
          ? queuedCount > 0 ? `${queuedCount} phrase${queuedCount === 1 ? '' : 's'} queued` : 'Voice agent ready'
          : 'Voice is off · text stays on'

  return (
    <section className={`voice-agent card card-pad ${speaking ? 'is-speaking' : ''}`} aria-labelledby="voice-agent-title">
      <div className="voice-agent__head">
        <div className="voice-agent__titlewrap">
          <span className={`voice-agent__mark ${speaking ? 'is-speaking' : ''}`} aria-hidden="true">
            <Icon name="sound" size={19} />
          </span>
          <div>
            <span className="label">Speech output</span>
            <h3 id="voice-agent-title">Voice agent</h3>
          </div>
        </div>
        <span className={`voice-agent__status ${speaking ? 'is-speaking' : ''}`} role="status" aria-live="polite">
          <span className="voice-agent__status-dot" />
          {status}
        </span>
      </div>

      <p className="voice-agent__description">
        {speaking && speakingId
          ? `Reading “${speakingPhrase || 'your message'}” aloud.`
          : enabled
            ? 'Recognised gestures are spoken in order. Your text is always saved to the sentence below.'
            : 'Gesture text and your sentence continue to update while voice is off.'}
      </p>

      {supported ? (
        <>
          <div className="voice-agent__voice-row">
            <label htmlFor="voice-agent-voice">Voice</label>
            <select
              id="voice-agent-voice"
              value={voiceURI}
              onChange={(event) => onVoiceChange(event.target.value)}
              aria-label="Speech voice"
            >
              <option value="">System default</option>
              {voices.map((voice) => (
                <option key={voice.voiceURI} value={voice.voiceURI}>
                  {voice.name} · {voice.lang}{voice.localService ? ' · on device' : ''}
                </option>
              ))}
            </select>
          </div>

          <div className="voice-agent__ranges">
            <RangeControl
              label="Speed"
              value={rate}
              min={0.7}
              max={1.4}
              step={0.05}
              onChange={onRateChange}
              format={(value) => `${value.toFixed(2)}×`}
            />
            <RangeControl
              label="Volume"
              value={volume}
              min={0}
              max={1}
              step={0.05}
              onChange={onVolumeChange}
              format={(value) => `${Math.round(value * 100)}%`}
            />
          </div>

          {voiceError && <p className="voice-agent__error" role="alert">{voiceError}</p>}

          <div className="voice-agent__footer">
            <span className="voice-agent__privacy"><Icon name="lock" size={13} /> Voice runs in your browser</span>
            <button type="button" className="btn btn-ghost btn-sm" onClick={onReplay} disabled={!lastPhrase}>
              <Icon name="play" size={14} />
              Replay last phrase
            </button>
          </div>
        </>
      ) : (
        <p className="voice-agent__unsupported" role="alert">
          This browser does not provide SpeechSynthesis. Recognised text and sentence building still work; try a browser with speech synthesis enabled.
        </p>
      )}
    </section>
  )
}
