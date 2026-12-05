import { describe, it, expect, vi } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import CompareView from './CompareView'

const items = [
  { id: 'a', name: 'thumb-a', dataUrl: 'data:image/png;base64,AAA' },
  { id: 'b', name: 'thumb-b', dataUrl: 'data:image/png;base64,BBB' },
]

function renderCompareView(overrides = {}) {
  return render(
    <CompareView
      items={items}
      onRemove={() => {}}
      onClearAll={() => {}}
      onAdd={() => {}}
      title="My Video Title"
      duration="12:34"
      channel="My Channel"
      {...overrides}
    />
  )
}

describe('CompareView (compare multiple thumbnails)', () => {
  it('shows an empty state when there are no items', () => {
    renderCompareView({ items: [] })
    expect(screen.getByText('No thumbnails to compare yet.')).toBeInTheDocument()
  })

  it('renders one card per item with its thumbnail image', () => {
    renderCompareView()
    expect(screen.getAllByRole('img').length).toBe(2)
    expect(screen.getByAltText('thumb-a')).toBeInTheDocument()
    expect(screen.getByAltText('thumb-b')).toBeInTheDocument()
  })

  it('shows the shared title, channel and duration on every card', () => {
    renderCompareView()
    expect(screen.getAllByText('My Video Title').length).toBe(2)
    expect(screen.getAllByText('My Channel').length).toBe(2)
    expect(screen.getAllByText('12:34').length).toBe(2)
  })

  it('calls onRemove with the item id when its remove button is clicked', () => {
    const onRemove = vi.fn()
    renderCompareView({ onRemove })
    fireEvent.click(screen.getByRole('button', { name: 'Remove thumb-a from comparison' }))
    expect(onRemove).toHaveBeenCalledWith('a')
  })

  it('calls onClearAll when Clear all is clicked', () => {
    const onClearAll = vi.fn()
    renderCompareView({ onClearAll })
    fireEvent.click(screen.getByRole('button', { name: 'Clear all' }))
    expect(onClearAll).toHaveBeenCalled()
  })

  it('calls onAdd when Add thumbnails is clicked', () => {
    const onAdd = vi.fn()
    renderCompareView({ onAdd })
    fireEvent.click(screen.getByRole('button', { name: 'Add thumbnails' }))
    expect(onAdd).toHaveBeenCalled()
  })
})
