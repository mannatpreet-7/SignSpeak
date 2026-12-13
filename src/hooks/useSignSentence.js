import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  autocorrectWord,
  formatSentence,
  joinSentence,
  suggestWords,
} from '../data/sentenceDecoder.js'

/**
 * Manages the decoded sentence while someone fingerspells continuously.
 *
 * - letters accumulate into the word being spelled,
 * - a short pause ends the word (a space),
 * - a longer pause ends the sentence: it is de-duplicated into readable text,
 *   optionally corrected against a dictionary, and handed to `onSentenceCommitted`
 *   so the page can display and speak it.
 *
 * All mutations go through refs so the recogniser callbacks always act on the
 * latest state without stale closures.
 */
export default function useSignSentence({ onWordCommitted, onSentenceCommitted } = {}) {
  const [words, setWords] = useState([])
  const [letters, setLetters] = useState('')
  const [sentences, setSentences] = useState([])
  const [autocorrect, setAutocorrect] = useState(true)

  const wordsRef = useRef([])
  const lettersRef = useRef('')
  const counter = useRef(0)
  const wordCb = useRef(onWordCommitted)
  const sentenceCb = useRef(onSentenceCommitted)
  const autocorrectRef = useRef(autocorrect)

  useEffect(() => { wordCb.current = onWordCommitted }, [onWordCommitted])
  useEffect(() => { sentenceCb.current = onSentenceCommitted }, [onSentenceCommitted])
  useEffect(() => { autocorrectRef.current = autocorrect }, [autocorrect])

  const applyWords = useCallback((next) => {
    wordsRef.current = next
    setWords(next)
  }, [])

  const applyLetters = useCallback((next) => {
    lettersRef.current = next
    setLetters(next)
  }, [])

  const makeEntry = useCallback((rawText, { allowAutocorrect }) => {
    const query = String(rawText || '').trim().toUpperCase()
    if (!query) return null
    let text = query
    let correctedFrom = null
    if (allowAutocorrect && autocorrectRef.current) {
      const result = autocorrectWord(query)
      text = result.text
      correctedFrom = result.correctedFrom
    }
    return { id: `w${++counter.current}`, text, correctedFrom, source: 'letters', at: Date.now() }
  }, [])

  const addLetter = useCallback((letter) => {
    if (!/^[A-Za-z]$/.test(letter)) return
    applyLetters(`${lettersRef.current}${letter.toUpperCase()}`.slice(0, 40))
  }, [applyLetters])

  const addSignWord = useCallback((sign) => {
    if (!sign?.word) return
    let base = wordsRef.current
    const pending = lettersRef.current.trim()
    if (pending) {
      const entry = makeEntry(pending, { allowAutocorrect: true })
      if (entry) {
        base = [...base, entry]
        applyLetters('')
        wordCb.current?.(entry)
      }
    }
    const signEntry = { id: `w${++counter.current}`, text: sign.word, correctedFrom: null, source: 'sign', signId: sign.id, at: Date.now() }
    applyWords([...base, signEntry])
    wordCb.current?.(signEntry)
  }, [applyLetters, applyWords, makeEntry])

  const commitWord = useCallback(() => {
    const entry = makeEntry(lettersRef.current, { allowAutocorrect: true })
    applyLetters('')
    if (!entry) return null
    applyWords([...wordsRef.current, entry])
    wordCb.current?.(entry)
    return entry
  }, [applyLetters, applyWords, makeEntry])

  const backspace = useCallback(() => {
    if (lettersRef.current) {
      applyLetters(lettersRef.current.slice(0, -1))
    } else if (wordsRef.current.length) {
      applyWords(wordsRef.current.slice(0, -1))
    }
  }, [applyLetters, applyWords])

  const finishSentence = useCallback(({ speak = true } = {}) => {
    let all = wordsRef.current
    const pending = lettersRef.current.trim()
    if (pending) {
      const entry = makeEntry(pending, { allowAutocorrect: true })
      if (entry) {
        all = [...all, entry]
        wordCb.current?.(entry)
      }
    }
    const text = formatSentence(all.map((entry) => entry.text).join(' '))
    applyWords([])
    applyLetters('')
    if (!text) return ''
    const sentence = { id: `s${++counter.current}`, text, at: Date.now() }
    setSentences((previous) => [sentence, ...previous].slice(0, 25))
    if (speak) sentenceCb.current?.(sentence)
    return text
  }, [applyLetters, applyWords, makeEntry])

  const clearAll = useCallback(() => {
    applyWords([])
    applyLetters('')
  }, [applyLetters, applyWords])

  /** Replace the word being spelled with a chosen dictionary suggestion. */
  const applySuggestion = useCallback((word) => {
    const text = String(word || '').trim().toUpperCase()
    if (!text) return null
    const entry = {
      id: `w${++counter.current}`,
      text,
      correctedFrom: lettersRef.current.trim() || null,
      source: 'letters',
      at: Date.now(),
    }
    applyLetters('')
    applyWords([...wordsRef.current, entry])
    wordCb.current?.(entry)
    return entry
  }, [applyLetters, applyWords])

  const suggestions = useMemo(() => {
    const query = letters.trim()
    if (query.length < 2) return []
    return suggestWords(query, { limit: 3 }).filter((item) => item.word !== query.toUpperCase())
  }, [letters])

  const sentenceText = useMemo(() => joinSentence(words, letters), [words, letters])

  return {
    words,
    letters,
    sentenceText,
    sentences,
    suggestions,
    autocorrect,
    setAutocorrect,
    addLetter,
    addSignWord,
    commitWord,
    backspace,
    finishSentence,
    clearAll,
    applySuggestion,
  }
}
