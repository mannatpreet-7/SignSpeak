import { useEffect, useRef, useState } from 'react'
import Icon from './Icon.jsx'
import { clearLandmarkCanvas, drawHandSkeleton } from '../utils/landmarkCanvas.js'
import './LandmarkSequencePlayer.css'

export default function LandmarkSequencePlayer({ frames, durationMs, label = 'Recorded movement' }) {
  const canvasRef = useRef(null)
  const frameIndexRef = useRef(0)
  const [playing, setPlaying] = useState(false)

  useEffect(() => {
    frameIndexRef.current = 0
    if (frames?.length) drawHandSkeleton(canvasRef.current, frames[0].landmarks)
    else clearLandmarkCanvas(canvasRef.current)
  }, [frames])

  useEffect(() => {
    if (!playing || !frames?.length) return undefined
    let animation = 0
    const start = performance.now()
    const endIndex = frames.length - 1
    const playDuration = Math.max(1, durationMs || frames[endIndex].t || 1)

    const render = (now) => {
      const elapsed = Math.min(playDuration, now - start)
      let index = 0
      while (index < endIndex && frames[index + 1].t <= elapsed) index += 1
      frameIndexRef.current = index
      drawHandSkeleton(canvasRef.current, frames[index].landmarks)
      if (elapsed >= playDuration) {
        frameIndexRef.current = endIndex
        drawHandSkeleton(canvasRef.current, frames[endIndex].landmarks)
        setPlaying(false)
        return
      }
      animation = requestAnimationFrame(render)
    }

    animation = requestAnimationFrame(render)
    return () => cancelAnimationFrame(animation)
  }, [playing, frames, durationMs])

  return (
    <div className="sequence-player">
      <div className="sequence-player__stage">
        <canvas ref={canvasRef} className="sequence-player__canvas" aria-label={`${label} landmark playback`} />
        {!frames?.length && <span className="sequence-player__empty">No hand frames recorded</span>}
      </div>
      <div className="sequence-player__controls">
        <span>{frames?.length || 0} captured frames</span>
        <button type="button" className="btn btn-ghost btn-sm" disabled={!frames?.length} onClick={() => setPlaying((value) => !value)}>
          <Icon name={playing ? 'stop' : 'play'} size={14} />
          {playing ? 'Stop preview' : 'Replay movement'}
        </button>
      </div>
    </div>
  )
}
