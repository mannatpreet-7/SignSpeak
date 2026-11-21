/**
 * Canonical vocabulary registry for SignSpeak.
 *
 * Recognition adapters should emit a vocabulary `id`, never a display string. The
 * existing five-pose classifier is bridged with `recognitionLabel`; future static
 * and dynamic models can point at the same stable IDs without changing this catalog.
 *
 * Statuses intentionally distinguish a dictionary reference from model validation.
 * Legacy pose records are NOT verified ISL signs and carry no ISL gloss claim.
 */
export const ISL_CATEGORIES = [
  { id: 'greetings', label: 'Greetings', icon: '👋' },
  { id: 'everyday', label: 'Everyday communication', icon: '💬' },
  { id: 'family', label: 'Family', icon: '👪' },
  { id: 'food', label: 'Food', icon: '🍲' },
  { id: 'emotions', label: 'Emotions', icon: '💛' },
  { id: 'education', label: 'Education', icon: '📚' },
  { id: 'travel', label: 'Travel', icon: '🧭' },
  { id: 'health', label: 'Health', icon: '🩺' },
  { id: 'emergencies', label: 'Emergencies', icon: '🚨' },
  { id: 'questions', label: 'Questions', icon: '❔' },
  { id: 'numbers', label: 'Numbers', icon: '🔢' },
  { id: 'fingerspelling', label: 'Fingerspelling', icon: '🔤' },
]

export const ISL_VOCABULARY = [
  {
    id: 'islrtc.dictionary.hello.1571',
    islGloss: 'HELLO',
    displayName: 'Hello',
    englishMeaning: 'Hello; a greeting.',
    hindiMeaning: 'हेलो',
    categoryId: 'greetings',
    signType: 'unclassified',
    recognitionLabel: null,
    verificationStatus: 'official_dictionary_entry',
    referenceResources: [
      {
        type: 'official-dictionary-entry',
        title: 'ISLRTC / DEPwD dictionary entry — Hello (video reference)',
        url: 'https://divyangjan.depwd.gov.in/islrtc/search.php?type=list&id=1571&search=Hello',
        source: 'ISLRTC Indian Sign Language Dictionary, hosted by DEPwD, Government of India',
      },
    ],
    notes: 'Dictionary entry is the meaning reference. This catalog record is not connected to a SignSpeak recognition model.',
  },
  {
    id: 'islrtc.dictionary.thank-you.3373',
    islGloss: 'THANK-YOU',
    displayName: 'Thank You',
    englishMeaning: 'Thank you; an expression of gratitude.',
    hindiMeaning: 'धन्यवाद',
    categoryId: 'everyday',
    signType: 'unclassified',
    recognitionLabel: null,
    verificationStatus: 'official_dictionary_entry',
    referenceResources: [
      {
        type: 'official-dictionary-entry',
        title: 'ISLRTC / DEPwD dictionary entry — Thank You (video reference)',
        url: 'https://divyangjan.depwd.gov.in/islrtc/search.php?type=list&id=3373&search=Thank%20You',
        source: 'ISLRTC Indian Sign Language Dictionary, hosted by DEPwD, Government of India',
      },
      {
        type: 'official-dictionary-entry-hindi',
        title: 'ISLRTC Hindi dictionary entry — धन्यवाद',
        url: 'https://divyangjan.depwd.gov.in/islrtc/hindi/search.php?type=list&id=3373&search=Thank%20You',
        source: 'ISLRTC Indian Sign Language Dictionary, Hindi edition',
      },
    ],
    notes: 'Term and Hindi equivalent are listed in the official dictionary. This catalog record is not connected to a SignSpeak recognition model.',
  },
  {
    id: 'islrtc.dictionary.help.1573',
    islGloss: 'HELP',
    displayName: 'Help',
    englishMeaning: 'Help; assistance.',
    hindiMeaning: null,
    categoryId: 'everyday',
    signType: 'unclassified',
    recognitionLabel: null,
    verificationStatus: 'official_dictionary_entry',
    referenceResources: [
      {
        type: 'official-dictionary-entry',
        title: 'ISLRTC / DEPwD dictionary entry — Help (video reference)',
        url: 'https://divyangjan.depwd.gov.in/islrtc/search.php?type=list&id=1573&search=Help',
        source: 'ISLRTC Indian Sign Language Dictionary, hosted by DEPwD, Government of India',
      },
    ],
    notes: 'Dictionary entry is a reference only. It does not validate the existing SignSpeak fist-to-help shortcut.',
  },
  {
    id: 'legacy.pose.open-palm.v1',
    islGloss: null,
    displayName: 'Open Palm (legacy pose)',
    englishMeaning: 'Legacy app output: “Hello”. This pose-to-word mapping has not been verified as an ISL sign.',
    hindiMeaning: null,
    categoryId: 'greetings',
    signType: 'static',
    recognitionLabel: 'hello',
    verificationStatus: 'unverified_legacy_pose',
    referenceResources: [],
    notes: 'Existing handshape classifier label only; not an ISL gloss or ISL movement description.',
  },
  {
    id: 'legacy.pose.thumbs-up.v1',
    islGloss: null,
    displayName: 'Thumbs Up (legacy pose)',
    englishMeaning: 'Legacy app output: “Yes”. This pose-to-word mapping has not been verified as an ISL sign.',
    hindiMeaning: null,
    categoryId: 'everyday',
    signType: 'static',
    recognitionLabel: 'yes',
    verificationStatus: 'unverified_legacy_pose',
    referenceResources: [],
    notes: 'Existing handshape classifier label only; not an ISL gloss or ISL movement description.',
  },
  {
    id: 'legacy.pose.peace.v1',
    islGloss: null,
    displayName: 'Two-Finger V (legacy pose)',
    englishMeaning: 'Legacy app output: “Peace”. This pose-to-word mapping has not been verified as an ISL sign.',
    hindiMeaning: null,
    categoryId: 'everyday',
    signType: 'static',
    recognitionLabel: 'peace',
    verificationStatus: 'unverified_legacy_pose',
    referenceResources: [],
    notes: 'Existing handshape classifier label only; not an ISL gloss or ISL movement description.',
  },
  {
    id: 'legacy.pose.point.v1',
    islGloss: null,
    displayName: 'Index Point (legacy pose)',
    englishMeaning: 'Legacy app output: “I need this”. This pose-to-word mapping has not been verified as an ISL sign.',
    hindiMeaning: null,
    categoryId: 'everyday',
    signType: 'static',
    recognitionLabel: 'point',
    verificationStatus: 'unverified_legacy_pose',
    referenceResources: [],
    notes: 'Existing handshape classifier label only; not an ISL gloss or ISL movement description.',
  },
  {
    id: 'legacy.pose.closed-fist.v1',
    islGloss: null,
    displayName: 'Closed Fist (legacy pose)',
    englishMeaning: 'Legacy app output: “I need help”. This pose-to-word mapping has not been verified as an ISL sign.',
    hindiMeaning: null,
    categoryId: 'emergencies',
    signType: 'static',
    recognitionLabel: 'fist',
    verificationStatus: 'unverified_legacy_pose',
    referenceResources: [],
    notes: 'Existing handshape classifier label only; not an ISL gloss or ISL movement description.',
  },
]

export const ISL_VOCABULARY_BY_ID = Object.fromEntries(
  ISL_VOCABULARY.map((item) => [item.id, item])
)

export const ISL_VOCABULARY_BY_RECOGNITION_LABEL = Object.fromEntries(
  ISL_VOCABULARY
    .filter((item) => item.recognitionLabel)
    .map((item) => [item.recognitionLabel, item])
)

/** Resolve either a canonical vocabulary ID or a legacy classifier label. */
export function resolveVocabularyItem({ vocabularyId, recognitionLabel } = {}) {
  if (vocabularyId && ISL_VOCABULARY_BY_ID[vocabularyId]) {
    return ISL_VOCABULARY_BY_ID[vocabularyId]
  }
  return recognitionLabel ? ISL_VOCABULARY_BY_RECOGNITION_LABEL[recognitionLabel] || null : null
}

export const OFFICIAL_ISL_DICTIONARY = {
  title: 'Indian Sign Language Dictionary',
  organization: 'Indian Sign Language Research and Training Centre (ISLRTC), DEPwD, Government of India',
  website: 'https://divyangjan.depwd.gov.in/islrtc/',
  dataset: 'https://data.gov.in/catalog/indian-sign-language-dictionary',
  note: 'Dictionary records and their reference resources are distinct from SignSpeak model training or recognition validation.',
}
