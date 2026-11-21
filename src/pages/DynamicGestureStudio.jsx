import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import Icon from '../components/Icon.jsx'
import Notice from '../components/Notice.jsx'
import SavedGestureRecording from '../components/SavedGestureRecording.jsx'
import LandmarkSequencePlayer from '../components/LandmarkSequencePlayer.jsx'
import useMediaStream from '../hooks/useMediaStream.js'
import useDynamicLandmarks from '../hooks/useDynamicLandmarks.js'
import {
  MAX_IMPORT_BYTES,
  MAX_RECORDING_DURATION_MS,
  MAX_RECORDING_FRAMES,
  RECORDING_SCHEMA_VERSION,
  createRecordingId,
  validateRecording,
  validateRecordingExport,
} from '../data/dynamicRecordings.js'
import { listRecordings, saveRecording, saveRecordings, deleteRecording } from '../data/recordingStore.js'
import { ISL_CATEGORIES } from '../data/islVocabulary.js'
import { classifyPersonalSequence, evaluatePersonalMatcher } from '../data/dynamicMatcher.js'
import './DynamicGestureStudio.css'

const EMPTY_FORM = {
  name: '',
  englishMeaning: '',
  hindiMeaning: '',
  categoryId: '',
  notes: '',
}

function secondsLabel(milliseconds) {
  return `${(milliseconds / 1000).toFixed(1)} sec`
}

function RecordingLabels({ value, onChange }) {
  return (
    <div className="dgs-edit-fields dgs-label-form">
      <label className="dgs-field">
        <span>Gesture name *</span>
        <input
          type="text"
          value={value.name}
          maxLength={120}
          placeholder="Name this movement"
          onChange={(event) => onChange({ ...value, name: event.target.value })}
          aria-label="Gesture name"
        />
      </label>
      <label className="dgs-field">
        <span>English meaning *</span>
        <input
          type="text"
          value={value.englishMeaning}
          maxLength={240}
          placeholder="Enter the meaning you want to record"
          onChange={(event) => onChange({ ...value, englishMeaning: event.target.value })}
          aria-label="English meaning"
        />
      </label>
      <label className="dgs-field">
        <span>Hindi meaning <span className="dgs-optional">optional</span></span>
        <input
          type="text"
          value={value.hindiMeaning}
          maxLength={240}
          placeholder="हिंदी अर्थ (वैकल्पिक)"
          onChange={(event) => onChange({ ...value, hindiMeaning: event.target.value })}
          aria-label="Hindi meaning"
        />
      </label>
      <label className="dgs-field">
        <span>Gesture category *</span>
        <select value={value.categoryId} onChange={(event) => onChange({ ...value, categoryId: event.target.value })} aria-label="Gesture category">
          <option value="">Choose a category</option>
          {ISL_CATEGORIES.map((category) => <option key={category.id} value={category.id}>{category.label}</option>)}
        </select>
      </label>
      <label className="dgs-field dgs-field--wide">
        <span>Notes about the movement <span className="dgs-optional">optional</span></span>
        <textarea
          rows={3}
          maxLength={2000}
          value={value.notes}
          placeholder="Add your own notes about how the hand moves over time."
          onChange={(event) => onChange({ ...value, notes: event.target.value })}
          aria-label="Movement notes"
        />
      </label>
    </div>
  )
}

export default function DynamicGestureStudio() {
  const videoRef = useRef(null)
  const canvasRef = useRef(null)
  const importRef = useRef(null)
  const recordingActiveRef = useRef(false)
  const captureModeRef = useRef('enrollment')
  const recordingStartRef = useRef(0)
  const recordingFramesRef = useRef([])
  const formRef = useRef(EMPTY_FORM)
  const [form, setForm] = useState(EMPTY_FORM)
  const [running, setRunning] = useState(false)
  const [recording, setRecording] = useState(false)
  const [frameCount, setFrameCount] = useState(0)
  const [elapsedMs, setElapsedMs] = useState(0)
  const [draft, setDraft] = useState(null)
  const [recordings, setRecordings] = useState([])
  const [matchResult, setMatchResult] = useState(null)
  const [loadingStore, setLoadingStore] = useState(true)
  const matcherReadiness = useMemo(() => evaluatePersonalMatcher(recordings), [recordings])
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  const { stream, error: cameraError, start, stop } = useMediaStream()
  const handleLandmarks = useCallback((landmarks, capturedAt) => {
    if (!recordingActiveRef.current) return
    const frames = recordingFramesRef.current
    if (frames.length >= MAX_RECORDING_FRAMES) return
    frames.push({
      t: Math.max(0, Math.round(capturedAt - recordingStartRef.current)),
      landmarks,
    })
    if (frames.length === 1 || frames.length % 4 === 0) setFrameCount(frames.length)
  }, [])
  const {
    loading: trackerLoading,
    handDetected,
    error: trackerError,
    fps,
  } = useDynamicLandmarks({
    videoRef,
    canvasRef,
    stream,
    enabled: running && Boolean(stream),
    onLandmarks: handleLandmarks,
  })

  useEffect(() => { formRef.current = form }, [form])

  useEffect(() => {
    if (!videoRef.current || !stream) return
    videoRef.current.srcObject = stream
    const play = videoRef.current.play()
    if (play?.catch) play.catch(() => {})
  }, [stream])

  const refreshRecordings = useCallback(async () => {
    setLoadingStore(true)
    try {
      setRecordings(await listRecordings())
      setMatchResult(null)
      setError('')
    } catch (loadError) {
      setError(loadError.message || 'Could not read local recordings from IndexedDB.')
    } finally {
      setLoadingStore(false)
    }
  }, [])

  useEffect(() => { refreshRecordings() }, [refreshRecordings])

  const finishRecording = useCallback((reason = '') => {
    if (!recordingActiveRef.current) return
    recordingActiveRef.current = false
    const durationMs = Math.max(1, Math.min(MAX_RECORDING_DURATION_MS, Math.round(performance.now() - recordingStartRef.current)))
    const frames = recordingFramesRef.current.slice()
    const mode = captureModeRef.current
    setRecording(false)
    setElapsedMs(durationMs)
    setFrameCount(frames.length)
    if (mode === 'test') {
      recordingFramesRef.current = []
      if (!frames.length) {
        setMatchResult(null)
        setMessage('No hand landmarks were captured. Try again with one hand clearly in frame.')
      } else {
        const result = classifyPersonalSequence(frames, recordings)
        setMatchResult(result)
        setMessage(result
          ? reason || 'Test take compared locally with your saved examples. The closest label is unverified.'
          : 'The test take could not be compared. Try again with continuous hand landmarks and a clear hand pose.')
      }
      return
    }
    setMatchResult(null)
    setDraft({
      id: createRecordingId(),
      ...formRef.current,
      createdAt: Date.now(),
      durationMs,
      frameCount: frames.length,
      frames,
      schemaVersion: RECORDING_SCHEMA_VERSION,
      labelStatus: 'user-entered-unverified',
    })
    if (frames.length === 0) {
      setMessage('No hand landmarks were captured. Check the camera view and try again, or discard this empty take.')
    } else {
      setMessage(reason || `Capture stopped · ${frames.length} landmark frames ready to save.`)
    }
  }, [recordings])

  useEffect(() => {
    if (!recording) return undefined
    const timer = window.setInterval(() => {
      const elapsed = performance.now() - recordingStartRef.current
      if (elapsed >= MAX_RECORDING_DURATION_MS) {
        finishRecording('Maximum 2-minute capture reached and stopped automatically.')
      } else {
        setElapsedMs(Math.round(elapsed))
      }
    }, 120)
    return () => window.clearInterval(timer)
  }, [recording, finishRecording])

  const handleCameraStart = useCallback(async () => {
    setError('')
    setMessage('')
    const media = await start()
    if (media) setRunning(true)
  }, [start])

  const handleCameraStop = useCallback(() => {
    if (recordingActiveRef.current) finishRecording('Camera stopped; captured frames are ready to review.')
    setRunning(false)
    stop()
  }, [finishRecording, stop])

  useEffect(() => () => {
    recordingActiveRef.current = false
    if (stream) stop()
  }, [stream, stop])

  const beginRecording = (mode = 'enrollment') => {
    if (!stream || !running || trackerLoading || (mode === 'test' && !matcherReadiness.ready)) return
    captureModeRef.current = mode
    recordingFramesRef.current = []
    recordingStartRef.current = performance.now()
    recordingActiveRef.current = true
    setFrameCount(0)
    setElapsedMs(0)
    setDraft(null)
    setMatchResult(null)
    setMessage(mode === 'test' ? 'Recording a temporary test take. It will be compared locally and not saved.' : 'Recording landmark sequence locally…')
    setError('')
    setRecording(true)
  }

  const discardDraft = () => {
    recordingActiveRef.current = false
    recordingFramesRef.current = []
    setDraft(null)
    setFrameCount(0)
    setElapsedMs(0)
    setMessage('Capture discarded. No recording was saved.')
    setError('')
  }

  const saveDraft = async () => {
    if (!draft) return
    const result = validateRecording({
      ...draft,
      ...form,
      durationMs: Math.max(1, draft.durationMs),
      frameCount: draft.frames.length,
    })
    if (!result.ok) {
      setError(result.error)
      return
    }
    setSaving(true)
    setError('')
    try {
      await saveRecording(result.recording)
      await refreshRecordings()
      setDraft(null)
      recordingFramesRef.current = []
      setForm(EMPTY_FORM)
      setMessage('Recording saved to this browser’s local IndexedDB. It was not uploaded.')
    } catch (saveError) {
      setError(saveError.message || 'Could not save the recording locally.')
    } finally {
      setSaving(false)
    }
  }

  const updateRecording = async (id, changes) => {
    const previous = recordings.find((item) => item.id === id)
    if (!previous) throw new Error('Recording is no longer available in the local library.')
    const result = validateRecording({ ...previous, ...changes })
    if (!result.ok) throw new Error(result.error)
    await saveRecording(result.recording)
    await refreshRecordings()
  }

  const removeRecording = async (recording) => {
    const accepted = window.confirm(`Delete “${recording.name}” from this browser? This cannot be undone.`)
    if (!accepted) return
    try {
      await deleteRecording(recording.id)
      await refreshRecordings()
      setMessage(`“${recording.name}” deleted from local storage.`)
    } catch (deleteError) {
      setError(deleteError.message || 'Could not delete the local recording.')
    }
  }

  const exportRecordings = async () => {
    try {
      const current = await listRecordings()
      const exportFile = {
        app: 'SignSpeak Dynamic Gesture Studio',
        schemaVersion: RECORDING_SCHEMA_VERSION,
        exportedAt: new Date().toISOString(),
        recordings: current,
      }
      const blob = new Blob([JSON.stringify(exportFile, null, 2)], { type: 'application/json' })
      const url = URL.createObjectURL(blob)
      const anchor = document.createElement('a')
      anchor.href = url
      anchor.download = `signspeak-dynamic-recordings-${new Date().toISOString().slice(0, 10)}.json`
      document.body.appendChild(anchor)
      anchor.click()
      anchor.remove()
      URL.revokeObjectURL(url)
      setMessage(`Exported ${current.length} local recording${current.length === 1 ? '' : 's'} as JSON. Landmark data stays on this device unless you move the downloaded file.`)
    } catch (exportError) {
      setError(exportError.message || 'Could not export recordings.')
    }
  }

  const importRecordings = async (event) => {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    setError('')
    setMessage('')
    if (file.size > MAX_IMPORT_BYTES) {
      setError(`That file is too large. JSON imports are limited to ${Math.round(MAX_IMPORT_BYTES / 1024 / 1024)} MB.`)
      return
    }
    try {
      const parsed = JSON.parse(await file.text())
      const validation = validateRecordingExport(parsed)
      if (!validation.ok) throw new Error(validation.error)
      const existingIds = new Set((await listRecordings()).map((item) => item.id))
      const seenIds = new Set()
      const additions = validation.recordings.filter((item) => {
        if (existingIds.has(item.id) || seenIds.has(item.id)) return false
        seenIds.add(item.id)
        return true
      })
      if (additions.length) await saveRecordings(additions)
      await refreshRecordings()
      setMessage(`Imported ${additions.length} recording${additions.length === 1 ? '' : 's'}${validation.recordings.length !== additions.length ? `; skipped ${validation.recordings.length - additions.length} duplicate ID${validation.recordings.length - additions.length === 1 ? '' : 's'}` : ''}. All imported labels remain user-supplied and unverified.`)
    } catch (importError) {
      setError(importError.message || 'Could not import this JSON file.')
    }
  }

  const status = !running
    ? 'Camera off'
    : trackerLoading
      ? 'Loading local hand tracker'
      : recording
        ? 'Recording landmarks'
        : handDetected
          ? 'Hand detected'
          : 'Looking for a hand'

  return (
    <div className="page dgs-page">
      <div className="wrap wrap-wide">
        <header className="dgs-header">
          <div>
            <span className="pill pill-cyan dgs-eyebrow"><span className="dot" style={{ color: 'var(--cyan)' }} /> Phase 4A · Local data collection</span>
            <h1 className="dgs-title">Dynamic Gesture <span className="gradient-text">Studio</span></h1>
            <p className="lead dgs-lead">Record one-hand landmark sequences, add labels yourself, and keep the data in this browser. An optional, experimental nearest-example matcher can suggest one of your own saved labels; it is not ISL translation.</p>
          </div>
          <div className="dgs-header-badge"><Icon name="lock" size={15} /> Local recording · no uploads</div>
        </header>

        <Notice>
          <p><strong>Personal matching experiment — not ISL recognition or translation.</strong> Gesture names and meanings are entered by you and remain unverified as ISL. The optional matcher compares new local landmark sequences with your labelled examples; it does not train a neural model or change SignSpeak’s five static recognitions.</p>
        </Notice>

        {(cameraError || trackerError) && <Notice tone="warn" icon="camera"><p>{cameraError || trackerError}</p></Notice>}
        {error && <Notice tone="warn" icon="close"><p role="alert">{error}</p></Notice>}
        {message && <p className="dgs-message" role="status" aria-live="polite">{message}</p>}

        <section className="card card-pad dgs-experiment" aria-labelledby="dgs-experiment-title">
          <div className="dgs-experiment__heading">
            <div><span className="label">Optional personal experiment</span><h2 id="dgs-experiment-title">Match against your saved examples</h2></div>
            <span className={`dgs-experiment__status ${matcherReadiness.ready ? 'is-ready' : ''}`}>{matcherReadiness.ready ? 'Ready to try' : 'Collect examples'}</span>
          </div>
          <p>Uses a small, local nearest-neighbor comparison over recordings you labelled. Save at least three examples for each of two or more different labels; the built-in leave-one-out sample check must also pass. Video is not saved. This is not a trained ISL recognizer, a translation system, or a change to the five static pose rules.</p>
          <div className="dgs-experiment__summary">
            <span>{matcherReadiness.sampleCount} usable examples</span><span>{matcherReadiness.labelCount} user labels</span><span>Matcher version {matcherReadiness.matcherVersion}</span>
            {matcherReadiness.looScore != null && <span>Internal sample agreement: {Math.round(matcherReadiness.looScore * 100)}% (not real-world accuracy)</span>}
          </div>
          {matcherReadiness.counts.length > 0 && <div className="dgs-experiment__summary" aria-label="Examples for each user label">
            {matcherReadiness.counts.map(({ key, count }) => <span key={key}>{key.slice(key.indexOf('::') + 2)}: {count} sample{count === 1 ? '' : 's'}</span>)}
          </div>}
          <p className="dgs-experiment__reason" role="status">{matcherReadiness.reason}</p>
          {matcherReadiness.capped && <p className="dgs-experiment__reason">Only the most recent {60} saved examples are included in this experiment.</p>}
          {matcherReadiness.ready && <p className="dgs-experiment__hint">Start the camera, then choose “Record test movement.” The temporary test sequence is processed in memory and discarded after matching.</p>}
          {matchResult && <div className="dgs-matcher-result" role="status" aria-live="polite"><strong>Closest saved label: {matchResult.label}</strong><span>Unverified personal match · matcher v{matchResult.matcherVersion}. This is a nearest-example suggestion, not a confidence score.</span></div>}
        </section>

        <div className="dgs-workspace">
          <section className="card dgs-camera-card" aria-label="Camera and landmark capture">
            <div className="dgs-card-head">
              <div><span className="label">Camera capture</span><h2>Record a movement</h2></div>
              <span className={`dgs-status ${running && handDetected ? 'is-live' : recording ? 'is-recording' : ''}`}><span />{recording ? 'Recording' : status}</span>
            </div>
            <div className="dgs-camera-stage">
              <video ref={videoRef} className={`dgs-video ${stream ? 'is-active' : ''}`} playsInline muted autoPlay />
              <canvas ref={canvasRef} className="dgs-live-canvas" aria-label="Live hand landmark skeleton" />
              {!stream && <div className="dgs-camera-placeholder"><span className="dgs-camera-icon"><Icon name="camera" size={28} /></span><strong>Camera preview</strong><span>Start the camera to preview a hand and landmarks.</span></div>}
              {recording && <div className="dgs-recording-indicator"><span /> Recording · {secondsLabel(elapsedMs)}</div>}
              {stream && !handDetected && !trackerLoading && !recording && <div className="dgs-camera-hint">Place one hand in the frame</div>}
              {trackerLoading && <div className="dgs-camera-hint">Loading local MediaPipe Hands…</div>}
              <div className="dgs-camera-corners" aria-hidden="true"><i /><i /><i /><i /></div>
            </div>
            <div className="dgs-camera-meta">
              <span><Icon name="hand" size={14} /> {handDetected ? '1 hand · 21 landmarks' : 'One hand supported'}</span>
              <span>{running && !trackerLoading ? `${fps} FPS` : 'On-device tracking'}</span>
              {recording && <span>{frameCount} captured frames</span>}
            </div>
            <div className="dgs-controls">
              {!running ? (
                <button type="button" className="btn btn-primary" onClick={handleCameraStart}><Icon name="camera" size={16} /> Start camera</button>
              ) : (
                <button type="button" className="btn btn-ghost" onClick={handleCameraStop}><Icon name="stop" size={15} /> Stop camera</button>
              )}
              {!recording ? (
                <>
                  <button type="button" className="btn btn-cyan" onClick={() => beginRecording('enrollment')} disabled={!running || trackerLoading || Boolean(trackerError) || Boolean(draft)}><Icon name="wave" size={16} /> Record landmarks</button>
                  {matcherReadiness.ready && <button type="button" className="btn btn-ghost dgs-test-match" onClick={() => beginRecording('test')} disabled={!running || trackerLoading || Boolean(trackerError) || Boolean(draft)}><Icon name="hand" size={15} /> Record test movement</button>}
                </>
              ) : (
                <button type="button" className="btn btn-primary dgs-stop-recording" onClick={() => finishRecording()}><Icon name="stop" size={15} /> Stop recording</button>
              )}
              {draft && <button type="button" className="btn btn-ghost" onClick={discardDraft}>Discard take</button>}
            </div>
            <p className="dgs-camera-footnote"><Icon name="lock" size={13} /> Video frames are processed locally and never stored; only hand landmark coordinates are saved.</p>
          </section>

          <section className="card card-pad dgs-label-card" aria-label="Gesture labels">
            <span className="label">Your labels</span>
            <h2>Describe the gesture</h2>
            <p className="dgs-help">Enter the name and meaning you want associated with this take. No ISL meaning is guessed or applied automatically.</p>
            <RecordingLabels value={form} onChange={setForm} />
            <div className="dgs-label-status"><span /> User-provided labels · not verified as ISL</div>
          </section>
        </div>

        {draft && (
          <section className="card card-pad dgs-draft" aria-labelledby="dgs-draft-title">
            <div className="dgs-draft__head">
              <div><span className="label">Review this take</span><h2 id="dgs-draft-title">{draft.name.trim() || 'Untitled movement'}</h2></div>
              <span className="dgs-draft-meta">{secondsLabel(draft.durationMs)} · {draft.frames.length} frames</span>
            </div>
            {draft.frames.length ? (
              <div className="dgs-draft__player"><LandmarkSequencePlayer frames={draft.frames} durationMs={draft.durationMs} label={draft.name || 'Unsaved recording'} /></div>
            ) : (
              <div className="dgs-empty-capture"><Icon name="hand" size={19} /><div><strong>Empty take — nothing can be saved yet</strong><p>No hand landmarks were received during this recording. Discard it or start another capture.</p></div></div>
            )}
            <div className="dgs-draft__actions">
              <button type="button" className="btn btn-ghost" onClick={discardDraft}>Discard</button>
              <button type="button" className="btn btn-primary" disabled={saving || draft.frames.length === 0 || !form.name.trim() || !form.englishMeaning.trim() || !form.categoryId} onClick={saveDraft}>
                {saving ? 'Saving locally…' : <><Icon name="check" size={15} /> Save to this browser</>}
              </button>
            </div>
            {draft.frames.length > 0 && (!form.name.trim() || !form.englishMeaning.trim() || !form.categoryId) && <p className="dgs-required-note">Add a gesture name, English meaning, and category before saving.</p>}
          </section>
        )}

        <section className="dgs-library" aria-labelledby="dgs-library-title">
          <div className="dgs-library__head">
            <div><span className="label">Local library</span><h2 id="dgs-library-title">Your recordings <span>{recordings.length}</span></h2><p>Stored in this browser’s IndexedDB. Clearing browser site data can remove them.</p></div>
            <div className="dgs-library__tools">
              <input ref={importRef} type="file" accept="application/json,.json" className="dgs-file-input" aria-label="Choose JSON recordings file" onChange={importRecordings} />
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => importRef.current?.click()}><Icon name="layers" size={14} /> Import JSON</button>
              <button type="button" className="btn btn-ghost btn-sm" onClick={exportRecordings}><Icon name="arrow" size={14} /> Export JSON</button>
            </div>
          </div>
          {loadingStore ? (
            <div className="card dgs-library__empty">Loading local recordings…</div>
          ) : recordings.length ? (
            <div className="dgs-library__grid">
              {recordings.map((item) => <SavedGestureRecording key={item.id} recording={item} onUpdate={updateRecording} onDelete={removeRecording} />)}
            </div>
          ) : (
            <div className="card dgs-library__empty"><span>⌁</span><strong>No saved recordings yet</strong><p>Your landmark sequences will appear here after you record, label, and save a take.</p></div>
          )}
          <p className="dgs-library__privacy"><Icon name="lock" size={13} /> JSON export creates a file on your device; SignSpeak does not send or upload it.</p>
        </section>
      </div>
    </div>
  )
}
