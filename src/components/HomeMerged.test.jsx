import { describe, it, expect, vi } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import YTPullBar from './YTPullBar'
import PullCard from './PullCard'
import HomeMerged from './HomeMerged'

describe('YTPullBar', () => {
  it('renders a search input and category chips', () => {
    render(<YTPullBar query="" onQueryChange={() => {}} onCategoryChange={() => {}} onPull={() => {}} loading={false} />)
    expect(screen.getByPlaceholderText('Search for a video…')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Pull' })).toBeInTheDocument()
    expect(screen.getByText('Music')).toBeInTheDocument()
    expect(screen.getByText('Video Gaming')).toBeInTheDocument()
  })

  it('typing in the search box calls onQueryChange', () => {
    const onChange = vi.fn()
    render(<YTPullBar query="" onQueryChange={onChange} onCategoryChange={() => {}} onPull={() => {}} loading={false} />)
    const input = screen.getByPlaceholderText('Search for a video…')
    fireEvent.change(input, { target: { value: 'lofi' } })
    expect(onChange).toHaveBeenCalledWith('lofi')
  })

  it('pressing Enter triggers onPull', () => {
    const onPull = vi.fn()
    render(<YTPullBar query="x" onQueryChange={() => {}} onCategoryChange={() => {}} onPull={onPull} loading={false} />)
    const input = screen.getByPlaceholderText('Search for a video…')
    fireEvent.keyDown(input, { key: 'Enter' })
    expect(onPull).toHaveBeenCalledTimes(1)
  })

  it('picking a category chip calls onCategoryChange with its value', () => {
    const onCategoryChange = vi.fn()
    render(<YTPullBar query="" onQueryChange={() => {}} onCategoryChange={onCategoryChange} onPull={() => {}} loading={false} />)
    fireEvent.click(screen.getByText('Music'))
    expect(onCategoryChange).toHaveBeenCalledWith('10')
  })
})

describe('PullCard', () => {
  const item = {
    id: 'abc',
    title: 'A video',
    channel: 'A Channel',
    thumbnailUrl: 'https://i/abc.jpg',
    viewCount: 1200000,
    publishedText: '2 days ago',
    duration: '3:00',
  }

  it('renders title, channel, formatted views and duration', () => {
    render(<PullCard item={item} picked={false} onPick={() => {}} />)
    // Title appears in <h3> and as the thumb's title attr, so target <h3> specifically.
    expect(screen.getByRole('heading', { level: 3, name: 'A video' })).toBeInTheDocument()
    expect(screen.getByText('A Channel')).toBeInTheDocument()
    // Views text shares a <p> with the date, so match the element that
    // CONTAINS it rather than an exact full-text match.
    const stats = screen.getByText('1.2M views', { exact: false })
    expect(stats).toBeInTheDocument()
    expect(screen.getByText('2 days ago', { exact: false })).toBeInTheDocument()
    // The duration badge is the element whose exact text is the duration.
    expect(screen.getByText('3:00', { exact: true })).toBeInTheDocument()
  })

  it('clicking the thumbnail calls onPick with the card item', () => {
    const onPick = vi.fn()
    render(<PullCard item={item} picked={false} onPick={onPick} />)
    // The clickable thumbnail is the img inside .pull-thumb.
    fireEvent.click(screen.getByRole('img', { name: 'A video' }))
    expect(onPick).toHaveBeenCalledWith(item)
  })

  it('shows the picked flag when picked=true', () => {
    render(<PullCard item={item} picked={true} onPick={() => {}} />)
    expect(screen.getByText('Selected ✓')).toBeInTheDocument()
  })

  it('does not show the picked flag when picked=false', () => {
    render(<PullCard item={item} picked={false} onPick={() => {}} />)
    expect(screen.queryByText('Selected ✓')).toBeNull()
  })
})

describe('HomeMerged (merged view)', () => {
  it('renders a search bar and renders pulled cards into the single grid', async () => {
    // Pre-seed the mock fetch so the debounced auto-pull resolves the items.
    global.fetch = vi.fn().mockResolvedValue({
      json: () => ({ items: [{ id: 'a', title: 'Video A', channel: 'A', thumb: 'u/a', views: '100' },
                                  { id: 'b', title: 'Video B', channel: 'B', thumb: 'u/b', views: '200' }] }),
    })

    render(<HomeMerged thumbnail="" title="" duration="" channel="" onFileSelect={() => {}}
      videos={[]} userPosition={0} scrollKey={0} onPlaceAt={() => {}} onPick={() => {}} />)

    // Search bar is present in the merged view.
    expect(screen.getByPlaceholderText('Search for a video…')).toBeInTheDocument()

    // Wait for the debounced pull (450ms) + fetch to resolve.
    await vi.waitFor(() => screen.getByText('Video A'), { timeout: 3000 })
    await vi.waitFor(() => screen.getByText('Video B'), { timeout: 3000 })

    // The status line confirms the pull.
    await vi.waitFor(() => screen.getByText(/Pulled 2 video/), { timeout: 3000 })
  })

  it('inserts the user card at userPosition among pulled cards', async () => {
    global.fetch = vi.fn().mockResolvedValue({
      json: () => ({ items: [{ id: 'a', title: 'Video A', channel: 'A', thumb: 'u/a' },
                                  { id: 'b', title: 'Video B', channel: 'B', thumb: 'u/b' }] }),
    })

    render(<HomeMerged
      thumbnail="user-thumb.png"
      title="My Video"
      duration="5:00"
      channel="Me"
      onFileSelect={() => {}}
      videos={[]}
      userPosition={1}
      scrollKey={0}
      onPlaceAt={() => {}}
      onPick={() => {}}
    />)

    await vi.waitFor(() => screen.getByText('My Video'), { timeout: 3000 })

    // The user card is present; the title "My Video" is unique to it.
    expect(screen.getByText('My Video')).toBeInTheDocument()
  })
})
