import { useState, useMemo } from 'react'
import PullCard from './PullCard'
import VideoCard from './VideoCard'
import './HomeMerged.css'

// The merged home grid. Search/pull logic lives in App (shared across all
// views via the global search bar); this component only renders the grid:
// pulled cards when a pull happened, otherwise the seeded fallback videos.
function HomeMerged({
  thumbnail, title, duration, channel,
  onFileSelect, videos, userPosition, scrollKey, onPlaceAt, onPick,
  pulledItems = [], loading = false, error = '', layout = 'home',
}) {
  const [pickedId, setPickedId] = useState('')

  const handlePick = (it) => {
    if (!it || !it.thumbnailUrl) return
    setPickedId(it.id)
    onPick(it)
  }

  const pulledCards = pulledItems.map((it, i) => (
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
    if (pulledItems.length > 0 || loading || error) return []
    return videos.map((video, i) => (
      <VideoCard
        key={video.id + '-' + i}
        video={video}
        onContextMenu={(e) => { e.preventDefault(); onPlaceAt(i < userPosition ? i : i + 1) }}
      />
    ))
  }, [pulledItems.length, loading, error, videos, userPosition, onPlaceAt])

  return (
    <main className="merged-home">
      <div className={"merged-grid" + (layout === 'stack' ? ' merged-grid-stack' : '')}>
        {pulledItems.length > 0 || loading || error ? grid : fallbackCards}
      </div>
    </main>
  )
}

export default HomeMerged
