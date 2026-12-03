import { useState } from 'react'
import './YTPullBar.css'
import { CATEGORY_LABELS } from '../videoDatabase.js'

const CATEGORIES = Object.entries(CATEGORY_LABELS).map(([value, label]) => ({ value, label }))

function YTPullBar({ query, onQueryChange, category, onCategoryChange, onPull, loading }) {
  const [flash, setFlash] = useState(false)
  const doPull = () => {
    if (loading) return
    setFlash(true)
    setTimeout(() => setFlash(false), 150)
    onPull()
  }

  return (
    <div className="yt-pull-bar">
      <div className="yt-search-input">
        <input
          type="text"
          value={query}
          onChange={(e) => onQueryChange(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && doPull()}
          placeholder="Search for a video…"
          maxLength={140}
        />
        <button className="yt-search-go" onClick={doPull} disabled={loading} aria-label="Pull">
          {loading ? '…' : 'Pull'}
        </button>
      </div>
      <div className="yt-chip-row">
        {CATEGORIES.map((c) => (
          <button
            key={c.value}
            className={`yt-chip${category === c.value ? ' active' : ''}`}
            onClick={() => onCategoryChange(c.value)}
          >
            {c.label}
          </button>
        ))}
      </div>
    </div>
  )
}

export default YTPullBar
