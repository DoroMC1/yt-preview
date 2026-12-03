import { useState, useEffect, useCallback, useRef, useMemo } from 'react'
import YTPullBar from './YTPullBar'
import PullCard from './PullCard'
import VideoCard from './VideoCard'
import { toCards, formatViews } from '../videoDatabase.js'
import './HomeMerged.css'

// Category key -> broad search term (so picking a chip works like YT home).
// Minecraft Redstone keys (mc/mct/mcm/mcr/mci) map to real Redstone search
// terms so the niche chips pull exactly that content.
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

// The parent (App) owns the pulled data via onItemsChange so it can power
// "Export as photo". HomeMerged keeps the query/category UI + fetch logic,
// and reports each pull's result (items, count, loading, error) up the tree.
function HomeMerged({
  thumbnail, title, duration, channel,
  onFileSelect, videos, userPosition, scrollKey, onPlaceAt, onPick,
  onItemsChange, videoCount = 40, layout = 'home',
}) {
  onItemsChange = onItemsChange || (() => {})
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
    onItemsChange({ items: [], count: 0, loading: true, error: '' })
    try {
      const limit = Math.max(1, Math.min(videoCount || 40, 100))
      const r = await fetch('/yt?q=' + encodeURIComponent(term) + '&limit=' + limit)
      const j = await r.json()
      if (j.error) throw new Error(j.error)
      const cards = toCards(j.items || [])
      setItems(cards)
      setCount((j.items || []).length)
      onItemsChange({ items: cards, count: (j.items || []).length, loading: false, error: '' })
    } catch (e) {
      const msg = e.message || 'Failed to fetch YouTube results'
      setError(msg)
      onItemsChange({ items: [], count: 0, loading: false, error: msg })
    } finally {
      setLoading(false)
    }
  }, [query, category, loading, onItemsChange])

  const pullRef = useRef(null)
  useEffect(() => { pullRef.current = pull }, [pull])

  // Auto-pull like YT search: debounced on search text / category change only.
  useEffect(() => {
    const t = setTimeout(() => { pullRef.current() }, 450)
    return () => clearTimeout(t)
  }, [query, category])

  const doPull = () => { pull() }

  const handlePick = (it) => {
    if (!it || !it.thumbnailUrl) return
    setPickedId(it.id)
    onPick(it)
  }

  const pulledCards = items.map((it, i) => (
    <PullCard key={it.id + '-' + i} item={it} picked={pickedId === it.id} onPick={handlePick} />
  ))

  const userCard = (
    <VideoCard
      key="user"
      isUser
      thumbnail={thumbnail}
      title={title}
      duration={duration}
      channel={channel}
      onFileSelect={onFileSelect}
      scrollKey={scrollKey}
    />
  )

  const pos = Math.min(userPosition, pulledCards.length)
  const grid = [...pulledCards]
  grid.splice(pos, 0, userCard)

  const fallbackCards = useMemo(() => {
    if (items.length > 0 || loading || error) return []
    return videos.map((video, i) => (
      <VideoCard
        key={video.id + '-' + i}
        video={video}
        onContextMenu={(e) => { e.preventDefault(); onPlaceAt(i < userPosition ? i : i + 1) }}
      />
    ))
  }, [items.length, loading, error, videos, userPosition, onPlaceAt])

  const q = (query || '').trim()

  return (
    <main className="merged-home">
      <YTPullBar
        query={query}
        onQueryChange={setQuery}
        category={category}
        onCategoryChange={setCategory}
        onPull={doPull}
        loading={loading}
      />

      <div className="merged-status">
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

      <div className={"merged-grid" + (layout === 'stack' ? ' merged-grid-stack' : '')}>
        {items.length > 0 || loading || error ? grid : fallbackCards}
      </div>
    </main>
  )
}

export default HomeMerged
