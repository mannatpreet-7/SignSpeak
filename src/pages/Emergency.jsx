import { useState } from 'react'
import Icon from '../components/Icon.jsx'
import Notice from '../components/Notice.jsx'
import useSpeechSynthesis from '../hooks/useSpeechSynthesis.js'
import './Emergency.css'

const PHRASES = [
  { id: 'medical', text: 'I need medical assistance.', icon: 'heart' },
  { id: 'ambulance', text: 'Please call an ambulance.', icon: 'camera' },
  { id: 'pain', text: 'I am experiencing pain.', icon: 'bolt' },
  { id: 'water', text: 'I need water.', icon: 'wave' },
  { id: 'family', text: 'Please contact my family.', icon: 'message' },
  { id: 'immediate', text: 'I need immediate help.', icon: 'spark' },
]

function copyWithFallback(text) {
  if (navigator.clipboard?.writeText && window.isSecureContext) return navigator.clipboard.writeText(text)
  const field = document.createElement('textarea')
  field.value = text
  field.setAttribute('readonly', '')
  field.style.position = 'fixed'
  field.style.opacity = '0'
  document.body.appendChild(field)
  field.select()
  const copied = document.execCommand('copy')
  field.remove()
  return copied ? Promise.resolve() : Promise.reject(new Error('Clipboard access is unavailable in this browser.'))
}

export default function Emergency() {
  const [selected, setSelected] = useState(null)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const { supported, speak, cancel, speaking, error: speechError } = useSpeechSynthesis()

  const selectPhrase = (phrase) => {
    setSelected(phrase)
    setMessage('')
    setError('')
  }

  const copyPhrase = async () => {
    if (!selected) return
    setError('')
    try {
      await copyWithFallback(selected.text)
      setMessage('Phrase copied. You can paste it into another app or message.')
    } catch (copyError) {
      setError(copyError.message || 'Could not copy this phrase.')
    }
  }

  const sharePhrase = async () => {
    if (!selected) return
    setError('')
    if (!navigator.share) {
      try {
        await copyWithFallback(selected.text)
        setMessage('System sharing is unavailable; the phrase was copied instead.')
      } catch (copyError) {
        setError(copyError.message || 'Sharing and clipboard access are unavailable. You can still read the phrase on screen.')
      }
      return
    }
    try {
      await navigator.share({ title: 'SignSpeak emergency message', text: selected.text })
      setMessage('Your device opened its share sheet. SignSpeak has not contacted emergency services.')
    } catch (shareError) {
      if (shareError?.name === 'AbortError') return
      setError(shareError.message || 'Could not open the system share sheet. Try Copy phrase.')
    }
  }

  const speakPhrase = () => {
    if (!selected || !supported) return
    if (speaking) cancel()
    else speak(selected.text)
  }

  return (
    <div className="page emergency">
      <div className="wrap wrap-wide emergency__inner">
        <header className="emergency__header">
          <span className="pill emergency__badge"><span className="emergency__dot" />Emergency messages</span>
          <h1>Quick phrases for an urgent moment</h1>
          <p className="lead">Choose a prepared message to show someone, read aloud with your browser voice, or copy/share from your device.</p>
        </header>

        <Notice tone="warn" icon="shield">
          <p><strong>Important:</strong> SignSpeak only displays, speaks, copies, or shares your selected phrase. It does not call an ambulance, contact family, or notify emergency services. If you can, contact local emergency services directly.</p>
        </Notice>

        <section className="emergency__grid" aria-label="Emergency phrase choices">
          {PHRASES.map((phrase) => (
            <button
              key={phrase.id}
              type="button"
              className={`emergency__choice ${selected?.id === phrase.id ? 'is-selected' : ''}`}
              aria-pressed={selected?.id === phrase.id}
              onClick={() => selectPhrase(phrase)}
            >
              <span className="emergency__choice-icon"><Icon name={phrase.icon} size={22} /></span>
              <span>{phrase.text}</span>
            </button>
          ))}
        </section>

        <section className="emergency__output card card-pad" aria-labelledby="emergency-output-title">
          <div className="emergency__output-copy">
            <span className="label" id="emergency-output-title">Selected message</span>
            <p className="emergency__phrase" aria-live="polite" aria-atomic="true">
              {selected?.text || 'Select a phrase above to prepare a message.'}
            </p>
            {(message || error || speechError) && (
              <p className={error || speechError ? 'emergency__feedback is-error' : 'emergency__feedback'} role={error || speechError ? 'alert' : 'status'}>
                {error || speechError || message}
              </p>
            )}
          </div>
          <div className="emergency__actions">
            <button type="button" className="btn btn-primary" onClick={speakPhrase} disabled={!selected || !supported}>
              <Icon name={speaking ? 'stop' : 'wave'} size={16} />{speaking ? 'Stop speaking' : 'Speak phrase'}
            </button>
            <button type="button" className="btn btn-ghost" onClick={copyPhrase} disabled={!selected}>
              <Icon name="layers" size={16} />Copy phrase
            </button>
            <button type="button" className="btn btn-ghost" onClick={sharePhrase} disabled={!selected}>
              <Icon name="send" size={16} />Share…
            </button>
          </div>
          {!supported && <p className="emergency__note">Speech output is unavailable in this browser; the message can still be displayed, copied, and shared.</p>}
        </section>

        <p className="emergency__privacy"><Icon name="lock" size={14} />No SignSpeak server or AI service is used by these prepared messages. Browser voice and sharing use your device’s built-in features.</p>
      </div>
    </div>
  )
}
