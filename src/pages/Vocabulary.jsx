import { useMemo, useState } from 'react'
import Icon from '../components/Icon.jsx'
import Notice from '../components/Notice.jsx'
import {
  ISL_CATEGORIES,
  ISL_VOCABULARY,
  OFFICIAL_ISL_DICTIONARY,
} from '../data/islVocabulary.js'
import './Vocabulary.css'

const ALL_CATEGORY = { id: 'all', label: 'All signs', icon: '✳️' }

function statusLabel(status) {
  if (status === 'official_dictionary_entry') return 'Official dictionary entry'
  if (status === 'community_verified') return 'Community verified'
  if (status === 'model_validated') return 'Model validated'
  return 'Unverified legacy pose'
}

function categoryName(id) {
  return ISL_CATEGORIES.find((category) => category.id === id)?.label || id
}

function signTypeLabel(type) {
  if (type === 'static') return 'Static pose'
  if (type === 'dynamic') return 'Dynamic sign'
  return 'Not classified yet'
}

export default function Vocabulary() {
  const [activeCategory, setActiveCategory] = useState('all')
  const [query, setQuery] = useState('')

  const counts = useMemo(() => {
    const result = Object.fromEntries(ISL_CATEGORIES.map(({ id }) => [id, 0]))
    ISL_VOCABULARY.forEach((item) => { result[item.categoryId] = (result[item.categoryId] || 0) + 1 })
    return result
  }, [])

  const results = useMemo(() => {
    const normalizedQuery = query.trim().toLocaleLowerCase()
    return ISL_VOCABULARY.filter((item) => {
      const matchesCategory = activeCategory === 'all' || item.categoryId === activeCategory
      const searchText = [
        item.id,
        item.islGloss,
        item.displayName,
        item.englishMeaning,
        item.hindiMeaning,
        item.recognitionLabel,
        categoryName(item.categoryId),
      ].filter(Boolean).join(' ').toLocaleLowerCase()
      return matchesCategory && (!normalizedQuery || searchText.includes(normalizedQuery))
    })
  }, [activeCategory, query])

  const officialCount = ISL_VOCABULARY.filter((item) => item.verificationStatus === 'official_dictionary_entry').length
  const legacyCount = ISL_VOCABULARY.filter((item) => item.verificationStatus === 'unverified_legacy_pose').length

  return (
    <div className="page vocabulary">
      <div className="wrap wrap-wide">
        <header className="vocab__header">
          <div>
            <span className="pill pill-cyan vocab__eyebrow">
              <span className="dot" style={{ color: 'var(--cyan)' }} />
              ISL vocabulary foundation
            </span>
            <h1 className="vocab__title">A vocabulary built on <span className="gradient-text">trust</span></h1>
            <p className="lead vocab__lead">
              Browse a growing, traceable sign catalog. Dictionary references, app labels and
              recognition-model mappings are kept separate so an unverified pose is never presented
              as authentic Indian Sign Language.
            </p>
          </div>
          <a className="btn btn-ghost vocab__source-cta" href={OFFICIAL_ISL_DICTIONARY.website} target="_blank" rel="noreferrer">
            <Icon name="globe" size={16} />
            Open official ISLRTC dictionary
            <Icon name="arrow" size={14} />
          </a>
        </header>

        <section className="vocab__stats" aria-label="Vocabulary summary">
          <div className="card vocab__stat"><strong>{ISL_VOCABULARY.length}</strong><span>catalog records</span></div>
          <div className="card vocab__stat"><strong>{officialCount}</strong><span>official dictionary reference</span></div>
          <div className="card vocab__stat"><strong>{legacyCount}</strong><span>legacy poses · unverified as ISL</span></div>
          <div className="card vocab__stat"><strong>{ISL_CATEGORIES.length}</strong><span>vocabulary categories</span></div>
        </section>

        <Notice>
          <p>
            <strong>Vocabulary is not model training.</strong> This catalog is a reference layer for
            Indian Sign Language terms and stays separate from recognition. The webcam recogniser has
            its own trained ASL fingerspelling model (26 letters) and a small set of whole-hand phrase
            signs — see <strong>Practice</strong> and <strong>Live Recognition</strong> for those.
          </p>
        </Notice>

        <section className="vocab__browser" aria-label="Browse vocabulary">
          <div className="vocab__tools">
            <div>
              <span className="label">Explore the catalog</span>
              <h2>Find a sign or meaning</h2>
            </div>
            <label className="vocab__search">
              <Icon name="search" size={17} />
              <input
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search gloss, English, Hindi…"
                aria-label="Search vocabulary"
              />
              {query && <button type="button" onClick={() => setQuery('')} aria-label="Clear search">×</button>}
            </label>
          </div>

          <div className="vocab__categories" role="tablist" aria-label="Vocabulary categories">
            {[ALL_CATEGORY, ...ISL_CATEGORIES].map((category) => (
              <button
                key={category.id}
                type="button"
                role="tab"
                aria-selected={activeCategory === category.id}
                className={`vocab__category ${activeCategory === category.id ? 'is-active' : ''}`}
                onClick={() => setActiveCategory(category.id)}
              >
                <span aria-hidden="true">{category.icon}</span>
                {category.label}
                <span className="vocab__category-count">{category.id === 'all' ? ISL_VOCABULARY.length : counts[category.id]}</span>
              </button>
            ))}
          </div>

          <div className="vocab__result-head" aria-live="polite">
            <span>{results.length} {results.length === 1 ? 'entry' : 'entries'}</span>
            <span>{activeCategory === 'all' ? 'All categories' : categoryName(activeCategory)}</span>
          </div>

          {results.length ? (
            <div className="vocab__grid">
              {results.map((item) => (
                <article className="card card-pad vocab__card" key={item.id}>
                  <div className="vocab__card-top">
                    <span className={`vocab__status ${item.verificationStatus === 'official_dictionary_entry' ? 'is-official' : 'is-unverified'}`}>
                      <span className="vocab__status-dot" />
                      {statusLabel(item.verificationStatus)}
                    </span>
                    <span className="vocab__type">{signTypeLabel(item.signType)}</span>
                  </div>
                  <div className="vocab__card-title">
                    <div>
                      <span className="label">{item.islGloss ? 'ISLRTC dictionary term' : 'Legacy app pose · not an ISL gloss'}</span>
                      <h3>{item.islGloss || item.displayName}</h3>
                    </div>
                    <span className="vocab__category-icon" aria-hidden="true">
                      {ISL_CATEGORIES.find((category) => category.id === item.categoryId)?.icon || '✳️'}
                    </span>
                  </div>
                  <dl className="vocab__meanings">
                    <div><dt>English meaning</dt><dd>{item.englishMeaning}</dd></div>
                    {item.hindiMeaning && <div><dt>Hindi meaning</dt><dd lang="hi">{item.hindiMeaning}</dd></div>}
                    <div><dt>Category</dt><dd>{categoryName(item.categoryId)}</dd></div>
                    {item.recognitionLabel && <div><dt>Current recognizer label</dt><dd><code>{item.recognitionLabel}</code></dd></div>}
                  </dl>
                  {item.notes && <p className="vocab__note">{item.notes}</p>}
                  <footer className="vocab__card-footer">
                    <code className="vocab__id" title={item.id}>{item.id}</code>
                    {item.referenceResources.length ? item.referenceResources.map((resource) => (
                      <a key={resource.url} href={resource.url} target="_blank" rel="noreferrer" className="vocab__resource">
                        <Icon name="play" size={14} />
                        View official reference
                        <Icon name="arrow" size={13} />
                      </a>
                    )) : <span className="vocab__no-resource">No verified reference linked</span>}
                  </footer>
                </article>
              ))}
            </div>
          ) : (
            <div className="card vocab__empty">
              <span className="vocab__empty-icon">{query ? '⌕' : '✳️'}</span>
              <h3>{query ? 'No matching entries' : 'This category is ready to grow'}</h3>
              <p>{query ? 'Try another search or clear the current filter.' : 'No terms have been added here yet. New entries should include a traceable reference and an explicit review status.'}</p>
              {query && <button type="button" className="btn btn-ghost btn-sm" onClick={() => setQuery('')}>Clear search</button>}
            </div>
          )}
        </section>

        <section className="vocab__method card card-pad">
          <div className="vocab__method-icon"><Icon name="lock" size={19} /></div>
          <div>
            <span className="label">Reference & verification</span>
            <h2>Source signs from the Deaf community</h2>
            <p>
              The Government of India’s ISLRTC dictionary is the reference point for dictionary
              entries. The official dictionary presents sign videos with English/Hindi equivalents;
              SignSpeak does not infer gesture authenticity from an English word or handshape alone.
              New entries should retain their source and stay unclassified until their movement is
              reviewed.
            </p>
            <a href="https://islrtc.nic.in/faq/" target="_blank" rel="noreferrer" className="vocab__method-link">
              About the ISLRTC dictionary <Icon name="arrow" size={14} />
            </a>
          </div>
        </section>
      </div>
    </div>
  )
}
