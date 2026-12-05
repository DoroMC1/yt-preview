import { useRef, useState } from 'react'
import './ThumbnailLibrary.css'

// Modal for the thumbnail library: import one or many images (drag-and-drop,
// multiple file picker, paste), browse them as thumbnails, copy one to the
// editor, or delete them.
function ThumbnailLibrary({
  open, onClose, library, onAdd, onPick, onDelete, onAddToCompare,
}) {
  const fileInput = useRef(null)
  const [toast, setToast] = useState('')

  const show = (msg) => {
    setToast(msg)
    setTimeout(() => setToast(''), 2500)
  }

  const importFiles = (files) => {
    const images = [...(files || [])].filter((f) => f && f.type.startsWith('image/'))
    if (!images.length) { show('Drop image files to import thumbnails.') ; return }
    const promises = images.map(async (f) => {
      const dataUrl = await new Promise((resolve) => {
        const reader = new FileReader()
        reader.onload = () => resolve(reader.result)
        reader.readAsDataURL(f)
      })
      return {
        id: Date.now().toString() + Math.random().toString(36).slice(2, 6),
        name: f.name.replace(/\.[^.]*$/, ''),
        dataUrl,
      }
    })
    Promise.all(promises).then((added) => {
      onAdd([...library, ...added])
      show(`Imported ${added.length} thumbnail(s).`)
    })
  }

  const handleFileChange = (e) => importFiles(e.target.files)

  const handleDrop = (e) => {
    e.preventDefault()
    const files = e.dataTransfer?.files
    if (files) importFiles(files)
  }

  const handleCopy = (item) => {
    onPick(item)
    show(`Used “${item.name || 'thumbnail'}” as the preview.`)
    onClose()
  }

  const handleCompare = (item) => {
    if (!onAddToCompare) return
    onAddToCompare(item)
    show(`Added “${item.name || 'thumbnail'}” to comparison.`)
  }

  return (
    <div className={`lib-modal ${open ? 'lib-open' : ''}`} role="dialog" aria-modal="true">
      <div className="lib-backdrop" onClick={onClose} />
      <div className="lib-panel">
        <div className="lib-header">
          <h2>Thumbnail Library</h2>
          <button className="lib-close" onClick={onClose} aria-label="Close">✕</button>
        </div>

        <div className="lib-drop"
             onDragOver={(e) => e.preventDefault()}
             onDrop={handleDrop}>
          <p className="lib-drop-hint">Drop image files here, or use the button to import many at once.</p>
          <button className="lib-import" onClick={() => fileInput.current?.click()}>
            Import thumbnails
          </button>
          <input
            ref={fileInput}
            type="file"
            accept="image/*"
            multiple
            style={{ display: 'none' }}
            onChange={handleFileChange}
          />
        </div>

        <div className="lib-grid">
          {library.length === 0 && (
            <p className="lib-empty">No thumbnails imported yet.</p>
          )}
          {library.map((item) => (
            <div className="lib-thumb" key={item.id}>
              <img src={item.dataUrl} alt={item.name || 'thumbnail'} />
              <div className="lib-thumb-actions">
                <button className="lib-use" onClick={() => handleCopy(item)}>
                  Use as preview
                </button>
                {onAddToCompare && (
                  <button className="lib-compare" onClick={() => handleCompare(item)}>
                    Add to compare
                  </button>
                )}
                <button
                  className="lib-delete"
                  onClick={() => onDelete(item.id)}
                  aria-label={`Delete ${item.name || 'thumbnail'}`}
                >
                  Delete
                </button>
              </div>
            </div>
          ))}
        </div>

        {toast && <div className="lib-toast">{toast}</div>}
      </div>
    </div>
  )
}

export default ThumbnailLibrary
