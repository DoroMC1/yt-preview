import { avatarColor } from '../avatarColor.js'
import './CompareView.css'

// Compare view: show several of your own thumbnails side by side, each rendered
// as a YouTube video card using the current video's title/channel/duration so
// you can judge the thumbnails themselves.
function CompareView({ items, onRemove, onClearAll, onAdd, title, duration, channel }) {
  return (
    <main className="compare-view">
      <div className="compare-header">
        <div>
          <h2>Compare thumbnails</h2>
          <p className="compare-hint">
            All cards use the current video's title and channel, so you can compare the thumbnails themselves.
          </p>
        </div>
        <div className="compare-actions">
          <button className="compare-add-btn" onClick={onAdd}>
            Add thumbnails
          </button>
          <button
            className="compare-clear-btn"
            disabled={items.length === 0}
            onClick={onClearAll}
          >
            Clear all
          </button>
        </div>
      </div>

      {items.length === 0 ? (
        <div className="compare-empty">
          <p>No thumbnails to compare yet.</p>
          <p>
            Add two or more from your library — open the Library icon in the header and click
            “Add to compare” on each thumbnail.
          </p>
        </div>
      ) : (
        <div className="compare-grid">
          {items.map((item) => (
            <article key={item.id} className="video-card compare-card">
              <div className="thumbnail-wrapper">
                <div className="thumbnail">
                  <img src={item.dataUrl} alt={item.name || 'thumbnail'} loading="lazy" />
                </div>
                <span className="duration-badge">{duration}</span>
              </div>
              <div className="video-info">
                <div className="channel-avatar" style={{ background: avatarColor(channel) }}>
                  {(channel?.[0] || 'Y').toUpperCase()}
                </div>
                <div className="video-meta">
                  <h3 className="video-title">{title}</h3>
                  <p className="channel-name">{channel}</p>
                  <p className="video-stats">{item.name || 'thumbnail'}</p>
                </div>
              </div>
              <button
                className="compare-remove-btn"
                onClick={() => onRemove(item.id)}
                aria-label={`Remove ${item.name || 'thumbnail'} from comparison`}
              >
                ×
              </button>
            </article>
          ))}
        </div>
      )}
    </main>
  )
}

export default CompareView
