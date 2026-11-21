import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import Viewport from '../components/Viewport.jsx'
import DetectedCard from '../components/DetectedCard.jsx'
import TranscriptPanel from '../components/TranscriptPanel.jsx'
import VoiceAgentPanel from '../components/VoiceAgentPanel.jsx'
import SentencePanel from '../components/SentencePanel.jsx'
import QuickPhrases from '../components/QuickPhrases.jsx'
import Notice from '../components/Notice.jsx'
import Icon from '../components/Icon.jsx'
import useMediaStream from '../hooks/useMediaStream.js'
import useHandTracking from '../hooks/useHandTracking.js'
import useSpeechSynthesis from '../hooks/useSpeechSynthesis.js'
import { GESTURES } from '../data/gestures.js'
import { useConversation } from '../context/ConversationContext.jsx'
import './Recognition.css'

const SUPPORTED_IDS = ['hello', 'yes', 'fist', 'peace', 'point']
const SUPPORTED_GESTURES = GESTURES.filter((gesture) => SUPPORTED_IDS.includes(gesture.id))

export default function Recognition() {
  const [running, setRunning] = useState(false)
  const [paused, setPaused] = useState(false)
  const [mirror, setMirror] = useState(true)
  const [autoSpeak, setAutoSpeak] = useState(true)
  const [entries, setEntries] = useState([])
  const [sentenceParts, setSentenceParts] = useState([])
  const [speakingId, setSpeakingId] = useState(null)
  const [speakingPhrase, setSpeakingPhrase] = useState('')
  const [queuedCount, setQueuedCount] = useState(0)
  const [lastRecognized, setLastRecognized] = useState(null)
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

  const { stream, error: cameraError, start, stop } = useMediaStream()
  const { speak, cancel, supported, voices, speaking, error: speechError } = useSpeechSynthesis()
  const { addMessage } = useConversation()

  useEffect(() => {
    speechSettingsRef.current = { rate: speechRate, volume: speechVolume, voiceURI }
  }, [speechRate, speechVolume, voiceURI])

  const addEntry = useCallback((phrase, gesture = null, matchQuality = null) => {
    const entry = {
      id: `e${++entryCounter.current}`,
      at: Date.now(),
      text: phrase,
      gesture,
      matchQuality,
      manual: !gesture,
    }
    setEntries((previous) => [entry, ...previous].slice(0, 40))
    setSentenceParts((previous) => [...previous, phrase])
    return entry
  }, [])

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

  useEffect(() => {
    startNextSpeechRef.current = startNextSpeech
  }, [startNextSpeech])

  const enqueueSpeech = useCallback((entry) => {
    if (!supported || !entry?.text) return
    if (activeSpeechIdRef.current === entry.id || speechQueueRef.current.some((item) => item.id === entry.id)) return
    speechQueueRef.current.push(entry)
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

  const handleRecognized = useCallback((match) => {
    if (match?.matchQuality !== 'clear' || !match?.phrase || !match?.gesture) return
    const entry = addEntry(match.phrase, match.gesture, match.matchQuality)
    addMessage({ text: match.phrase, sender: 'you', source: 'gesture' })
    setLastRecognized({ text: match.phrase, gesture: match.gesture })
    if (autoSpeak) enqueueSpeech(entry)
  }, [addEntry, addMessage, autoSpeak, enqueueSpeech])

  const { detection, fps, loading: trackingLoading, error: trackingError } = useHandTracking({
    videoRef,
    canvasRef,
    stream,
    enabled: running && !paused,
    mirror,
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

  useEffect(() => {
    if (!stream) setRunning(false)
  }, [stream])

  const handleSpeakEntry = useCallback((entry) => enqueueSpeech(entry), [enqueueSpeech])

  const handleQuickPhrase = useCallback((phrase) => {
    const entry = addEntry(phrase)
    enqueueSpeech(entry)
  }, [addEntry, enqueueSpeech])

  const handleReplayLast = useCallback(() => {
    if (!lastRecognized?.text) return
    enqueueSpeech({
      id: `replay-${Date.now()}-${entryCounter.current}`,
      text: lastRecognized.text,
      gesture: lastRecognized.gesture,
      at: Date.now(),
    })
  }, [enqueueSpeech, lastRecognized])

  const toggleAutoSpeak = useCallback(() => {
    if (autoSpeak) {
      cancelVoiceQueue()
      setAutoSpeak(false)
    } else {
      setAutoSpeak(true)
    }
  }, [autoSpeak, cancelVoiceQueue])

  const clearText = useCallback(() => {
    setSentenceParts([])
    setEntries([])
    cancelVoiceQueue()
  }, [cancelVoiceQueue])

  const sentence = sentenceParts.join(' ')
  const error = cameraError || trackingError
  const stats = useMemo(() => [
    { icon: 'bolt', label: 'Processing', value: paused ? 'Paused' : running ? 'On-device' : 'Idle' },
    { icon: 'cpu', label: 'Hand tracker', value: trackingLoading ? 'Loading…' : running ? 'MediaPipe Hands' : 'Ready' },
    { icon: 'grid', label: 'Pose vocabulary', value: '5 gestures' },
    { icon: 'wave', label: 'Voice agent', value: supported ? autoSpeak ? 'On' : 'Off' : 'Unavailable' },
  ], [paused, running, trackingLoading, supported, autoSpeak])

  return (
    <div className="page rec">
      <div className="wrap wrap-wide">
        <header className="rec__header">
          <div>
            <span className="pill pill-cyan rec__eyebrow">
              <span className="dot" style={{ color: 'var(--cyan)' }} />
              Live Gesture Recognition
            </span>
            <h1 className="rec__title">
              Turn your hands into <span className="gradient-text">spoken words</span>
            </h1>
            <p className="lead rec__lead">
              Start your camera and try five simple hand poses. SignSpeak tracks 21 hand landmarks
              in your browser, then builds a message from each recognised gesture.
            </p>
          </div>
          <div className="rec__header-actions">
            <button
              type="button"
              className={`btn ${autoSpeak ? 'btn-cyan' : 'btn-ghost'}`}
              onClick={toggleAutoSpeak}
              aria-pressed={autoSpeak}
              disabled={!supported}
              aria-label={`Voice agent ${autoSpeak ? 'on' : 'off'}`}
            >
              <Icon name="wave" size={16} />
              {supported ? `Voice agent ${autoSpeak ? 'on' : 'off'}` : 'Voice unavailable'}
            </button>
            {!running && (
              <button type="button" className="btn btn-primary" onClick={handleStart}>
                <Icon name="camera" size={16} />
                Start Camera
              </button>
            )}
          </div>
        </header>

        <Notice>
          <p>
            <strong>On-device pose recognition.</strong> This preview recognises five static poses
            (open palm, thumbs up, fist, peace, and point) using geometric rules, not a trained
            neural classifier. It is not full sign-language translation; camera video and landmarks
            stay in your browser.
          </p>
        </Notice>
        <p className="rec__conversation-link">
          Accepted pose phrases also appear in your session conversation. <Link to="/conversation">Open Conversation</Link>
        </p>

        {error && (
          <Notice tone="warn" icon="camera">
            <p>{error}</p>
          </Notice>
        )}

        <div className="rec__grid">
          <div className="rec__left">
            <Viewport
              stream={stream}
              demoGesture={SUPPORTED_GESTURES[0]}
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

            <SentencePanel text={sentence} onClear={clearText} />
          </div>

          <div className="rec__right">
            <DetectedCard
              detection={detection}
              status={!running ? 'camera-off' : paused ? 'paused' : trackingLoading ? 'loading' : 'looking'}
              speaking={speaking && Boolean(detection?.phrase && detection.phrase === speakingPhrase)}
            />
            <VoiceAgentPanel
              supported={supported}
              enabled={autoSpeak}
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
              lastPhrase={lastRecognized?.text || ''}
              onReplay={handleReplayLast}
            />
            <TranscriptPanel
              entries={entries}
              onSpeak={handleSpeakEntry}
              onClear={clearText}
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
              <span className="label">Pose vocabulary</span>
              <h2 className="rec__librarytitle">Five gestures to get started</h2>
            </div>
            <span className="pill">{SUPPORTED_GESTURES.length} poses · local processing</span>
          </div>
          <div className="scroll-x rec__liblist">
            {SUPPORTED_GESTURES.map((gesture) => (
              <article key={gesture.id} className="rec__libcard">
                <span className="rec__libemoji">{gesture.emoji}</span>
                <div><strong>{gesture.name}</strong><span>{gesture.aka}</span></div>
              </article>
            ))}
          </div>
        </section>
      </div>
    </div>
  )
}
