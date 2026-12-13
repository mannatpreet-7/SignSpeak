/**
 * Sentence decoding helpers for continuous fingerspelling.
 *
 * A person fingerspells letters (and occasionally a whole-hand sign). Letters
 * accumulate into a word, a short hand pause ends the word, and a longer pause
 * ends the sentence. `suggestWords` offers dictionary corrections so common
 * fingerspelling slips ("HELO") can be fixed to the intended word ("HELLO").
 */

/** A compact dictionary of everyday words used for correction and suggestions. */
export const WORD_DICTIONARY = [
  // pronouns & core
  'I', 'you', 'we', 'they', 'he', 'she', 'it', 'me', 'us', 'them', 'my', 'your',
  'this', 'that', 'these', 'those', 'here', 'there', 'who', 'what', 'when', 'where',
  'why', 'how', 'yes', 'no', 'maybe', 'ok', 'okay', 'please', 'thanks', 'thank',
  'sorry', 'hello', 'hi', 'hey', 'goodbye', 'bye', 'welcome', 'excuse',
  // verbs
  'am', 'is', 'are', 'was', 'were', 'be', 'have', 'has', 'had', 'do', 'does', 'did',
  'can', 'could', 'will', 'would', 'should', 'may', 'might', 'must', 'need', 'want',
  'like', 'love', 'hate', 'know', 'think', 'feel', 'see', 'look', 'hear', 'listen',
  'go', 'come', 'get', 'give', 'take', 'make', 'say', 'tell', 'ask', 'help', 'stop',
  'start', 'wait', 'call', 'eat', 'drink', 'sleep', 'work', 'play', 'learn', 'read',
  'write', 'open', 'close', 'find', 'lose', 'buy', 'pay', 'send', 'bring', 'show',
  // nouns
  'name', 'friend', 'family', 'mother', 'father', 'mom', 'dad', 'sister', 'brother',
  'child', 'children', 'baby', 'man', 'woman', 'boy', 'girl', 'people', 'person',
  'home', 'house', 'school', 'work', 'office', 'hospital', 'doctor', 'nurse', 'police',
  'water', 'food', 'tea', 'coffee', 'milk', 'bread', 'rice', 'fruit', 'medicine',
  'phone', 'money', 'time', 'day', 'night', 'morning', 'evening', 'today', 'tomorrow',
  'yesterday', 'week', 'month', 'year', 'car', 'bus', 'train', 'road', 'city', 'place',
  'door', 'room', 'toilet', 'bathroom', 'key', 'bag', 'book', 'pen', 'paper',
  // adjectives & adverbs
  'good', 'bad', 'big', 'small', 'hot', 'cold', 'new', 'old', 'happy', 'sad', 'tired',
  'hungry', 'thirsty', 'sick', 'fine', 'better', 'worse', 'fast', 'slow', 'easy',
  'hard', 'right', 'wrong', 'true', 'false', 'much', 'many', 'more', 'less', 'some',
  'all', 'none', 'very', 'really', 'quickly', 'again', 'now', 'later', 'soon', 'always',
  'never', 'sometimes', 'together', 'alone', 'okay', 'sure',
  // emergencies & health
  'help', 'emergency', 'danger', 'pain', 'hurt', 'bleeding', 'ambulance', 'fire',
  'lost', 'afraid', 'safe', 'breathe', 'allergy', 'medicine', 'doctor', 'injured',
  // numbers
  'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten',
].map((word) => word.toUpperCase())

const DICTIONARY_SET = new Set(WORD_DICTIONARY)

/** Levenshtein edit distance between two strings. */
export function editDistance(a, b) {
  const source = a.toLowerCase()
  const target = b.toLowerCase()
  const rows = source.length + 1
  const cols = target.length + 1
  const grid = Array.from({ length: rows }, () => new Array(cols).fill(0))
  for (let i = 0; i < rows; i += 1) grid[i][0] = i
  for (let j = 0; j < cols; j += 1) grid[0][j] = j
  for (let i = 1; i < rows; i += 1) {
    for (let j = 1; j < cols; j += 1) {
      const cost = source[i - 1] === target[j - 1] ? 0 : 1
      grid[i][j] = Math.min(grid[i - 1][j] + 1, grid[i][j - 1] + 1, grid[i - 1][j - 1] + cost)
    }
  }
  return grid[rows - 1][cols - 1]
}

/** Length of the shared leading characters of two strings. */
export function commonPrefixLength(a, b) {
  const source = a.toLowerCase()
  const target = b.toLowerCase()
  const limit = Math.min(source.length, target.length)
  let i = 0
  while (i < limit && source[i] === target[i]) i += 1
  return i
}

/**
 * Rank dictionary words by similarity to `word`.
 * Returns up to `limit` [{ word, distance, prefix }] entries, closest first.
 * Ties are broken toward words that share a longer prefix and, failing that,
 * longer words — which favours the usual "missing letter" fingerspelling slip.
 */
export function suggestWords(word, { limit = 3, maxDistance = 3 } = {}) {
  const query = String(word || '').trim().toUpperCase()
  if (!query) return []
  const scored = []
  for (const candidate of WORD_DICTIONARY) {
    if (Math.abs(candidate.length - query.length) > maxDistance) continue
    const distance = editDistance(query, candidate)
    if (distance <= maxDistance) scored.push({ word: candidate, distance, prefix: commonPrefixLength(query, candidate) })
  }
  scored.sort((a, b) =>
    a.distance - b.distance ||
    b.prefix - a.prefix ||
    b.word.length - a.word.length ||
    a.word.localeCompare(b.word))
  return scored.slice(0, limit)
}

/**
 * Decide whether a fingerspelled word should be corrected to a dictionary word.
 * Conservative: only corrects when the exact letters are not already a word and
 * a close, clearly-better candidate exists (a genuine tie keeps the spelling).
 */
export function autocorrectWord(word, { minLength = 3 } = {}) {
  const query = String(word || '').trim().toUpperCase()
  if (query.length < minLength) return { text: query, correctedFrom: null }
  if (DICTIONARY_SET.has(query)) return { text: query, correctedFrom: null }
  const tolerance = query.length <= 4 ? 1 : 2
  const suggestions = suggestWords(query, { limit: 2, maxDistance: tolerance })
  const best = suggestions[0]
  if (!best || best.distance === 0 || best.distance > tolerance) return { text: query, correctedFrom: null }
  const runnerUp = suggestions[1]
  if (runnerUp && runnerUp.distance === best.distance &&
      runnerUp.prefix === best.prefix && runnerUp.word.length === best.word.length) {
    return { text: query, correctedFrom: null } // genuinely ambiguous — leave the spelling
  }
  return { text: best.word, correctedFrom: query }
}

/** Capitalise the first letter, collapse spaces, and end with a full stop. */
export function formatSentence(text) {
  const clean = String(text || '').replace(/\s+/g, ' ').trim()
  if (!clean) return ''
  const capitalised = clean.charAt(0).toUpperCase() + clean.slice(1)
  return /[.!?]$/.test(capitalised) ? capitalised : `${capitalised}.`
}

/** Build the sentence text from committed words plus the word being spelled. */
export function joinSentence(words, pendingLetters) {
  const committed = words.map((entry) => entry.text).join(' ')
  const pending = String(pendingLetters || '')
  if (committed && pending) return `${committed} ${pending}`
  return committed || pending
}
