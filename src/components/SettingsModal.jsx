import { useEffect } from 'react'
import './SettingsModal.css'

// Settings control the pull (video count) and, for the seeded
// fallback grid, where the user card starts. The Thumbnail Library button
// is surfaced here too for discoverability.
const FIELDS = [
  { key: 'home', label: 'Home Grid' },
  { key: 'sidebar', label: 'Sidebar / Up Next' },
  { key: 'search', label: 'Search Results' },
]

function clamp(v, max) {
  if (!Number.isFinite(v)) return 0
  return Math.min(max, Math.max(0, Math.floor(v)))
}

function SettingsModal({
  open, onClose,
  videoCount, onVideoCountChange,
  initialPosition, onChange, viewCounts,
  onOpenLibrary,
}) {
  useEffect(() => {
    if (!open) return
    const onKey = (e) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onClose])

  if (!open) return null

  const handleCountChange = (raw) => {
    // The /yt endpoint caps at 100; allow 1–100 so the user can pull
    // "every video" up to the practical limit.
    onVideoCountChange(clamp(Number(raw), 100))
  }

  const handleFieldChange = (key, raw) => {
    const max = viewCounts[key]
    const clamped = clamp(Number(raw), max)
    onChange({ ...initialPosition, [key]: clamped })
  }

  return (
    <div className="settings-backdrop" onClick={onClose}>
      <div className="settings-panel" onClick={(e) => e.stopPropagation()}>
        <div className="settings-header">
          <h2>Settings</h2>
          <button className="settings-close" aria-label="Close" onClick={onClose}>×</button>
        </div>

        <div className="settings-section">
          <h3 className="settings-subhead">Pulled videos</h3>

          <div className="settings-field">
            <span className="settings-field-label">
              Video count <span className="settings-range">(1–100)</span>
            </span>
            <input
              type="number"
              min={1}
              max={100}
              value={videoCount}
              onChange={(e) => handleCountChange(e.target.value)}
            />
          </div>
          <p className="settings-hint">
            How many pulled videos to show. Pick a high number (e.g. 50–100) to
            see as many results as the pull can return.
          </p>

          <button className="settings-btn-lib" onClick={onOpenLibrary}>
            Open Thumbnail Library
          </button>
        </div>

        <div className="settings-section">
          <h3 className="settings-subhead">Start position (seeded grid)</h3>
          <p className="settings-intro">
            Where your thumbnail lands on the <em>first</em> upload (or after Clear).
            After that, use the shuffle buttons.
          </p>
          <div className="settings-fields">
            {FIELDS.map(({ key, label }) => {
              const max = viewCounts[key]
              return (
                <label key={key} className="settings-field">
                  <span className="settings-field-label">
                    {label} <span className="settings-range">(0–{max})</span>
                  </span>
                  <input
                    type="number"
                    min={0}
                    max={max}
                    value={initialPosition[key]}
                    onChange={(e) => handleFieldChange(key, e.target.value)}
                  />
                </label>
              )
            })}
          </div>
        </div>

        <p className="settings-tip">
          <strong>Tip:</strong> right-click any video card to instantly place your preview in that slot.
        </p>
      </div>
    </div>
  )
}

export default SettingsModal
