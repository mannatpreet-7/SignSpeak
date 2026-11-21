import { useCallback, useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import Icon from '../components/Icon.jsx'
import Notice from '../components/Notice.jsx'
import useSpeechSynthesis from '../hooks/useSpeechSynthesis.js'
import useSpeechRecognition from '../hooks/useSpeechRecognition.js'
import { useConversation } from '../context/ConversationContext.jsx'
import './Communication.css'

const TIME_FMT = new Intl.DateTimeFormat(undefined, { hour: '2-digit', minute: '2-digit' })
const LANGUAGES = [
  { value: 'en-IN', label: 'English (India)' },
  { value: 'hi-IN', label: 'Hindi (India)' },
  { value: 'en-US', label: 'English (United States)' },
]

function sourceLabel(source) {
  if (source === 'gesture') return 'Gesture'
  if (source === 'speech') return 'Dictated'
  return 'Typed'
}

export default function Communication() {
  const [draft, setDraft] = useState('')
  const [sender, setSender] = useState('other')
  const [speakingId, setSpeakingId] = useState(null)
  const [voiceConsent, setVoiceConsent] = useState(false)
  const [speechLanguage, setSpeechLanguage] = useState('en-IN')
  const messagesRef = useRef(null)
  const { messages, addMessage, clearMessages } = useConversation()
  const { supported: synthesisSupported, speak, cancel } = useSpeechSynthesis()

  const handleFinalTranscript = useCallback((text) => {
    addMessage({ text, sender: 'you', source: 'speech' })
  }, [addMessage])
  const {
    supported: recognitionSupported,
    listening,
    interimTranscript,
    error: recognitionError,
    start: startRecognition,
    stop: stopRecognition,
  } = useSpeechRecognition({ language: speechLanguage, onFinalTranscript: handleFinalTranscript })

  useEffect(() => {
    const list = messagesRef.current
    if (!list) return
    const behavior = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth'
    list.scrollTo({ top: list.scrollHeight, behavior })
  }, [messages, interimTranscript])

  useEffect(() => {
    if (!voiceConsent && listening) stopRecognition()
  }, [voiceConsent, listening, stopRecognition])

  const sendMessage = useCallback(() => {
    const text = draft.trim()
    if (!text) return
    addMessage({ text, sender, source: 'typed' })
    setDraft('')
  }, [addMessage, draft, sender])

  const speakMessage = useCallback((message) => {
    if (!synthesisSupported) return
    if (speakingId === message.id) {
      cancel()
      setSpeakingId(null)
      return
    }
    setSpeakingId(message.id)
    const started = speak(message.text, {
      onEnd: () => setSpeakingId((current) => current === message.id ? null : current),
    })
    if (!started) setSpeakingId(null)
  }, [cancel, speak, speakingId, synthesisSupported])

  const clearConversation = useCallback(() => {
    cancel()
    stopRecognition()
    setSpeakingId(null)
    setDraft('')
    clearMessages()
  }, [cancel, clearMessages, stopRecognition])

  const handleComposerKeyDown = (event) => {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault()
      sendMessage()
    }
  }

  const toggleRecognition = () => {
    if (listening) stopRecognition()
    else if (voiceConsent) startRecognition()
  }

  return (
    <div className="page communication">
      <div className="wrap wrap-wide">
        <header className="communication__header">
          <div>
            <span className="pill pill-cyan communication__eyebrow">
              <span className="dot" style={{ color: 'var(--cyan)' }} />
              Two-way communication
            </span>
            <h1 className="communication__title">
              Make room for <span className="gradient-text">every voice.</span>
            </h1>
            <p className="lead communication__lead">
              Build one shared conversation with typed messages, dictated speech, or phrases accepted
              by the gesture recognizer. Read messages on screen or speak them aloud.
            </p>
          </div>
          <div className="communication__privacy">
            <Icon name="lock" size={15} />
            <span>Conversation stays in this tab</span>
          </div>
        </header>

        {!synthesisSupported && (
          <Notice tone="warn" icon="wave">
            <p>Speech output is unavailable in this browser. Messages remain readable and typed or dictated input still works where supported.</p>
          </Notice>
        )}
        {!recognitionSupported && (
          <Notice tone="warn" icon="mic">
            <p>This browser does not expose speech recognition. You can still type messages, use gesture phrases, and use speech output if available.</p>
          </Notice>
        )}

        <section className="conversation card" aria-label="Two-way conversation">
          <div className="conversation__head">
            <div className="conversation__identity">
              <span className="conversation__avatar"><Icon name="message" size={19} /></span>
              <div>
                <h2>Conversation</h2>
                <span>{messages.length ? `${messages.length} ${messages.length === 1 ? 'message' : 'messages'} · this session` : 'A quiet space to talk'}</span>
              </div>
            </div>
            <button
              type="button"
              className="btn btn-ghost btn-sm conversation__clear"
              onClick={clearConversation}
              disabled={!messages.length && !draft && !listening}
            >
              <Icon name="close" size={14} />
              Clear conversation
            </button>
          </div>

          <div ref={messagesRef} className="conversation__messages" aria-live="polite" aria-relevant="additions text">
            {messages.length === 0 && !interimTranscript ? (
              <div className="conversation__empty">
                <span className="conversation__empty-icon"><Icon name="wave" size={23} /></span>
                <strong>Your conversation starts here</strong>
                <p>Type a message, dictate a phrase, or try a supported pose in Live Recognition. Messages remain available as you move between these pages.</p>
                <Link to="/recognition" className="conversation__recognition-link">Open Live Recognition</Link>
              </div>
            ) : (
              <>
                {messages.map((message) => (
                  <article key={message.id} className={`chat-message chat-message--${message.sender}`}>
                    <div className="chat-message__meta">
                      <span className="chat-message__sender">{message.sender === 'other' ? 'Other person' : 'You'} · {sourceLabel(message.source)}</span>
                      <time dateTime={new Date(message.at).toISOString()}>{TIME_FMT.format(new Date(message.at))}</time>
                    </div>
                    <div className="chat-message__bubble">
                      <p>{message.text}</p>
                      <button
                        type="button"
                        className={`chat-message__speak ${speakingId === message.id ? 'is-speaking' : ''}`}
                        onClick={() => speakMessage(message)}
                        disabled={!synthesisSupported}
                        aria-label={`${speakingId === message.id ? 'Stop speaking' : 'Speak'} message from ${message.sender === 'other' ? 'the other person' : 'you'}`}
                      >
                        <Icon name={speakingId === message.id ? 'stop' : 'sound'} size={15} />
                        {speakingId === message.id ? 'Stop' : 'Speak'}
                      </button>
                    </div>
                  </article>
                ))}
                {interimTranscript && (
                  <div className="conversation__interim" role="status" aria-live="polite">
                    <span>Listening · draft</span><p>{interimTranscript}</p>
                  </div>
                )}
              </>
            )}
          </div>

          <section className="conversation__speech" aria-labelledby="speech-input-heading">
            <div className="conversation__speech-head">
              <div>
                <span className="label">Speech input</span>
                <h3 id="speech-input-heading">Dictate a message</h3>
              </div>
              <span className={`conversation__mic-status ${listening ? 'is-listening' : ''}`} role="status">
                <span />{listening ? 'Microphone active' : 'Microphone off'}
              </span>
            </div>
            <p className="conversation__speech-disclosure">
              Speech recognition is supplied by your browser and may send audio to its recognition provider. SignSpeak does not save raw audio. Review your browser’s privacy settings and enable the microphone only if you are comfortable.
            </p>
            <label className="conversation__consent">
              <input type="checkbox" checked={voiceConsent} onChange={(event) => setVoiceConsent(event.target.checked)} />
              <span>I understand browser speech recognition may process audio outside this device.</span>
            </label>
            <div className="conversation__speech-controls">
              <label className="conversation__language">
                <span>Recognition language</span>
                <select value={speechLanguage} onChange={(event) => setSpeechLanguage(event.target.value)} disabled={listening || !recognitionSupported}>
                  {LANGUAGES.map((language) => <option key={language.value} value={language.value}>{language.label}</option>)}
                </select>
              </label>
              <button
                type="button"
                className={`btn ${listening ? 'btn-ghost' : 'btn-primary'}`}
                onClick={toggleRecognition}
                disabled={!recognitionSupported || (!listening && !voiceConsent)}
                aria-pressed={listening}
              >
                <Icon name={listening ? 'stop' : 'mic'} size={16} />
                {listening ? 'Stop listening' : 'Start listening'}
              </button>
            </div>
            {recognitionError && <p className="conversation__speech-error" role="alert">{recognitionError}</p>}
            <p className="conversation__speech-note">Final recognised phrases are added as “You · Dictated”. Use typed messages if recognition is unavailable.</p>
          </section>

          <form className="conversation__composer" onSubmit={(event) => { event.preventDefault(); sendMessage() }}>
            <div className="conversation__composer-meta">
              <fieldset className="speaker-switch">
                <legend>Typing as</legend>
                <button type="button" className={sender === 'you' ? 'is-selected' : ''} onClick={() => setSender('you')} aria-pressed={sender === 'you'}>You</button>
                <button type="button" className={sender === 'other' ? 'is-selected' : ''} onClick={() => setSender('other')} aria-pressed={sender === 'other'}>Other person</button>
              </fieldset>
              <span className="conversation__enter-hint">Enter to send · Shift + Enter for a new line</span>
            </div>
            <div className="conversation__input-row">
              <label className="sr-only" htmlFor="conversation-message">Type a message</label>
              <textarea
                id="conversation-message"
                value={draft}
                onChange={(event) => setDraft(event.target.value)}
                onKeyDown={handleComposerKeyDown}
                placeholder={sender === 'other' ? 'Type a reply from the other person…' : 'Type your message…'}
                rows={2}
                maxLength={1000}
              />
              <button type="submit" className="btn btn-primary conversation__send" disabled={!draft.trim()}>
                <Icon name="send" size={16} />Send
              </button>
            </div>
            <div className="conversation__composer-foot">
              <span>Messages stay in this tab and are cleared when the page reloads.</span>
              <span>{draft.length}/1000</span>
            </div>
          </form>
        </section>
      </div>
    </div>
  )
}
