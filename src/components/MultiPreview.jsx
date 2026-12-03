import { useState } from 'react'
import './MultiPreview.css'
import { formatViews } from '../videoDatabase.js'

function MultiPreview({ items, onRemove, onOpenLibrary }) {
  const [selected, setSelected] = useState(null)

  return (
    <div className="mp-wrap">
      <div className="mp-header">
        <h2>Thumbnail Library</h2>
        <div className="mp-header-actions">
          <button className="mp-add-btn" onClick={onOpenLibrary}>
            Add new thumbnail
          </button>
          <button className="mp-clear-btn" disabled={items.length === 0} onClick={() => items.forEach((it) => onRemove(it.id))}>
            Clear all
          </button>
        </div>
      </div>

      {items.length === 0 ? (
        <div className="mp-empty">
          <p>Your thumbnail library is empty.</p>
          <p>Add a thumbnail from the Library icon in the header.</p>
        </div>
      ) : (
        <div className="mp-grid">
          {items.map((item, idx) => (
            <div
              key={item.id}
              className={`mp-thumb ${selected === idx ? 'mp-selected' : ''}`}
              onClick={() => setSelected(idx)}
              title={item.title || item.originalName || 'Thumbnail'}
            >
              <img
                src={item.url}
                alt={item.title || item.originalName || 'Thumbnail'}
                loading="lazy"
              />
              <div className="mp-thumb-info">
                <h3 className="mp-thumb-title">{item.title || item.originalName}</h3>
                {item.channel && <p className="mp-thumb-channel">{item.channel}</p>}
                {item.viewCount && <p className="mp-thumb-stats">{formatViews(item.viewCount)}</p>}
              </div>
              <button
                className="mp-remove-btn"
                onClick={(e) => {
                  e.stopPropagation()
                  onRemove(item.id)
                }}
                aria-label="Remove thumbnail"
              >
                ×
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

export default MultiPreview
