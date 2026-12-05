import './YTPullBar.css'
import { NICHES } from '../niches.js'

// Video-type filters (from the old pull bar) — which kinds of pulled videos
// to show in the grid.
const TYPE_KEYS = ['video', 'short', 'trailer', 'review', 'official']

// Combined search bar: YT-style query input + niche chips + type filters +
// limit slider. Rendered once by App so it is available on every page; the
// pull logic lives in App (shared across all views).
function SearchBar({
  query, onQueryChange,
  niche, onNicheChange,
  types, onToggleType,
  limit, onLimitChange,
  onPull, loading, error, count,
}) {
  const doPull = () => {
    if (loading) return
    onPull()
  }

  const q = (query || '').trim()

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
        {NICHES.map((n) => (
          <button
            key={n.label}
            className={`yt-chip${niche === n.label ? ' active' : ''}`}
            onClick={() => onNicheChange(n.label)}
          >
            {n.label}
          </button>
        ))}
      </div>

      <div className="yt-pull-controls">
        <div className="type-checks">
          {TYPE_KEYS.map((k) => (
            <label key={k} className="tchk">
              <input type="checkbox" checked={types[k]} onChange={() => onToggleType(k)} />
              <span className="tname">{k}</span>
            </label>
          ))}
        </div>
        <label className="pull-limit">
          <span>Max per topic</span>
          <input
            type="range"
            min={1}
            max={100}
            value={limit}
            onChange={(e) => onLimitChange(+e.target.value)}
          />
          <em>{limit}</em>
        </label>
      </div>

      <div className="yt-pull-status">
        {loading && <span className="status loading">Pulling from YouTube…</span>}
        {!loading && count > 0 && (
          <span className="status">
            Pulled {count} video(s)
            {q && <> for &ldquo;{q}&rdquo;</>}
            {!q && niche !== 'All' && <> in {niche}</>}
            &mdash; click any card to use its thumbnail.
          </span>
        )}
        {!loading && count === 0 && !error && (
          <span className="status muted">
            Type a search or pick a niche above; it auto-pulls into the grid.
          </span>
        )}
        {error && <span className="status error">{error}</span>}
      </div>
    </div>
  )
}

export default SearchBar
