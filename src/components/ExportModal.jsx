import { useEffect, useState } from 'react'
import './ExportModal.css'

const AREA_LABELS = {
  home: 'Home Grid',
  sidebar: 'Sidebar / Up Next',
  search: 'Search Results',
}

const PRESETS = [
  { key: 'natural', label: 'Natural size', hint: 'No crop — the area as-is' },
  { key: '16:9', label: '16:9', hint: '1280 × 720' },
  { key: '4:3', label: '4:3', hint: '1024 × 768' },
  { key: '1:1', label: '1:1', hint: '1080 × 1080' },
]

function ExportModal({ open, onClose, view, title, onExport }) {
  const [area, setArea] = useState('home')
  const [preset, setPreset] = useState('16:9')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(null)

  useEffect(() => {
    if (!open) return
    const onKey = (e) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onClose])

  // Default to the view that is actually visible when the modal opens.
  useEffect(() => {
    if (!open) return
    setArea(view === 'home' ? 'home' : view === 'sidebar' ? 'sidebar' : 'search')
  }, [open, view])

  if (!open) return null

  const areaOptions = [
    { key: view, label: AREA_LABELS[view] },
    { key: 'full', label: 'Full Page' },
  ]

  const handleExport = async () => {
    setError(null)
    setBusy(true)
    try {
      await onExport(area, preset)
      onClose()
    } catch (e) {
      setError(e.message || 'Export failed')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="export-backdrop" onClick={onClose}>
      <div className="export-panel" onClick={(e) => e.stopPropagation()}>
        <div className="export-header">
          <h2>Export photo</h2>
          <button className="export-close" aria-label="Close" onClick={onClose}>×</button>
        </div>

        <div className="export-section">
          <h3 className="export-subhead">Area to capture</h3>
          <div className="export-options">
            {areaOptions.map(({ key, label }) => (
              <label key={key} className={`export-option ${area === key ? 'active' : ''}`}>
                <input
                  type="radio"
                  name="export-area"
                  value={key}
                  checked={area === key}
                  onChange={() => setArea(key)}
                />
                <span>{label}</span>
              </label>
            ))}
          </div>
        </div>

        <div className="export-section">
          <h3 className="export-subhead">Resolution</h3>
          <div className="export-options">
            {PRESETS.map(({ key, label, hint }) => (
              <label key={key} className={`export-option ${preset === key ? 'active' : ''}`}>
                <input
                  type="radio"
                  name="export-preset"
                  value={key}
                  checked={preset === key}
                  onChange={() => setPreset(key)}
                />
                <span>
                  {label}
                  <span className="export-hint">{hint}</span>
                </span>
              </label>
            ))}
          </div>
        </div>

        {error && <p className="export-error">{error}</p>}

        <button className="export-btn" disabled={busy} onClick={handleExport}>
          {busy ? 'Exporting…' : 'Export photo'}
        </button>
      </div>
    </div>
  )
}

export default ExportModal
