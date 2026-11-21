import { useCallback, useEffect, useRef, useState } from 'react'

/**
 * Thin wrapper around the browser-provided Web Speech API.
 * Voice availability and local/provider-backed processing depend on the browser and OS.
 */
export default function useSpeechSynthesis() {
  const supported =
    typeof window !== 'undefined' && 'speechSynthesis' in window && 'SpeechSynthesisUtterance' in window

  const [voices, setVoices] = useState([])
  const [speaking, setSpeaking] = useState(false)
  const [paused, setPaused] = useState(false)
  const [error, setError] = useState(null)
  const utterRef = useRef(null)

  const loadVoices = useCallback(() => {
    if (!supported) return
    const list = window.speechSynthesis.getVoices() || []
    setVoices(list)
  }, [supported])

  useEffect(() => {
    if (!supported) return undefined
    loadVoices()
    const synth = window.speechSynthesis
    synth.addEventListener?.('voiceschanged', loadVoices)
    // Safari sometimes populates voices late.
    const t = setTimeout(loadVoices, 350)
    return () => {
      synth.removeEventListener?.('voiceschanged', loadVoices)
      clearTimeout(t)
    }
  }, [supported, loadVoices])

  const cancel = useCallback(() => {
    if (!supported) return
    window.speechSynthesis.cancel()
    utterRef.current = null
    setSpeaking(false)
    setPaused(false)
    setError(null)
  }, [supported])

  const speak = useCallback(
    (text, options = {}) => {
      if (!supported || !text) {
        if (!supported) setError('Speech synthesis is unavailable in this browser.')
        return false
      }
      const synth = window.speechSynthesis
      try {
        setError(null)
        synth.cancel()

        const utter = new window.SpeechSynthesisUtterance(String(text))
        utter.rate = options.rate ?? 1
        utter.pitch = options.pitch ?? 1
        utter.volume = options.volume ?? 1
        if (options.voiceURI) {
          const found = voices.find((v) => v.voiceURI === options.voiceURI)
          if (found) utter.voice = found
        } else if (options.lang) {
          const found = voices.find((v) => v.lang?.startsWith(options.lang))
          if (found) utter.voice = found
        }

        utter.onstart = () => {
          setSpeaking(true)
          setPaused(false)
          options.onStart?.()
        }
        utter.onend = () => {
          setSpeaking(false)
          setPaused(false)
          options.onEnd?.()
        }
        utter.onerror = (event) => {
          const reason = event?.error || 'Speech output failed.'
          setError(String(reason).replace(/-/g, ' '))
          setSpeaking(false)
          setPaused(false)
          options.onError?.(reason)
          options.onEnd?.()
        }

        utterRef.current = utter
        synth.speak(utter)
        return true
      } catch (speechError) {
        const message = speechError?.message || 'The browser could not start speech output.'
        setError(message)
        setSpeaking(false)
        setPaused(false)
        options.onError?.(message)
        options.onEnd?.()
        return false
      }
    },
    [supported, voices]
  )

  const pause = useCallback(() => {
    if (!supported) return
    const synth = window.speechSynthesis
    if (synth.speaking && !synth.paused) {
      synth.pause()
      setPaused(true)
    } else if (synth.paused) {
      synth.resume()
      setPaused(false)
    }
  }, [supported])

  useEffect(() => () => {
    if (supported) window.speechSynthesis.cancel()
  }, [supported])

  return { supported, voices, speak, cancel, pause, speaking, paused, error }
}
