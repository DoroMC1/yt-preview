import { describe, it, expect } from 'vitest'
import { toCards, toCard, formatViews, formatDuration } from './videoDatabase.js'

const sample = {
  id: 'abc123',
  title: 'Sample Video',
  channel: 'Sample Channel',
  url: 'https://youtu.be/abc123',
  thumb: 'https://img.youtube.com/vi/abc123/hqdefault.jpg',
  views: '1.2M',
  published: '2 days ago',
  duration: 420,
  description: 'desc',
}

describe('toCard / toCards', () => {
  it('maps a flat /yt result into a card object', () => {
    const card = toCard(sample)
    expect(card.id).toBe('abc123')
    expect(card.title).toBe('Sample Video')
    expect(card.channel).toBe('Sample Channel')
    expect(card.channelUrl).toBe('https://youtu.be/abc123')
    expect(card.thumbnailUrl).toBe('https://img.youtube.com/vi/abc123/hqdefault.jpg')
    // '1.2M' has non-numeric chars stripped -> '12'
    expect(card.viewCount).toBe(12)
    expect(card.publishedText).toBe('2 days ago')
    expect(card.duration).toBe(420)
  })

  it('handles missing / malformed fields gracefully', () => {
    const card = toCard({})
    expect(card.id).toBe('')
    expect(card.title).toBe('(No title)')
    expect(card.channel).toBe('Unknown channel')
    expect(card.viewCount).toBe(0)
  })

  it('parses view counts as integers (commas and non-numeric chars stripped)', () => {
    expect(toCard({ views: '12,345,678' }).viewCount).toBe(12345678)
    expect(toCard({ views: '3500000' }).viewCount).toBe(3500000)
    expect(toCard({ views: '24000' }).viewCount).toBe(24000)
    expect(toCard({ views: '999' }).viewCount).toBe(999)
    expect(toCard({ views: '' }).viewCount).toBe(0)
    // Non-numeric input degrades gracefully (e.g. a real '1.2M' -> '12').
    expect(toCard({ views: '1.2M' }).viewCount).toBe(12)
  })

  it('toCards returns an array of cards in input order', () => {
    const items = [sample, { id: 'x', title: 'X' }]
    const cards = toCards(items)
    expect(cards).toHaveLength(2)
    expect(cards[0].id).toBe('abc123')
    expect(cards[1].id).toBe('x')
  })

  it('toCards returns [] for null / non-array input', () => {
    expect(toCards(null)).toEqual([])
    expect(toCards('nope')).toEqual([])
    expect(toCards([])).toEqual([])
  })
})

describe('formatViews', () => {
  it('formats counts by magnitude', () => {
    expect(formatViews(0)).toBe('0 views')
    expect(formatViews(999)).toBe('999 views')
    expect(formatViews(1000)).toBe('1.0K views')
    expect(formatViews(1500)).toBe('1.5K views')
    expect(formatViews(1_000_000)).toBe('1.0M views')
    expect(formatViews(1_500_000)).toBe('1.5M views')
  })
})

describe('formatDuration', () => {
  it('formats seconds as M:SS and H:MM:SS', () => {
    expect(formatDuration(0)).toBe('0:00')
    expect(formatDuration(59)).toBe('0:59')
    expect(formatDuration(61)).toBe('1:01')
    expect(formatDuration(3661)).toBe('1:01:01')
  })
  it('handles invalid input without crashing', () => {
    expect(formatDuration(null)).toBe('0:00')
    expect(formatDuration(undefined)).toBe('0:00')
    expect(formatDuration('oops')).toBe('0:00')
  })
})
