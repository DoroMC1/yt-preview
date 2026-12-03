import { useState, useEffect, useCallback } from 'react'
import YTPullBar from './YTPullBar'
import PullCard from './PullCard'
import { toCards } from '../videoDatabase.js'
import './YTPullHome.css'

// Category key -> broad search term (so picking a chip works like YT home).
const CATEGORY_TERMS = {
  '10': 'music',
  '20': 'film and video',
  '30': 'animation',
  '36': 'video games',
  '40': 'science and tech',
  '42': 'cars',
  '43': 'pets and animals',
  '45': 'people and beauty',
  '46': 'sports',
  '48': 'travel',
  'mc': 'minecraft redstone',
  'mct': 'minecraft redstone tutorial',
  'mcm': 'minecraft redstone machine',
  'mcr': 'minecraft redstone trick',
  'mci': 'minecraft redstone idea',
}

function YTPullHome({ onPick }) {
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState('')
  const [items, setItems] = useState([])
  const [count, setCount] = useState(0)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [pickedId, setPickedId] = useState('')

  const pull = useCallback(async () => {
    if (loading) return
    const term = (query || '').trim() || CATEGORY_TERMS[category] || 'trending'
    if (!term) { setError('Pick a category or type a search.'); return }
    setLoading(true)
    setError('')
    setItems([])
    try {
      const r = await fetch('/yt?q=' + encodeURIComponent(term) + '&limit=40')
      const j = await r.json()
      if (j.error) throw new Error(j.error)
      const cards = toCards(j.items || [])
      setItems(cards)
      setCount((j.items || []).length)
    } catch (e) {
      setError(e.message || 'Failed to fetch YouTube results')
    } finally {
      setLoading(false)
    }
  }, [query, category, loading])

  // Auto-pull like YT search: debounced on search text / category change.
  useEffect(() => {
    const t = setTimeout(() => { pull() }, 450)
    return () => clearTimeout(t)
  }, [query, category])

  const doPull = () => { pull() }
  const handlePick = (it) => {
    if (!it || !it.thumbnailUrl) return
    setPickedId(it.id)
    onPick(it)
  }

  const q = (query || '').trim()

  return (
    <main className="yt-pull-home">
      <YTPullBar
        query={query}
        onQueryChange={setQuery}
        category={category}
        onCategoryChange={setCategory}
        onPull={doPull}
        loading={loading}
      />

      <div className="yt-pull-status">
        {loading && <span className="status loading">Pulling from YouTube…</span>}
        {!loading && items.length > 0 && (
          <span className="status">
            Pulled {count} video(s)
            {q && <> for &ldquo;{q}&rdquo;</>}
            {category && !q && <> in {CATEGORY_TERMS[category]}</>}
            &mdash; click any card to use its thumbnail.
          </span>
        )}
        {!loading && items.length === 0 && !error && (
          <span className="status muted">
            Type a search or pick a category above; it auto-pulls into the grid.
          </span>
        )}
        {error && <span className="status error">{error}</span>}
      </div>

      <div className="video-grid">
        {items.map((it, i) => (
          <PullCard
            key={it.id + '-' + i}
            item={it}
            picked={pickedId === it.id}
            onPick={handlePick}
          />
        ))}
      </div>
    </main>
  )
}

export default YTPullHome
