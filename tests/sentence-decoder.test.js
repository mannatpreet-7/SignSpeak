import test from 'node:test'
import assert from 'node:assert/strict'

import {
  autocorrectWord,
  editDistance,
  formatSentence,
  joinSentence,
  suggestWords,
} from '../src/data/sentenceDecoder.js'

test('editDistance measures single-character changes', () => {
  assert.equal(editDistance('hello', 'hello'), 0)
  assert.equal(editDistance('helo', 'hello'), 1)
  assert.equal(editDistance('cat', 'dog'), 3)
})

test('suggestWords ranks near dictionary words', () => {
  const suggestions = suggestWords('HELO', { limit: 3 })
  assert.ok(suggestions.length > 0)
  assert.equal(suggestions[0].word, 'HELLO')
  assert.equal(suggestions[0].distance, 1)
  assert.ok(suggestions.some((item) => item.word === 'HELP'))
})

test('autocorrectWord fixes likely fingerspelling slips', () => {
  assert.deepEqual(autocorrectWord('HELO'), { text: 'HELLO', correctedFrom: 'HELO' })
  assert.deepEqual(autocorrectWord('HEELO'), { text: 'HELLO', correctedFrom: 'HEELO' })
  assert.deepEqual(autocorrectWord('HELP'), { text: 'HELP', correctedFrom: null })
  // too short to correct
  assert.deepEqual(autocorrectWord('AB'), { text: 'AB', correctedFrom: null })
})

test('autocorrectWord leaves genuinely ambiguous spellings alone', () => {
  // "WAT" is distance 1 from both WANT and WAIT/WHAT etc. -> keep the spelling
  const result = autocorrectWord('WAT')
  assert.equal(result.correctedFrom, null)
})

test('formatSentence capitalises and terminates', () => {
  assert.equal(formatSentence('hello world'), 'Hello world.')
  assert.equal(formatSentence('  i   am   fine  '), 'I am fine.')
  assert.equal(formatSentence('are you ok?'), 'Are you ok?')
  assert.equal(formatSentence(''), '')
})

test('joinSentence merges committed words and the pending word', () => {
  assert.equal(joinSentence([{ text: 'I' }, { text: 'AM' }], 'FINE'), 'I AM FINE')
  assert.equal(joinSentence([{ text: 'I' }], ''), 'I')
  assert.equal(joinSentence([], 'HELLO'), 'HELLO')
})
