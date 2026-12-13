import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import Viewport from '../components/Viewport.jsx'
import SignResultCard from '../components/SignResultCard.jsx'
import TextBuilder from '../components/TextBuilder.jsx'
import TranscriptPanel from '../components/TranscriptPanel.jsx'
import VoiceAgentPanel from '../components/VoiceAgentPanel.jsx'
import QuickPhrases from '../components/QuickPhrases.jsx'
import Notice from '../components/Notice.jsx'
import Icon from '../components/Icon.jsx'
import useMediaStream from '../hooks/useMediaStream.js'
import useHandTracking from '../hooks/useHandTracking.js'
import useSpeechSynthesis from '../hooks/useSpeechSynthesis.js'
import { GESTURES } from '../data/gestures.js'
import { ASL_ALPHABET } from '../data/aslAlphabet.js'
import { useConversation } from '../context/ConversationContext.jsx'
import './Recognition.css'

const SIGN_IDS = ['hello', 'yes', 'peace', 'point', 'fist']
const SIGN_GESTURES = GESTURES.filter((gesture) => SIGN_IDS.includes(gesture.id))

const MODES = [
  { id: 'letters', label: 'Finger-spelling', hint: 'ASL letters A–Z', icon: 'spark' },
  { id: 'signs', label: 'Common signs', hint: 'Whole-hand phrases', icon: 'hand' },
]

export default function Recognition() {
  const [mode, setMode] = useState('letters')
  const [running, setRunning] = useState(false)
  const [paused, setPaused] = useState(false)
  const [mirror, setMirror] = useState(true)
  const [voiceEnabled, setVoiceEnabled] = useState(true)
  const [word, setWord] = useState('')
  const [sentence, setSentence] = useState('')
  const [entries, setEntries] = useState([])
  const [targetLetter, setTargetLetter] = useState(null)
  const [targetHits, setTargetHits] = useState(0)
  const [speakingId, setSpeakingId] = useState(null)
  const [speakingPhrase, setSpeakingPhrase] = useState('')
  const [queuedCount, setQueuedCount] = useState(0)
  const [speechRate, setSpeechRate] = useState(1)
  const [speechVolume, setSpeechVolume] = useState(1)
  const [voiceURI, setVoiceURI] = useState('')

  const videoRef = useRef(null)
  const canvasRef = useRef(null)
  const entryCounter = useRef(0)
  const speechQueueRef = useRef([])
  const speechBusyRef = useRef(false)
  const activeSpeechIdRef = useRef(null)
  const speechSettingsRef = useRef({ rate: 1, volume: 1, voiceURI: '' })
  const startNextSpeechRef = useRef(null)
  const voiceEnabledRef = useRef(voiceEnabled)
  const targetLetterRef = useRef(null)

  const { stream, error: cameraError, start, stop } = useMediaStream()
  const { speak, cancel, supported, voices, speaking, error: speechError } = useSpeechSynthesis()
  const { addMessage } = useConversation()

  useEffect(() => { voiceEnabledRef.current = voiceEnabled }, [voiceEnabled])
  useEffect(() => {
    speechSettingsRef.current = { rate: speechRate, volume: speechVolume, voiceURI }
  }, [speechRate, speechVolume, voiceURI])

  const addEntry = useCallback((text, candidate) => {
    const entry = {
      id: `e${++entryCounter.current}`,
      at: Date.now(),
      text,
      gesture: candidate?.gesture || null,
      kind: candidate?.kind || 'manual',
      confidence: candidate?.confidence ?? null,
    }
    setEntries((previous) => [entry, ...previous].slice(0, 40))
    return entry
  }, [])

  // ---------------------------------------------------------------- speech
  const startNextSpeech = useCallback(() => {
    if (!supported || speechBusyRef.current) return
    const next = speechQueueRef.current.shift()
    setQueuedCount(speechQueueRef.current.length)
    if (!next) return

    speechBusyRef.current = true
    activeSpeechIdRef.current = next.id
    setSpeakingId(next.id)
    setSpeakingPhrase(next.text)
    const preferences = speechSettingsRef.current
    const started = speak(next.text, {
      rate: preferences.rate,
      volume: preferences.volume,
      voiceURI: preferences.voiceURI,
      onEnd: () => {
        if (activeSpeechIdRef.current !== next.id) return
        speechBusyRef.current = false
        activeSpeechIdRef.current = null
        setSpeakingId(null)
        setSpeakingPhrase('')
        window.setTimeout(() => startNextSpeechRef.current?.(), 0)
      },
    })

    if (!started && activeSpeechIdRef.current === next.id) {
      speechBusyRef.current = false
      activeSpeechIdRef.current = null
      setSpeakingId(null)
      setSpeakingPhrase('')
    }
  }, [speak, supported])

  useEffect(() => { startNextSpeechRef.current = startNextSpeech }, [startNextSpeech])

  const enqueueSpeech = useCallback((text, id) => {
    if (!supported || !text) return
    const speechId = id || `s-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`
    if (activeSpeechIdRef.current === speechId || speechQueueRef.current.some((item) => item.id === speechId)) return
    speechQueueRef.current.push({ id: speechId, text })
    setQueuedCount(speechQueueRef.current.length)
    startNextSpeechRef.current?.()
  }, [supported])

  const cancelVoiceQueue = useCallback(() => {
    speechQueueRef.current = []
    speechBusyRef.current = false
    activeSpeechIdRef.current = null
    setQueuedCount(0)
    setSpeakingId(null)
    setSpeakingPhrase('')
    cancel()
  }, [cancel])

  // ---------------------------------------------------------------- actions
  const commitText = useCallback((text, candidate) => {
    const clean = String(text || '').trim()
    if (!clean) return
    setSentence((previous) => (previous ? `${previous} ${clean}` : clean))
    addEntry(clean, candidate)
    addMessage({ text: clean, sender: 'you', source: 'gesture' })
  }, [addEntry, addMessage])

  const handleRecognized = useCallback((candidate) => {
    if (candidate.kind === 'letter') {
      setWord((previous) => (previous + candidate.letter).slice(0, 80))
      if (targetLetterRef.current && candidate.letter === targetLetterRef.current) {
        setTargetHits((hits) => hits + 1)
        setTargetLetter(null)
      }
      if (voiceEnabledRef.current) {
        enqueueSpeech(candidate.letter, `letter-${Date.now()}-${entryCounter.current}`)
      }
    } else if (candidate.kind === 'sign') {
      commitText(candidate.phrase, candidate)
      if (voiceEnabledRef.current) enqueueSpeech(candidate.phrase, `sign-${Date.now()}`)
    }
  }, [commitText, enqueueSpeech])

  useEffect(() => { targetLetterRef.current = targetLetter }, [targetLetter])

  const { detection, fps, loading: trackingLoading, error: trackingError, modelStatus } = useHandTracking({
    videoRef,
    canvasRef,
    stream,
    enabled: running && !paused,
    mirror,
    mode,
    onRecognized: handleRecognized,
  })

  const handleStart = useCallback(async () => {
    setPaused(false)
    const media = await start()
    if (media) setRunning(true)
  }, [start])

  const handleStop = useCallback(() => {
    setRunning(false)
    setPaused(false)
    stop()
    cancelVoiceQueue()
  }, [stop, cancelVoiceQueue])

  const handlePause = useCallback(() => setPaused((wasPaused) => !wasPaused), [])

  useEffect(() => {
    if (!stream) return
    stream.getVideoTracks().forEach((track) => { track.enabled = !paused })
  }, [stream, paused])

  useEffect(() => { if (!stream) setRunning(false) }, [stream])

  const handleSpace = useCallback(() => {
    const value = word.trim()
    if (!value) return
    commitText(value, { kind: 'word' })
    setWord('')
  }, [word, commitText])

  const handleBackspace = useCallback(() => setWord((previous) => previous.slice(0, -1)), [])
  const handleClearWord = useCallback(() => setWord(''), [])
  const clearAll = useCallback(() => {
    setWord('')
    setSentence('')
    setEntries([])
    cancelVoiceQueue()
  }, [cancelVoiceQueue])

  const handleQuickPhrase = useCallback((phrase) => {
    commitText(phrase, { kind: 'quick' })
    enqueueSpeech(phrase, `quick-${Date.now()}`)
  }, [commitText, enqueueSpeech])

  const toggleVoice = useCallback(() => {
    if (voiceEnabled) cancelVoiceQueue()
    setVoiceEnabled((value) => !value)
  }, [voiceEnabled, cancelVoiceQueue])

  const pickTarget = useCallback(() => {
    const pool = ASL_ALPHABET.map((item) => item.letter)
    setTargetLetter((previous) => {
      let next = pool[Math.floor(Math.random() * pool.length)]
      if (pool.length > 1 && next === previous) next = pool[(pool.indexOf(previous) + 1) % pool.length]
      return next
    })
  }, [])

  const candidate = detection?.candidate || null
  const currentToken = candidate?.letter ?? candidate?.phrase ?? ''
  const candidateSpeaking = speaking && Boolean(currentToken) && speakingPhrase === currentToken
  const error = cameraError || trackingError

  const status = !running ? 'camera-off' : paused ? 'paused' : trackingLoading ? 'loading' : detection?.status || 'looking'

  const stats = useMemo(() => [
    { icon: 'bolt', label: 'Processing', value: paused ? 'Paused' : running ? 'On-device' : 'Idle' },
    { icon: 'cpu', label: 'Hand tracker', value: trackingLoading ? 'Loading…' : running ? 'MediaPipe Hands' : 'Ready' },
    { icon: 'spark', label: 'Model', value: mode === 'letters' ? 'ASL · 96% held-out' : 'Geometry rules' },
    { icon: 'wave', label: 'Voice agent', value: supported ? (voiceEnabled ? 'On' : 'Off') : 'Unavailable' },
  ], [paused, running, trackingLoading, supported, voiceEnabled, mode])

  return (
    <div className="page rec">
      <div className="wrap wrap-wide">
        <header className="rec__header">
          <div>
            <span className="pill pill-cyan rec__eyebrow">
              <span className="dot" style={{ color: 'var(--cyan)' }} />
              Live Sign Recognition
            </span>
            <h1 className="rec__title">
              Turn your hands into <span className="gradient-text">written and spoken words</span>
            </h1>
            <p className="lead rec__lead">
              Sign letters from the ASL manual alphabet and SignSpeak reads the 21 landmarks of your hand
              with an on-device model, describes each letter, and spells out words you can speak aloud.
            </p>
          </div>
          <div className="rec__header-actions">
            <button
              type="button"
              className={`btn ${voiceEnabled ? 'btn-cyan' : 'btn-ghost'}`}
              onClick={toggleVoice}
              aria-pressed={voiceEnabled}
              disabled={!supported}
              aria-label={`Voice agent ${voiceEnabled ? 'on' : 'off'}`}
            >
              <Icon name="wave" size={16} />
              {supported ? `Voice agent ${voiceEnabled ? 'on' : 'off'}` : 'Voice unavailable'}
            </button>
            {!running && (
              <button type="button" className="btn btn-primary" onClick={handleStart}>
                <Icon name="camera" size={16} />
                Start Camera
              </button>
            )}
          </div>
        </header>

        <div className="rec__modes" role="tablist" aria-label="Recognition vocabulary">
          {MODES.map((option) => (
            <button
              key={option.id}
              type="button"
              role="tab"
              aria-selected={mode === option.id}
              className={`rec__mode ${mode === option.id ? 'is-active' : ''}`}
              onClick={() => setMode(option.id)}
            >
              <Icon name={option.icon} size={17} />
              <span className="rec__mode-text"><strong>{option.label}</strong><small>{option.hint}</small></span>
            </button>
          ))}
        </div>

        <Notice>
          <p>
            <strong>On-device recognition.</strong> Fingerspelling runs a small neural network trained on
            {' '}<strong>26 ASL letters</strong> (95.6% held-out accuracy) entirely in this browser;
            camera frames never leave your device. Whole-hand phrases use geometric rules. Both are a learning
            aid, not a certified interpreter.
          </p>
        </Notice>
        <p className="rec__conversation-link">
          Words and phrases you commit also appear in your session conversation. <Link to="/conversation">Open Conversation</Link>
        </p>

        {error && (
          <Notice tone="warn" icon="camera">
            <p>{error}</p>
          </Notice>
        )}
        {mode === 'letters' && modelStatus === 'error' && !trackingError && (
          <Notice tone="warn" icon="cpu">
            <p>The ASL fingerspelling model could not be loaded, so letter recognition is unavailable. You can still use Common signs. Run the ML export described in ml/README.md if the file is missing.</p>
          </Notice>
        )}

        <div className="rec__grid">
          <div className="rec__left">
            <Viewport
              stream={stream}
              mode={mode}
              demoGesture={mode === 'signs' ? SIGN_GESTURES[0] : undefined}
              running={running}
              paused={paused}
              mirror={mirror}
              onToggleMirror={() => setMirror((value) => !value)}
              onStart={handleStart}
              onPause={handlePause}
              onStop={handleStop}
              fps={fps}
              videoRef={videoRef}
              canvasRef={canvasRef}
              detection={detection}
              trackingLoading={trackingLoading}
            />

            <div className="rec__stats">
              {stats.map((stat) => (
                <div key={stat.label} className="rec__stat">
                  <Icon name={stat.icon} size={16} />
                  <div><span>{stat.label}</span><strong>{stat.value}</strong></div>
                </div>
              ))}
            </div>

            {mode === 'letters' ? (
              <TextBuilder
                word={word}
                sentence={sentence}
                onSpace={handleSpace}
                onBackspace={handleBackspace}
                onClearWord={handleClearWord}
                onClearAll={clearAll}
                onSpeakWord={() => enqueueSpeech(word, `word-${Date.now()}`)}
                onSpeakSentence={() => enqueueSpeech(sentence, `sentence-${Date.now()}`)}
                speakingWord={speaking && speakingPhrase === word && Boolean(word)}
                speakingSentence={speaking && speakingPhrase === sentence && Boolean(sentence)}
                voiceAvailable={supported}
              />
            ) : (
              <section className="rec__sentence card card-pad">
                <div className="rec__sentence-head">
                  <div><span className="label">Message</span><h3>Phrases from your hand</h3></div>
                  <button type="button" className="btn btn-ghost btn-sm" onClick={clearAll} disabled={!sentence && !word}>
                    <Icon name="close" size={14} /> Clear
                  </button>
                </div>
                <p className={`rec__sentence-text ${sentence ? 'has-text' : ''}`} aria-live="polite">
                  {sentence || 'Recognised phrases build up here.'}
                </p>
                <div className="rec__sentence-actions">
                  <button type="button" className="btn btn-ghost btn-sm" onClick={() => enqueueSpeech(sentence, `sentence-${Date.now()}`)} disabled={!supported || !sentence}>
                    <Icon name="sound" size={14} /> Speak message
                  </button>
                </div>
              </section>
            )}

            {mode === 'letters' && (
              <section className="rec__practice card card-pad" aria-label="Practice challenge">
                <div className="rec__practice-head">
                  <div>
                    <span className="label">Practice challenge</span>
                    <h3>{targetLetter ? `Fingerspell the letter ${targetLetter}` : 'Try a random letter'}</h3>
                  </div>
                  <button type="button" className="btn btn-ghost btn-sm" onClick={pickTarget}>
                    <Icon name="spark" size={14} /> {targetLetter ? 'Skip' : 'Pick a letter'}
                  </button>
                </div>
                {targetLetter ? (
                  <div className="rec__practice-body">
                    <div className={`rec__practice-letter ${candidate?.letter === targetLetter ? 'is-hit' : ''}`}>{targetLetter}</div>
                    <p>{candidate?.letter === targetLetter
                      ? 'Nice — that is the one!'
                      : candidate?.letter
                        ? `The model currently reads ${candidate.letter}. Adjust until it reads ${targetLetter}.`
                        : 'Shape the letter and hold it in the frame.'}</p>
                  </div>
                ) : (
                  <p className="rec__practice-body-text">{targetHits > 0 ? `You have matched ${targetHits} challenge letter${targetHits === 1 ? '' : 's'}. ` : ''}Pick a letter to practise recognising it yourself.</p>
                )}
              </section>
            )}
          </div>

          <div className="rec__right">
            <SignResultCard candidate={candidate} status={status} mode={mode} speaking={candidateSpeaking} />
            <VoiceAgentPanel
              supported={supported}
              enabled={voiceEnabled}
              speaking={speaking}
              speakingId={speakingId}
              speakingPhrase={speakingPhrase}
              queuedCount={queuedCount}
              voiceError={speechError}
              voices={voices}
              voiceURI={voiceURI}
              onVoiceChange={setVoiceURI}
              volume={speechVolume}
              onVolumeChange={setSpeechVolume}
              rate={speechRate}
              onRateChange={setSpeechRate}
              lastPhrase={candidate?.letter || candidate?.phrase || ''}
              onReplay={handleSpaceReplay(candidate, enqueueSpeech)}
            />
            <TranscriptPanel
              entries={entries}
              onSpeak={(entry) => enqueueSpeech(entry.text, `entry-${entry.id}`)}
              onClear={clearAll}
              speakingId={speakingId}
            />
          </div>
        </div>

        <div className="rec__quick">
          <QuickPhrases onPick={handleQuickPhrase} />
        </div>

        <section className="rec__library">
          <div className="rec__libraryhead">
            <div>
              <span className="label">Reference</span>
              <h2 className="rec__librarytitle">
                {mode === 'letters' ? 'The ASL manual alphabet' : 'Whole-hand signs you can use'}
              </h2>
            </div>
            <span className="pill">
              {mode === 'letters' ? `${ASL_ALPHABET.length} letters · trained model` : `${SIGN_GESTURES.length} signs · geometry rules`}
            </span>
          </div>

          {mode === 'letters' ? (
            <div className="rec__alphabet">
              {ASL_ALPHABET.map((item) => (
                <article key={item.letter} className={`rec__alpha-card ${candidate?.letter === item.letter ? 'is-active' : ''}`}>
                  <span className="rec__alpha-letter">{item.letter}</span>
                  <p>{item.description}</p>
                  {item.motion && <span className="rec__alpha-motion">Motion</span>}
                </article>
              ))}
            </div>
          ) : (
            <div className="scroll-x rec__liblist">
              {SIGN_GESTURES.map((gesture) => (
                <article key={gesture.id} className="rec__libcard">
                  <span className="rec__libemoji">{gesture.emoji}</span>
                  <div><strong>{gesture.name}</strong><span>{gesture.aka}</span></div>
                </article>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  )
}

function handleSpaceReplay(candidate, enqueueSpeech) {
  return () => {
    const text = candidate?.phrase || candidate?.letter
    if (text) enqueueSpeech(text, `replay-${Date.now()}`)
  }
}
