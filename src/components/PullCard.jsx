import { avatarColor } from '../avatarColor.js'
import { formatViews } from '../videoDatabase.js'
import './PullCard.css'

function PullCard({ item, picked, onPick }) {
  return (
    <article className="pull-card">
      <div className="pull-thumb" onClick={() => onPick(item)} title={item.title}>
        <img src={item.thumbnailUrl} alt={item.title} loading="lazy" />
        {item.duration && <span className="duration-badge">{item.duration}</span>}
        {picked && <span className="picked-flag">Selected ✓</span>}
      </div>
      <div className="pull-info">
        <div
          className="channel-avatar"
          style={{ background: avatarColor(item.channel || 'Y') }}
        >
          {(item.channel?.[0] || 'Y').toUpperCase()}
        </div>
        <div className="pull-meta">
          <h3 className="video-title" title={item.title}>{item.title}</h3>
          <p className="channel-name">{item.channel || 'Unknown channel'}</p>
          <p className="video-stats">
            {formatViews(item.viewCount)}
            {item.publishedText && <> &middot; {item.publishedText}</>}
          </p>
        </div>
      </div>
    </article>
  )
}

export default PullCard
