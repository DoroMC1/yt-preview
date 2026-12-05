import { describe, it, expect, vi } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import YTPullBar from './YTPullBar'
import HomeMerged from './HomeMerged'

const baseProps = (overrides = {}) => ({
  query: '', onQueryChange: () => {}, niche: 'All', onNicheChange: () => {},
  types: { video: true, short: true, trailer: false, review: false, official: false },
  onToggleType: () => {}, limit: 40, onLimitChange: () => {},
  onPull: () => {}, loading: false, error: '', count: 0, ...overrides,
})

describe('YTPullBar (combined search bar)', () => {
  it('renders the query input, niche chips and pull button', () => {
    render(<YTPullBar {...baseProps()} />)
    expect(screen.getByPlaceholderText('Search for a video…')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Pull' })).toBeInTheDocument()
    expect(screen.getByText('All')).toBeInTheDocument()
    expect(screen.getByText('Minecraft Redstone')).toBeInTheDocument()
  })

  it('typing in the search box calls onQueryChange', () => {
    const onChange = vi.fn()
    render(<YTPullBar {...baseProps({ onQueryChange: onChange })} />)
    fireEvent.change(screen.getByPlaceholderText('Search for a video…'), { target: { value: 'lofi' } })
    expect(onChange).toHaveBeenCalledWith('lofi')
  })

  it('pressing Enter in the search box triggers onPull', () => {
    const onPull = vi.fn()
    render(<YTPullBar {...baseProps({ onPull })} />)
    fireEvent.keyDown(screen.getByPlaceholderText('Search for a video…'), { key: 'Enter' })
    expect(onPull).toHaveBeenCalled()
  })

  it('clicking the Pull button triggers onPull', () => {
    const onPull = vi.fn()
    render(<YTPullBar {...baseProps({ onPull })} />)
    fireEvent.click(screen.getByRole('button', { name: 'Pull' }))
    expect(onPull).toHaveBeenCalled()
  })

  it('picking a niche chip calls onNicheChange with its label', () => {
    const onNicheChange = vi.fn()
    render(<YTPullBar {...baseProps({ onNicheChange })} />)
    fireEvent.click(screen.getByText('Minecraft Redstone'))
    expect(onNicheChange).toHaveBeenCalledWith('Minecraft Redstone')
  })

  it('toggling a type filter calls onToggleType', () => {
    const onToggleType = vi.fn()
    render(<YTPullBar {...baseProps({ onToggleType })} />)
    fireEvent.click(screen.getByLabelText('short'))
    expect(onToggleType).toHaveBeenCalledWith('short')
  })

  it('changing the limit slider calls onLimitChange with a number', () => {
    const onLimitChange = vi.fn()
    render(<YTPullBar {...baseProps({ onLimitChange })} />)
    fireEvent.change(screen.getByRole('slider'), { target: { value: '50' } })
    expect(onLimitChange).toHaveBeenCalledWith(50)
  })

  it('shows the pull status line with the result count', () => {
    render(<YTPullBar {...baseProps({ count: 12, niche: 'Minecraft Redstone' })} />)
    expect(screen.getByText(/Pulled 12 video\(s\)/)).toBeInTheDocument()
  })

  it('shows an error status when the pull fails', () => {
    render(<YTPullBar {...baseProps({ count: 0, error: 'yt-dlp not found' })} />)
    expect(screen.getByText('yt-dlp not found')).toBeInTheDocument()
  })
})

describe('HomeMerged (merged view)', () => {
  const mergedProps = (overrides = {}) => ({
    thumbnail: '', title: '', duration: '', channel: '', onFileSelect: () => {},
    videos: [], userPosition: 0, scrollKey: 0, onPlaceAt: () => {}, onPick: () => {},
    ...overrides,
  })

  it('renders pulled cards into the single grid', () => {
    render(
      <HomeMerged {...mergedProps({
        pulledItems: [
          { id: 'a', title: 'Video A', channel: 'A', thumbnailUrl: 'u/a' },
          { id: 'b', title: 'Video B', channel: 'B', thumbnailUrl: 'u/b' },
        ],
      })} />
    )
    expect(screen.getByText('Video A')).toBeInTheDocument()
    expect(screen.getByText('Video B')).toBeInTheDocument()
  })

  it('shows the seeded fallback grid when nothing has been pulled', () => {
    render(
      <HomeMerged {...mergedProps({
        videos: [
          { id: 'v1', title: 'Seed One', channel: 'C', duration: '3:00', views: 10, age: '2d' },
          { id: 'v2', title: 'Seed Two', channel: 'D', duration: '4:00', views: 20, age: '5d' },
        ],
      })} />
    )
    expect(screen.getByText('Seed One')).toBeInTheDocument()
    expect(screen.getByText('Seed Two')).toBeInTheDocument()
  })

  it('inserts the user card at userPosition among pulled cards', () => {
    render(
      <HomeMerged {...mergedProps({
        thumbnail: 'user-thumb.png', title: 'My Video', duration: '5:00', channel: 'Me',
        userPosition: 1,
        pulledItems: [
          { id: 'a', title: 'Video A', channel: 'A', thumbnailUrl: 'u/a' },
          { id: 'b', title: 'Video B', channel: 'B', thumbnailUrl: 'u/b' },
        ],
      })} />
    )
    expect(screen.getByText('My Video')).toBeInTheDocument()
  })

  it('picks a pulled card when its thumbnail is clicked', () => {
    const onPick = vi.fn()
    render(
      <HomeMerged {...mergedProps({
        onPick,
        pulledItems: [{ id: 'a', title: 'Video A', channel: 'A', thumbnailUrl: 'u/a' }],
      })} />
    )
    fireEvent.click(screen.getByRole('img', { alt: 'Video A' }))
    expect(onPick).toHaveBeenCalledWith(expect.objectContaining({ id: 'a' }))
  })
})
