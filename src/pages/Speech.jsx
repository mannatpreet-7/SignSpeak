import { useCallback, useEffect, useMemo, useState } from 'react'
import Waveform from '../components/Waveform.jsx'
import RangeControl from '../components/RangeControl.jsx'
import Notice from '../components/Notice.jsx'
import Icon from '../components/Icon.jsx'
import useSpeechSynthesis from '../hooks/useSpeechSynthesis.js'
import { PHRASE_CATEGORIES } from '../data/gestures.js'
import './Speech.css'

const STORAGE_KEY = 'signspeak.tts.settings'

const DEFAULTS = {
  text: 'Hello! This is SignSpeak speaking. Type anything below and press speak to hear it aloud.',
  rate: 1,
  pitch: 1,
  volume: 1,
  voiceURI: '',
}

export default function Speech() {
  const [text, setText] = useState(DEFAULTS.text)
  const [rate, setRate] = useState(DEFAULTS.rate)
  const [pitch, setPitch] = useState(DEFAULTS.pitch)
  const [volume, setVolume] = useState(DEFAULTS.volume)
  const [voiceURI, setVoiceURI] = useState(DEFAULTS.voiceURI)
  const [history, setHistory] = useState([])

  const { supported, voices, speak, cancel, speaking, paused, pause } = useSpeechSynthesis()

  /* ---------- Persist settings ---------- */
  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null')
      if (saved) {
        if (typeof saved.text === 'string') setText(saved.text)
        if (typeof saved.rate === 'number') setRate(saved.rate)
        if (typeof saved.pitch === 'number') setPitch(saved.pitch)
        if (typeof saved.volume === 'number') setVolume(saved.volume)
        if (typeof saved.voiceURI === 'string') setVoiceURI(saved.voiceURI)
      }
    } catch {
      /* ignore malformed storage */
    }
  }, [])

  useEffect(() => {
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({ text, rate, pitch, volume, voiceURI })
      )
    } catch {
      /* storage unavailable */
    }
  }, [text, rate, pitch, volume, voiceURI])

  /* ---------- Keyboard shortcut: Ctrl/Cmd + Enter ---------- */
  const handleSpeak = useCallback(() => {
    if (!text.trim() || !supported) return
    speak(text.trim(), { rate, pitch, volume, voiceURI })
    setHistory((h) =>
      [{ id: `h${Date.now()}`, text: text.trim(), at: Date.now() }, ...h].slice(0, 8)
    )
  }, [text, supported, speak, rate, pitch, volume, voiceURI])

  useEffect(() => {
    const onKey = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
        e.preventDefault()
        handleSpeak()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [handleSpeak])

  const groupedVoices = useMemo(() => {
    const byLang = new Map()
    voices.forEach((v) => {
      const key = v.lang || 'en'
      if (!byLang.has(key)) byLang.set(key, [])
      byLang.get(key).push(v)
    })
    return Array.from(byLang.entries()).sort((a, b) => a[0].localeCompare(b[0]))
  }, [voices])

  const wordCount = useMemo(() => text.trim().split(/\s+/).filter(Boolean).length, [text])
  const charCount = text.length
  const estimatedSeconds = useMemo(
    () => Math.max(0, Math.round((wordCount / 150) * 60 * rate * 10) / 10),
    [wordCount, rate]
  )

  return (
    <div className="page speech">
      <div className="wrap wrap-wide">
        <header className="speech__header">
          <div>
            <span className="pill pill-cyan speech__eyebrow">
              <span className="dot" style={{ color: 'var(--cyan)' }} />
              Text-to-Speech
            </span>
            <h1 className="speech__title">
              Give your words a <span className="gradient-text">voice</span>
            </h1>
            <p className="lead speech__lead">
            Type or paste a message and request speech from the browser’s Web Speech API. Voice
            availability and whether a voice uses local or provider-backed processing depend on
            your browser and operating system.
            </p>
          </div>
          <div className="speech__badges">
            <span className="pill">
              <Icon name="globe" size={14} />
              {voices.length || '—'} voices
            </span>
            <span className="pill">
              <Icon name="lock" size={14} />
              Browser speech API
            </span>
          </div>
        </header>

        {!supported && (
          <Notice tone="warn" icon="wave">
            <p>
              This browser does not expose the Web Speech API. Try a browser that supports speech
              synthesis, or continue using the text editor without audio.
            </p>
          </Notice>
        )}
        {supported && (
          <Notice>
            <p>
              <strong>Browser-provided voice.</strong> SignSpeak sends text to the browser speech
              API, not to a SignSpeak server. The browser or operating system may use a local or
              provider-backed voice; check its privacy settings if this matters for your message.
            </p>
          </Notice>
        )}

        <div className="speech__grid">
          {/* ---------- Editor ---------- */}
          <section className="card card-pad speech__editor">
            <div className="speech__editorhead">
              <span className="label">Your message</span>
              <span className="speech__count">
                {wordCount} words · {charCount} characters · ~{estimatedSeconds}s
              </span>
            </div>

            <textarea
              className="speech__textarea"
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="Type the message you would like spoken…"
              rows={7}
              aria-label="Text to speak"
            />

            <Waveform active={speaking} />

            <div className="speech__actions">
              {speaking ? (
                <>
                  <button type="button" className="btn btn-cyan" onClick={pause}>
                    <Icon name="wave" size={16} />
                    {paused ? 'Resume' : 'Pause'}
                  </button>
                  <button type="button" className="btn btn-ghost" onClick={cancel}>
                    <Icon name="stop" size={15} />
                    Stop
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={handleSpeak}
                  disabled={!text.trim() || !supported}
                >
                  <Icon name="play" size={16} />
                  Speak aloud
                </button>
              )}
              <button type="button" className="btn btn-ghost" onClick={() => setText('')}>
                Clear text
              </button>
              <span className="speech__shortcut">
                <kbd>Ctrl</kbd> + <kbd>Enter</kbd>
              </span>
            </div>
          </section>

          {/* ---------- Settings ---------- */}
          <aside className="speech__side">
            <section className="card card-pad">
              <span className="label">Voice settings</span>

              <div className="speech__selectwrap">
                <select
                  className="speech__select"
                  value={voiceURI}
                  onChange={(e) => setVoiceURI(e.target.value)}
                  aria-label="Select a voice"
                >
                  <option value="">System default voice</option>
                  {groupedVoices.map(([lang, list]) => (
                    <optgroup key={lang} label={lang}>
                      {list.map((v) => (
                        <option key={v.voiceURI} value={v.voiceURI}>
                          {v.name} — {v.lang}
                          {v.localService ? ' (offline)' : ''}
                        </option>
                      ))}
                    </optgroup>
                  ))}
                </select>
              </div>

              <div className="speech__ranges">
                <RangeControl
                  label="Speed"
                  value={rate}
                  min={0.5}
                  max={2}
                  step={0.05}
                  onChange={setRate}
                  format={(v) => `${v.toFixed(2)}×`}
                />
                <RangeControl
                  label="Pitch"
                  value={pitch}
                  min={0}
                  max={2}
                  step={0.05}
                  onChange={setPitch}
                  format={(v) => v.toFixed(2)}
                />
                <RangeControl
                  label="Volume"
                  value={volume}
                  min={0}
                  max={1}
                  step={0.05}
                  onChange={setVolume}
                  format={(v) => `${Math.round(v * 100)}%`}
                />
              </div>

              <div className="speech__presets">
                <span className="label">Presets</span>
                <div className="speech__presetrow">
                  {[
                    { label: 'Calm', rate: 0.85, pitch: 0.9 },
                    { label: 'Normal', rate: 1, pitch: 1 },
                    { label: 'Energetic', rate: 1.35, pitch: 1.15 },
                  ].map((p) => (
                    <button
                      key={p.label}
                      type="button"
                      className={`chip ${rate === p.rate && pitch === p.pitch ? 'active' : ''}`}
                      onClick={() => {
                        setRate(p.rate)
                        setPitch(p.pitch)
                      }}
                    >
                      {p.label}
                    </button>
                  ))}
                </div>
              </div>
            </section>

            <section className="card card-pad speech__history">
              <div className="speech__historyhead">
                <span className="label">Recently spoken</span>
                {history.length > 0 && (
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    onClick={() => setHistory([])}
                  >
                    Clear
                  </button>
                )}
              </div>
              {history.length === 0 ? (
                <p className="speech__empty">
                  Messages you speak will be listed here so you can replay them quickly.
                </p>
              ) : (
                <ul className="speech__hlist">
                  {history.map((h) => (
                    <li key={h.id}>
                      <button
                        type="button"
                        className="speech__hitem"
                        onClick={() => {
                          setText(h.text)
                          speak(h.text, { rate, pitch, volume, voiceURI })
                        }}
                      >
                        <Icon name="wave" size={14} />
                        <span>{h.text}</span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </aside>
        </div>

        {/* ---------- Phrase presets ---------- */}
        <section className="speech__library">
          <div className="speech__libraryhead">
            <div>
              <span className="label">Starter phrases</span>
              <h2 className="speech__librarytitle">One tap to speak a useful message</h2>
            </div>
          </div>
          <div className="grid grid-4">
            {PHRASE_CATEGORIES.map((cat) => (
              <article key={cat.id} className="card card-pad speech__cat">
                <div className="speech__cathead">
                  <span className="speech__caticon" aria-hidden="true">
                    {cat.icon}
                  </span>
                  <h3>{cat.title}</h3>
                </div>
                <ul className="speech__catlist">
                  {cat.phrases.map((p) => (
                    <li key={p}>
                      <button
                        type="button"
                        className="speech__catphrase"
                        onClick={() => {
                          setText(p)
                          speak(p, { rate, pitch, volume, voiceURI })
                        }}
                      >
                        {p}
                      </button>
                    </li>
                  ))}
                </ul>
              </article>
            ))}
          </div>
        </section>
      </div>
    </div>
  )
}
