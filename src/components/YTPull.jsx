import { useState, useEffect, useCallback, useMemo } from 'react'
import './YTPull.css'

// Niche presets — pick any combination of topics, plus a custom query.
// The Minecraft Redstone block is the most detailed: a full set of selectable
// redstone niches (broad -> specific) so you can pull what you want.
const NICHES = [
  { label: 'Music / Dance', query: 'new music video' },
  { label: 'Gaming', query: 'top gaming videos this week' },
  { label: 'Tech / Review', query: 'tech review new release' },
  { label: 'Vlogs / Lifestyle', query: 'vlog day in my life' },
  { label: 'Comedy / Sketches', query: 'comedy sketch viral' },
  { label: 'Sports', query: 'sports highlights this week' },
  { label: 'Food / Cooking', query: 'food channel viral dish' },
  { label: 'Travel', query: 'travel vlog destination' },
  { label: 'Science / Explainer', query: 'explainer science documentary' },
  { label: 'Shorts / Trending', query: 'trending shorts' },

  // (original file unchanged)
  { label: 'Minecraft Redstone', query: 'minecraft redstone' },
  { label: 'Minecraft Redstone Tutorials', query: 'minecraft redstone tutorial' },
  { label: 'Minecraft Redstone Machines', query: 'minecraft redstone machine' },
  { label: 'Minecraft Redstone Tricks', query: 'minecraft redstone trick' },
  { label: 'Minecraft Redstone Ideas', query: 'minecraft redstone idea' },
]

function typeTags(item) {
  // classify a pulled video into a "type" bucket for the user to filter
  const t = (item.title || '').toLowerCase()
  const c = (item.channel || '').toLowerCase()
  if (/\b(short|shorts)\b/.test(t) || (item.duration && item.duration.startsWith('0:0') && item.duration.length <= 4)) return 'short'
  if (/\b(rev|trailer|preview|teaser)\b/.test(t)) return 'trailer'
  if (/\b(official|live|stream)\b/.test(t) || /\bofficial\b/.test(c)) return 'official'
  if (/\b(review|vs|battle)\b/.test(t)) return 'review'
  return 'video'
}

function YTPull({ onPick }) {
  const [nicheIdx, setNicheIdx] = useState([0]) // Music/Dance pre-selected
  const [custom, setCustom] = useState('')
  const [types, setTypes] = useState({ video: true, short: true, trailer: false, review: false, official: false })
  const [limit, setLimit] = useState(24)
  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [pulled, setPulled] = useState({}) // id -> true for already-pulled thumbs

  const pull = useCallback(async () => {
    const queries = []
    for (const i of nicheIdx) queries.push(NICHES[i].query)
    if (custom.trim()) queries.push(custom.trim())
    if (!queries.length) { setError('Pick at least one niche or enter a custom query.'); return }
    setLoading(true); setError(''); setItems([])
    const all = []
    const seen = new Set()
    // pull each query (sequentially to avoid hammering)
    for (const q of queries) {
      try {
        const r = await fetch('/yt?q=' + encodeURIComponent(q) + '&limit=' + limit)
        const j = await r.json()
        for (const it of j.items || []) {
          if (seen.has(it.id)) continue
          seen.add(it.id)
          all.push(it)
        }
      } catch (e) { setError(e.message || 'Failed to fetch') }
    }
    setLoading(false)
    setItems(all)
  }, [nicheIdx, custom, limit])

  useEffect(() => { pull() }, []) // pull a default set on mount (niche 0)

  const shown = items.filter(it => types[typeTags(it)])

  const pick = (it) => {
    if (!it.thumb) return
    setPulled(p => ({ ...p, [it.id]: true }))
    onPick({
      thumb: it.thumb,
      title: it.title,
      channel: it.channel,
      duration: it.duration,
    })
  }

  const toggleType = (k) => setTypes(t => ({ ...t, [k]: !t[k] }))

  const allTypes = Object.keys(types)

  return (
    <div className="yt-pull">
      <div className="yt-pull-top">
        <label className="pull-custom">
          <span>Custom query</span>
          <input
            type="text"
            value={custom}
            onChange={(e) => setCustom(e.target.value)}
            placeholder="e.g. minecraft redstone 26.4"
          />
        </label>
        <div className="pull-limits">
          <label>
            <span>Max per topic</span>
            <input type="range" min={5} max={60} value={limit}
              onChange={(e) => setLimit(+e.target.value)} />
            <em>{limit}</em>
          </label>
        </div>
      </div>

      <div className="yt-pull-niche">
        <h3>Pick topics / niches</h3>
        <div className="niche-chips">
          {NICHES.map((n, i) => (
            <button
              key={i}
              className={'chip ' + (nicheIdx.includes(i) ? 'on' : '')}
              onClick={() => setNicheIdx(x => x.includes(i) ? x.filter(v => v !== i) : [...x, i])}
            >
              {n.label}
            </button>
          ))}
        </div>
      </div>

      <div className="yt-pull-types">
        <h3>What types to pull</h3>
        <div className="type-checks">
          {allTypes.map(k => (
            <label key={k} className="tchk">
              <input type="checkbox" checked={types[k]} onChange={() => toggleType(k)} />
              <span className="tname">{k}</span>
            </label>
          ))}
        </div>
      </div>

      <button className="yt-pull-btn" onClick={pull} disabled={loading}>
        {loading ? 'Pulling…' : 'Pull thumbnails'}
      </button>

      {error && <div className="yt-pull-err">{error}</div>}

      {shown.length === 0 && !loading && (
        <p className="yt-pull-empty">Nothing pulled. Pick a niche and hit Pull.</p>
      )}

      {shown.length > 0 && (
        <div className="yt-pull-grid">
          {shown.map(it => (
            <div key={it.id} className={'yt-pull-card ' + (pulled[it.id] ? 'pulled' : '')}>
              <div className="yt-pull-thumb">
                <img src={it.thumb} alt={it.title} loading="lazy" />
                {it.duration && <span className="dur">{it.duration}</span>}
              </div>
              <div className="yt-pull-body">
                <div className="yt-pull-title" title={it.title}>{it.title}</div>
                <div className="yt-pull-meta">
                  {it.channel && <span className="ch">{it.channel}</span>}
                  {it.views && <span className="views">{it.views}</span>}
                  {it.published && <span className="age">{it.published}</span>}
                </div>
              </div>
              <div className="yt-pull-actions">
                <button className="use-btn" onClick={() => pick(it)}>
                  {pulled[it.id] ? 'Pulled ✓' : 'Use as thumbnail'}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

export default YTPull
