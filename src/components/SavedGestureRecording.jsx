import { useState } from 'react'
import { ISL_CATEGORIES } from '../data/islVocabulary.js'
import Icon from './Icon.jsx'
import LandmarkSequencePlayer from './LandmarkSequencePlayer.jsx'
import './SavedGestureRecording.css'

function durationLabel(milliseconds) {
  return `${(milliseconds / 1000).toFixed(1)} sec`
}

function RecordingFields({ value, onChange, prefix }) {
  const field = (name, label, options = {}) => (
    <label className="dgs-field">
      <span>{label}{options.required ? ' *' : ''}</span>
      <input
        type="text"
        value={value[name] || ''}
        maxLength={options.maxLength || 240}
        required={options.required}
        placeholder={options.placeholder || ''}
        onChange={(event) => onChange({ ...value, [name]: event.target.value })}
        aria-label={`${prefix} ${label}`}
      />
    </label>
  )

  return (
    <div className="dgs-edit-fields">
      {field('name', 'Gesture name', { required: true, maxLength: 120, placeholder: 'Name this movement' })}
      {field('englishMeaning', 'English meaning', { required: true, placeholder: 'Meaning entered by you' })}
      {field('hindiMeaning', 'Hindi meaning (optional)', { placeholder: 'हिंदी अर्थ' })}
      <label className="dgs-field">
        <span>Category *</span>
        <select value={value.categoryId || ''} required onChange={(event) => onChange({ ...value, categoryId: event.target.value })} aria-label={`${prefix} Category`}>
          <option value="">Choose a category</option>
          {ISL_CATEGORIES.map((category) => <option key={category.id} value={category.id}>{category.label}</option>)}
        </select>
      </label>
      <label className="dgs-field dgs-field--wide">
        <span>Movement notes (optional)</span>
        <textarea
          value={value.notes || ''}
          maxLength={2000}
          rows={3}
          placeholder="Describe how the movement changes over time; do not treat this as an automatic ISL interpretation."
          onChange={(event) => onChange({ ...value, notes: event.target.value })}
          aria-label={`${prefix} Movement notes`}
        />
      </label>
    </div>
  )
}

export default function SavedGestureRecording({ recording, onUpdate, onDelete }) {
  const [editing, setEditing] = useState(false)
  const [value, setValue] = useState(recording)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const category = ISL_CATEGORIES.find((item) => item.id === recording.categoryId)

  const save = async (event) => {
    event.preventDefault()
    setSaving(true)
    setError('')
    try {
      await onUpdate(recording.id, {
        name: value.name.trim(),
        englishMeaning: value.englishMeaning.trim(),
        hindiMeaning: value.hindiMeaning.trim(),
        categoryId: value.categoryId,
        notes: value.notes.trim(),
      })
      setEditing(false)
    } catch (saveError) {
      setError(saveError.message || 'Could not update this local recording.')
    } finally {
      setSaving(false)
    }
  }

  const cancelEdit = () => {
    setValue(recording)
    setError('')
    setEditing(false)
  }

  return (
    <article className="card card-pad dgs-saved-card">
      <div className="dgs-saved-card__head">
        <div className="dgs-saved-card__heading">
          <span className="dgs-verified-label"><span /> User supplied · not verified as ISL</span>
          <h3>{recording.name}</h3>
          <p>{recording.englishMeaning}{recording.hindiMeaning ? ` · ${recording.hindiMeaning}` : ''}</p>
        </div>
        <span className="dgs-saved-card__category">{category?.icon} {category?.label || 'Uncategorised'}</span>
      </div>

      <div className="dgs-saved-card__stats">
        <span><Icon name="layers" size={14} /> {recording.frameCount || recording.frames.length} frames</span>
        <span><Icon name="bolt" size={14} /> {durationLabel(recording.durationMs)}</span>
        <span>{new Date(recording.createdAt).toLocaleDateString()}</span>
      </div>

      {recording.notes && <p className="dgs-saved-card__notes">{recording.notes}</p>}
      <LandmarkSequencePlayer frames={recording.frames} durationMs={recording.durationMs} label={recording.name} />

      {editing ? (
        <form className="dgs-saved-card__edit" onSubmit={save}>
          <RecordingFields value={value} onChange={setValue} prefix="Edit" />
          {error && <p className="dgs-form-error" role="alert">{error}</p>}
          <div className="dgs-saved-card__actions">
            <button type="button" className="btn btn-ghost btn-sm" onClick={cancelEdit}>Cancel</button>
            <button type="submit" className="btn btn-primary btn-sm" disabled={saving || !value.name.trim() || !value.englishMeaning.trim() || !value.categoryId}>
              {saving ? 'Saving…' : 'Save changes'}
            </button>
          </div>
        </form>
      ) : (
        <div className="dgs-saved-card__actions">
          <button type="button" className="btn btn-ghost btn-sm" onClick={() => setEditing(true)}>
            <Icon name="spark" size={14} /> Rename / edit labels
          </button>
          <button type="button" className="btn btn-ghost btn-sm dgs-delete" onClick={() => onDelete(recording)}>
            <Icon name="close" size={14} /> Delete
          </button>
        </div>
      )}
    </article>
  )
}
