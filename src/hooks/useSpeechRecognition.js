import { useCallback, useEffect, useRef, useState } from 'react'

function recognitionConstructor() {
  if (typeof window === 'undefined') return null
  return window.SpeechRecognition || window.webkitSpeechRecognition || null
}

function errorMessage(error) {
  switch (error) {
    case 'not-allowed':
    case 'service-not-allowed':
      return 'Microphone or speech-recognition permission was denied. Allow microphone access in your browser settings, then try again.'
    case 'audio-capture':
      return 'No microphone is available. Connect or enable a microphone and retry.'
    case 'network':
      return 'The browser speech-recognition service could not be reached. Check connectivity or use typed messages instead.'
    case 'language-not-supported':
      return 'This browser does not support the selected recognition language. Choose another language or type your message.'
    case 'no-speech':
      return 'No speech was detected. Try again or type your message.'
    default:
      return `Speech recognition stopped${error ? ` (${String(error).replace(/-/g, ' ')})` : ''}. You can retry or type your message.`
  }
}

/** Browser-native speech input. Audio processing/privacy is controlled by the browser and its provider. */
export default function useSpeechRecognition({ language = 'en-IN', onFinalTranscript } = {}) {
  const [supported] = useState(() => Boolean(recognitionConstructor()))
  const [listening, setListening] = useState(false)
  const [interimTranscript, setInterimTranscript] = useState('')
  const [error, setError] = useState('')
  const recognitionRef = useRef(null)
  const listeningRef = useRef(false)
  const onFinalRef = useRef(onFinalTranscript)

  useEffect(() => { onFinalRef.current = onFinalTranscript }, [onFinalTranscript])

  useEffect(() => {
    const Constructor = recognitionConstructor()
    if (!Constructor) return undefined

    let recognition
    try {
      recognition = new Constructor()
      recognition.continuous = true
      recognition.interimResults = true
      recognition.maxAlternatives = 1
      recognition.lang = language
      recognition.onstart = () => {
        listeningRef.current = true
        setListening(true)
        setError('')
      }
      recognition.onresult = (event) => {
        let interim = ''
        const finals = []
        for (let index = event.resultIndex; index < event.results.length; index += 1) {
          const result = event.results[index]
          const transcript = result?.[0]?.transcript?.trim()
          if (!transcript) continue
          if (result.isFinal) finals.push(transcript)
          else interim += `${interim ? ' ' : ''}${transcript}`
        }
        setInterimTranscript(interim)
        finals.forEach((transcript) => onFinalRef.current?.(transcript))
      }
      recognition.onerror = (event) => {
        listeningRef.current = false
        setListening(false)
        setInterimTranscript('')
        setError(errorMessage(event.error))
      }
      recognition.onend = () => {
        listeningRef.current = false
        setListening(false)
        setInterimTranscript('')
      }
      recognitionRef.current = recognition
    } catch {
      setError('This browser could not initialise speech recognition. You can still type messages.')
    }

    return () => {
      listeningRef.current = false
      if (recognition) {
        recognition.onresult = null
        recognition.onerror = null
        recognition.onend = null
        try { recognition.stop() } catch { /* already stopped */ }
      }
      recognitionRef.current = null
    }
  }, [language])

  const start = useCallback(() => {
    if (!supported || !recognitionRef.current) {
      setError('Speech recognition is not supported in this browser. You can still type messages.')
      return false
    }
    if (listeningRef.current) return true
    setError('')
    setInterimTranscript('')
    try {
      recognitionRef.current.start()
      return true
    } catch (startError) {
      if (startError?.name === 'InvalidStateError') {
        setError('Speech recognition is already starting. Please wait a moment.')
      } else {
        setError(errorMessage(startError?.name))
      }
      return false
    }
  }, [supported])

  const stop = useCallback(() => {
    if (!recognitionRef.current || !listeningRef.current) return
    try {
      recognitionRef.current.stop()
    } catch {
      listeningRef.current = false
      setListening(false)
      setInterimTranscript('')
    }
  }, [])

  return { supported, listening, interimTranscript, error, start, stop }
}
