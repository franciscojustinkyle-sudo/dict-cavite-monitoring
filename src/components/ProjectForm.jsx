import { useState } from 'react'
import { CATEGORIES, STATUSES } from '../lib/rules.js'
import { MUNICIPALITIES } from '../data/municipalities.js'

export default function ProjectForm({ project, restricted = false, onCancel, onSubmit }) {
  const [form, setForm] = useState(() => ({
    id: project?.id || '',
    name: project?.name || '',
    category: project?.category || CATEGORIES[0],
    municipalityId: project?.municipalityId || MUNICIPALITIES[0]?.id || '',
    status: project?.status || STATUSES[0],
    progress: project?.progress ?? 0,
    budget: project?.budget ?? 0,
    spent: project?.spent ?? 0,
    start: project?.start || '',
    end: project?.end || '',
    lead: project?.lead || '',
    notes: project?.notes || '',
    location: project?.location || '',
    description: project?.description || project?.notes || '',
    latitude: project?.latitude ?? '',
    longitude: project?.longitude ?? '',
  }))
  const [error, setError] = useState('')

  const update = (field) => (event) => setForm((current) => ({ ...current, [field]: event.target.value }))

  const handleSubmit = (event) => {
    event.preventDefault()
    const progress = Number(form.progress)
    const latitude = form.latitude === '' ? null : Number(form.latitude)
    const longitude = form.longitude === '' ? null : Number(form.longitude)
    if (!restricted && (!form.name.trim() || !form.municipalityId || !form.category)) {
      setError('Project name, category, and municipality are required.')
      return
    }
    if (!Number.isFinite(progress) || progress < 0 || progress > 100) {
      setError('Progress must be between 0 and 100.')
      return
    }
    if ((latitude != null && (latitude < -90 || latitude > 90)) || (longitude != null && (longitude < -180 || longitude > 180))) {
      setError('Enter valid latitude and longitude coordinates.')
      return
    }
    onSubmit?.({
      ...form,
      name: form.name.trim(),
      lead: form.lead.trim(),
      notes: form.notes.trim(),
      description: form.description.trim(),
      location: form.location.trim(),
      progress,
      latitude,
      longitude,
    })
  }

  return (
    <form className="form" onSubmit={handleSubmit}>
      {restricted && <p className="form__note">Your account can update status and progress only.</p>}
      <label className="field">
        <span className="field__label">Project name</span>
        <input value={form.name} onChange={update('name')} required={!restricted} disabled={restricted} />
      </label>
      <div className="form__row">
        <label className="field">
          <span className="field__label">Category</span>
          <select value={form.category} onChange={update('category')} disabled={restricted}>
            {CATEGORIES.map((item) => <option key={item} value={item}>{item}</option>)}
          </select>
        </label>
        <label className="field">
          <span className="field__label">Municipality</span>
          <select value={form.municipalityId} onChange={update('municipalityId')} disabled={restricted}>
            {MUNICIPALITIES.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
          </select>
        </label>
      </div>
      <label className="field">
        <span className="field__label">Location</span>
        <input value={form.location} onChange={update('location')} disabled={restricted} placeholder="Exact address or location" />
      </label>
      <div className="form__row">
        <label className="field">
          <span className="field__label">Latitude</span>
          <input type="number" min="-90" max="90" step="any" value={form.latitude} onChange={update('latitude')} disabled={restricted} />
        </label>
        <label className="field">
          <span className="field__label">Longitude</span>
          <input type="number" min="-180" max="180" step="any" value={form.longitude} onChange={update('longitude')} disabled={restricted} />
        </label>
      </div>
      <div className="form__row">
        <label className="field">
          <span className="field__label">Status</span>
          <select value={form.status} onChange={update('status')}>
            {STATUSES.map((item) => <option key={item} value={item}>{item}</option>)}
          </select>
        </label>
        <label className="field">
          <span className="field__label">Progress (%)</span>
          <input type="number" min="0" max="100" value={form.progress} onChange={update('progress')} />
        </label>
      </div>
      <div className="form__row">
        <label className="field">
          <span className="field__label">Budget (PHP)</span>
          <input type="number" min="0" step="0.01" value={form.budget} onChange={update('budget')} disabled={restricted} />
        </label>
        <label className="field">
          <span className="field__label">Spent (PHP)</span>
          <input type="number" min="0" step="0.01" value={form.spent} onChange={update('spent')} disabled={restricted} />
        </label>
      </div>
      <div className="form__row">
        <label className="field">
          <span className="field__label">Start date</span>
          <input type="date" value={form.start} onChange={update('start')} disabled={restricted} />
        </label>
        <label className="field">
          <span className="field__label">Deadline</span>
          <input type="date" value={form.end} onChange={update('end')} disabled={restricted} />
        </label>
      </div>
      <label className="field">
        <span className="field__label">Project lead</span>
        <input value={form.lead} onChange={update('lead')} disabled={restricted} />
      </label>
      <label className="field">
        <span className="field__label">Description</span>
        <textarea rows="3" value={form.description} onChange={update('description')} disabled={restricted} />
      </label>
      {error && <p className="field__error">{error}</p>}
      <div className="form__actions">
        <button type="button" className="btn" onClick={onCancel}>Cancel</button>
        <button type="submit" className="btn btn--primary">{project ? 'Save changes' : 'Add project'}</button>
      </div>
    </form>
  )
}
