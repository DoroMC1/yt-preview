import { useState, useCallback, useEffect, useMemo, useRef } from 'react'
import html2canvas from 'html2canvas'
import Header from './components/Header'
import EditorPanel from './components/EditorPanel'
import HomeMerged from './components/HomeMerged'
import SidebarView from './components/SidebarView'
import SearchView from './components/SearchView'
import CompareView from './components/CompareView'
import SettingsModal from './components/SettingsModal'
import ExportModal from './components/ExportModal'
import ThumbnailLibrary from './components/ThumbnailLibrary'
import MultiPreview from './components/MultiPreview'
import DropOverlay from './components/DropOverlay'
import videoDatabase, { toCards, typeTags } from './videoDatabase'
import { NICHES } from './niches.js'
import YTPullBar from './components/YTPullBar'
import './App.css'

function shuffle(arr) {
  const a = [...arr]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

// Seed counts kept so the SettingsModal still has something to tune
// (the user card's starting position in the seeded fallback grid).
const HOME_COUNT = 11

const DEFAULT_INITIAL_POSITION = { home: 5, sidebar: 5, search: 5 }

const STORAGE_KEY = 'yt-thumb-previewer'

function clampInt(v, max, fallback) {
  return Number.isInteger(v) && v >= 0 && v <= max ? v : fallback
}

function sanitizeInitialPosition(raw) {
  const ip = raw && typeof raw === 'object' ? raw : {}
  return {
    home: clampInt(ip.home, HOME_COUNT, DEFAULT_INITIAL_POSITION.home),
    sidebar: clampInt(ip.sidebar, HOME_COUNT, DEFAULT_INITIAL_POSITION.sidebar),
    search: clampInt(ip.search, HOME_COUNT, DEFAULT_INITIAL_POSITION.search),
  }
}

function sanitizeVideoCount(v, fallback) {
  return Number.isInteger(v) && v >= 1 && v <= 100 ? v : fallback
}

// Default video-type filters for the search bar (which pulled videos to show).
const DEFAULT_TYPES = { video: true, short: true, trailer: false, review: false, official: false }

function sanitizeQuery(v) {
  return typeof v === 'string' ? v.slice(0, 140) : ''
}

function sanitizeNiche(v) {
  return NICHES.some((n) => n.label === v) ? v : 'All'
}

function sanitizeTypes(raw) {
  const t = raw && typeof raw === 'object' ? raw : {}
  return {
    video: !!t.video,
    short: !!t.short,
    trailer: !!t.trailer,
    review: !!t.review,
    official: !!t.official,
  }
}

function sanitizeLimit(v) {
  return Number.isInteger(v) && v >= 1 && v <= 100 ? v : 40
}

function sanitizeView(v) {
  return v === 'sidebar' || v === 'search' ? v : 'home'
}

function sanitizeLibrary(raw) {
  if (!Array.isArray(raw)) return []
    return raw
    .filter((it) => it && typeof it.dataUrl === 'string')
    .map((it) => ({
      id: String(it.id || Math.random().toString(36).slice(2, 8)),
                  name: String(it.name || 'thumbnail'),
                  dataUrl: it.dataUrl,
    }))
    .slice(0, 50)
}

function sanitizeCompareItems(raw) {
  if (!Array.isArray(raw)) return []
    return raw
    .filter((it) => it && typeof it.dataUrl === 'string')
    .map((it) => ({
      id: String(it.id || Math.random().toString(36).slice(2, 8)),
                  name: String(it.name || 'thumbnail'),
                  dataUrl: it.dataUrl,
    }))
    .slice(0, 50)
}

function loadSaved() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (raw) {
      const parsed = JSON.parse(raw)
      parsed.initialPosition = sanitizeInitialPosition(parsed.initialPosition)
      parsed.videoCount = sanitizeVideoCount(parsed.videoCount, 40)
      parsed.view = sanitizeView(parsed.view)
      parsed.library = sanitizeLibrary(parsed.library)
      parsed.compareItems = sanitizeCompareItems(parsed.compareItems)
      parsed.query = sanitizeQuery(parsed.query)
      parsed.niche = sanitizeNiche(parsed.niche)
      parsed.types = sanitizeTypes(parsed.types)
      parsed.limit = sanitizeLimit(parsed.limit)
      return parsed
    }
  } catch {}
  return {
    initialPosition: { ...DEFAULT_INITIAL_POSITION }, videoCount: 40, view: 'home', library: [], compareItems: [],
    query: '', niche: 'All', types: DEFAULT_TYPES, limit: 40,
  }
}

function fileToDataURL(file) {
  return new Promise((resolve) => {
    const reader = new FileReader()
    reader.onload = () => resolve(reader.result)
    reader.readAsDataURL(file)
  })
}

function App() {
  const saved = useMemo(loadSaved, [])

  const [thumbnail, setThumbnail] = useState(saved.thumbnail || null)
  const [title, setTitle] = useState(saved.title || '')
  const [duration, setDuration] = useState(saved.duration || '')
  const [channel, setChannel] = useState(saved.channel || '')
  const [dragging, setDragging] = useState(false)
  const [seed, setSeed] = useState(0)
  const [userPosition, setUserPosition] = useState(0)
  const [scrollKey, setScrollKey] = useState(0)
  const [theme, setTheme] = useState(saved.theme || 'dark')
  const [initialPosition, setInitialPosition] = useState(saved.initialPosition || DEFAULT_INITIAL_POSITION)
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [exportOpen, setExportOpen] = useState(false)
  const [videoCount, setVideoCount] = useState(saved.videoCount ?? 40)
  const [view, setView] = useState(saved.view || 'home')
  const [libOpen, setLibOpen] = useState(false)
  const [library, setLibrary] = useState(saved.library || [])
  const [compareItems, setCompareItems] = useState(saved.compareItems || [])
  const [pulled, setPulled] = useState({ items: [], count: 0, loading: false, error: '' })
  const [query, setQuery] = useState(saved.query || '')
  const [niche, setNiche] = useState(saved.niche || 'All')
  const [types, setTypes] = useState(saved.types || DEFAULT_TYPES)
  const [limit, setLimit] = useState(saved.limit ?? 40)

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme)
  }, [theme])

  const toggleTheme = useCallback(() => {
    setTheme((t) => t === 'dark' ? 'light' : 'dark')
  }, [])

  const displayTitle = title || 'Your Video Title Goes Here'
  const displayDuration = duration || '12:34'
  const displayChannel = channel || 'Your Channel'

  useEffect(() => {
    const data = {
      title, duration, channel, thumbnail, theme, initialPosition,
      videoCount, view, library, compareItems, query, niche, types, limit,
    }
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data))
  }, [title, duration, channel, thumbnail, theme, initialPosition, videoCount, view, library, compareItems, query, niche, types, limit])

  // Random seeded fake videos used only when nothing has been pulled yet.
  const { homeVideos } = useMemo(() => {
    const shuffled = shuffle(videoDatabase)
    return { homeVideos: shuffled.slice(0, HOME_COUNT) }
  }, [seed])

  const handleRandomize = useCallback(() => setSeed((s) => s + 1), [])
  const handleRandomizePosition = useCallback(() => {
    setUserPosition(Math.floor(Math.random() * (HOME_COUNT + 1)))
    setScrollKey((s) => s + 1)
  }, [])
  const handleShuffleAll = useCallback(() => {
    setSeed((s) => s + 1)
    setUserPosition(Math.floor(Math.random() * (HOME_COUNT + 1)))
    setScrollKey((s) => s + 1)
  }, [])
  const handlePlaceAtVisual = useCallback((visualIndex) => {
    setUserPosition(visualIndex)
    setScrollKey((s) => s + 1)
  }, [])

  const handleImage = useCallback(async (file) => {
    if (file && file.type.startsWith('image/')) {
      const dataURL = await fileToDataURL(file)
      const isFirst = !thumbnail
      setThumbnail(dataURL)
      if (isFirst) {
        setUserPosition(initialPosition[view] ?? initialPosition.home ?? 0)
        setScrollKey((s) => s + 1)
      }
    }
  }, [thumbnail, initialPosition, view])

  const handleClear = useCallback(() => setThumbnail(null), [])

  // Add (many) thumbnails to the library.
  const handleLibraryAdd = useCallback((newItems) => {
    setLibrary((prev) => [...prev, ...newItems].slice(-100))
  }, [])

  const handleLibraryDelete = useCallback((id) => {
    setLibrary((prev) => prev.filter((it) => it.id !== id))
  }, [])

  // Pick a library thumbnail: uses it as the preview without clearing metadata.
  const handleLibraryPick = useCallback((item) => {
    if (item && item.dataUrl) setThumbnail(item.dataUrl)
  }, [])

  // Add a library thumbnail to the comparison set (deduped by id).
  const handleCompareAdd = useCallback((item) => {
    if (!item || !item.dataUrl) return
      setCompareItems((prev) =>
      prev.some((it) => it.id === item.id) ? prev : [...prev, { id: item.id, name: item.name, dataUrl: item.dataUrl }]
      )
  }, [])

  const handleCompareRemove = useCallback((id) => {
    setCompareItems((prev) => prev.filter((it) => it.id !== id))
  }, [])

  const handleCompareClear = useCallback(() => setCompareItems([]), [])

  // Pull real YouTube results for the current query/niche into all views.
  const pull = useCallback(async () => {
    if (pulled.loading) return
      const nicheQuery = NICHES.find((n) => n.label === niche)?.query || ''
      const term = (query || '').trim() || nicheQuery || 'trending'
      setPulled({ items: [], count: 0, loading: true, error: '' })
      try {
        const r = await fetch('/yt?q=' + encodeURIComponent(term) + '&limit=' + limit)
        const j = await r.json()
        if (j.error) throw new Error(j.error)
          const cards = toCards(j.items || [])
          setPulled({ items: cards, count: cards.length, loading: false, error: '' })
      } catch (e) {
        const msg = e.message || 'Failed to fetch YouTube results'
        setPulled({ items: [], count: 0, loading: false, error: msg })
      }
  }, [query, niche, limit, pulled.loading])

  const pullRef = useRef(null)
  useEffect(() => { pullRef.current = pull }, [pull])

  // Auto-pull like YT search: debounced on query / niche change (and once on mount).
  useEffect(() => {
    const t = setTimeout(() => pullRef.current(), 450)
    return () => clearTimeout(t)
  }, [query, niche])

  // Items actually shown in the grids, filtered by the selected video types.
  const visibleItems = useMemo(
    () => pulled.items.filter((it) => types[typeTags(it)]),
                               [pulled.items, types]
  )

  const handleToggleType = useCallback((k) => setTypes((t) => ({ ...t, [k]: !t[k] })), [])

  // Toggle the thumbnail library modal.
  const handleOpenLibrary = useCallback(() => setLibOpen(true), [])
  const handleCloseLibrary = useCallback(() => setLibOpen(false), [])

  // A pulled YouTube thumbnail fills the editor and pre-fills the metadata.
  const handlePullPick = useCallback((item) => {
    if (!item || !item.thumbnailUrl) return
      setThumbnail(item.thumbnailUrl)
      if (item.title) setTitle(item.title)
        if (item.channel) setChannel(item.channel)
          if (item.duration) setDuration(item.duration)
  }, [])

  // Resolution presets for the photo export. `natural` keeps the captured
  // area at its native size; the others cover-crop into a fixed canvas.
  const EXPORT_PRESETS = {
    natural: null,
    '16:9': { w: 1280, h: 720 },
    '4:3': { w: 1024, h: 768 },
    '1:1': { w: 1080, h: 1080 },
  }

  // Export the selected area as a PNG photo. Cross-origin thumbnails
  // (i.ytimg.com) are converted to data URLs first so html2canvas never
  // hits CORS taint — i.ytimg.com sends Access-Control-Allow-Origin: *,
  // so fetching them is allowed.
  const handleExport = useCallback(async (area, presetKey) => {
    // html2canvas cannot render a nested <body> clone (it comes out blank), so
    // for full-page shots capture the app root element — the only in-flow
    // child of body — which contains everything visible on the page.
    const targetEl = area === 'full'
    ? document.body.firstElementChild || document.body
    : document.querySelector(
      area === 'home' ? '.merged-home .merged-grid'
      : area === 'sidebar' ? '.yt-sidebar-view'
      : '.yt-search-view')
    if (!targetEl) throw new Error('Could not find the selected area — switch to that tab first.')
      const clone = targetEl.cloneNode(true)
      // Don't capture open modals in a full-page shot.
      clone.querySelectorAll('.settings-backdrop, .export-backdrop, .lib-modal').forEach((el) => el.remove())
      // Fixed-position chrome (header, tabs, editor panel) would render at
      // viewport coordinates inside the off-screen holder — make them static so
      // they appear in-flow. The editor panel is pinned to the viewport bottom
      // on screen, so move it to the end of the clone to match that layout.
      clone.querySelectorAll('.yt-header, .yt-tabs, .editor-panel').forEach((el) => {
        el.style.position = 'static'
        el.style.top = ''
        el.style.bottom = ''
        el.style.left = ''
        el.style.right = ''
      })
      const editorPanel = clone.querySelector('.editor-panel')
      if (editorPanel) clone.appendChild(editorPanel)
        const holder = document.createElement('div')
        holder.style.cssText = 'position:fixed;top:-9999px;left:0;width:' + targetEl.offsetWidth + 'px;'
        holder.appendChild(clone)
        document.body.appendChild(holder)
        try {
          window.__exportLog = []
          const xlog = (...a) => window.__exportLog.push(a.map(String).join(' '))
          const imgs = Array.from(clone.querySelectorAll('img'))
          // Lazy images never load while off-screen — force eager loading on the clone.
          imgs.forEach((img) => img.removeAttribute('loading'))
          await Promise.all(imgs.map(async (img) => {
            const src = img.getAttribute('src') || ''
            if (!src || src.startsWith('data:')) return
              try {
                const buf = await fetch(src, { redirect: 'follow' })
                const blob = await buf.blob()
                const reader = new FileReader()
                const dataUrl = await new Promise((resolve, reject) => {
                  reader.onload = () => resolve(reader.result)
                  reader.onerror = () => reject(new Error('Failed to read image'))
                  reader.readAsDataURL(blob)
                })
                img.src = dataUrl
              } catch {}
          }))
          xlog('after-fetch', imgs.map((i) => `${(i.getAttribute('src') || '').slice(0, 15)} nw=${i.naturalWidth} nh=${i.naturalHeight}`).join(' | '))
          // Wait for any remaining images (fetch failed) with a timeout guard so
          // the export can never hang forever.
          await Promise.all(imgs.map((img) => new Promise((resolve) => {
            if (img.complete || !img.getAttribute('src')) return resolve()
              const t = setTimeout(resolve, 10000)
              img.onload = () => { clearTimeout(t); resolve() }
              img.onerror = () => { clearTimeout(t); resolve() }
          })))

          // Match the user's thumbnail box to their upload's natural ratio
          const userImg = clone.querySelector('img[alt="Your thumbnail"]')
          if (userImg && userImg.naturalWidth > 0 && userImg.naturalHeight > 0) {
            const box = userImg.closest('.thumbnail')
            if (box) box.style.aspectRatio = `${userImg.naturalWidth} / ${userImg.naturalHeight}`
          }

          // Trim baked-in black bars (YouTube hqdefault 4:3 letterboxes) and
          // cover-crop every image to its exact rendered box so html2canvas never squishes it.
          await Promise.all(Array.from(clone.querySelectorAll('img')).map(async (img) => {
            if (!img.naturalWidth || !img.naturalHeight) return
              const rect = img.getBoundingClientRect()
              if (rect.width <= 0 || rect.height <= 0) return

                const fit = getComputedStyle(img).objectFit
                xlog('prerender-check', (img.alt || '').slice(0, 20), 'rect=' + rect.width.toFixed(1) + 'x' + rect.height.toFixed(1), 'fit=' + fit, 'nw=' + img.naturalWidth, 'nh=' + img.naturalHeight)

                const srcCanvas = document.createElement('canvas')
                srcCanvas.width = img.naturalWidth
                srcCanvas.height = img.naturalHeight
                const sCtx = srcCanvas.getContext('2d')
                try {
                  sCtx.drawImage(img, 0, 0)
                  const { data } = sCtx.getImageData(0, 0, srcCanvas.width, srcCanvas.height)
                  const w = srcCanvas.width
                  const h = srcCanvas.height
                  let top = 0
                  let bottom = h

                  const isRowBlack = (y) => {
                    for (let x = 0; x < w; x += 8) {
                      const i = (y * w + x) * 4
                      if (data[i] > 18 || data[i + 1] > 18 || data[i + 2] > 18) return false
                    }
                    return true
                  }

                  while (top < h * 0.25 && isRowBlack(top)) top++
                    while (bottom > h * 0.75 && isRowBlack(bottom - 1)) bottom--

                      const cleanH = Math.max(1, bottom - top)
                      const bw = rect.width
                      const bh = rect.height

                      const scale = Math.max(bw / w, bh / cleanH)
                      const drawW = w * scale * 2
                      const drawH = cleanH * scale * 2

                      const out = document.createElement('canvas')
                      out.width = Math.max(1, Math.round(bw * 2))
                      out.height = Math.max(1, Math.round(bh * 2))
                      const oCtx = out.getContext('2d')

                      oCtx.drawImage(
                        srcCanvas,
                        0, top, w, cleanH,
                        (out.width - drawW) / 2, (out.height - drawH) / 2, drawW, drawH
                      )

                      img.src = out.toDataURL('image/png')
                      img.style.objectFit = 'fill'
                      xlog('prerender-done', (img.alt || '').slice(0, 20), 'canvas=' + out.width + 'x' + out.height)
                } catch {}
          }))

          xlog('before-h2c', 'imgs=' + clone.querySelectorAll('img').length, 'dataUrls=' + Array.from(clone.querySelectorAll('img')).filter((i) => (i.getAttribute('src') || '').startsWith('data:')).length)
          const bg = getComputedStyle(document.documentElement).getPropertyValue('--bg-primary') || '#1e1e2c'
  const canvas = await html2canvas(clone, {
    scale: 2,
    backgroundColor: bg,
    logging: false,
    useCors: true,
  })

  // Apply the resolution preset: cover-crop into a fixed canvas without out-of-bounds black bars.
  let outCanvas = canvas
  const preset = EXPORT_PRESETS[presetKey]
  if (preset) {
    outCanvas = document.createElement('canvas')
    outCanvas.width = preset.w
    outCanvas.height = preset.h
    const ctx = outCanvas.getContext('2d')
    ctx.fillStyle = bg
    ctx.fillRect(0, 0, preset.w, preset.h)

    const targetW = preset.w
    const targetH = preset.h
    const srcW = canvas.width
    const srcH = canvas.height

    const targetRatio = targetW / targetH
    const srcRatio = srcW / srcH

    let wSrc, hSrc, sx, sy

    if (srcRatio > targetRatio) {
      // Source is wider than preset -> fit height, crop left/right equally
      hSrc = srcH
      wSrc = srcH * targetRatio
      sx = (srcW - wSrc) / 2
      sy = 0
    } else {
      // Source is taller than preset -> fit width, crop top/bottom equally
      wSrc = srcW
      hSrc = srcW / targetRatio

      // Clamp source height to canvas height to prevent out-of-bounds sampling
      if (hSrc > srcH) {
        hSrc = srcH
        wSrc = srcH * targetRatio
        sx = (srcW - wSrc) / 2
      } else {
        sx = 0
      }
      sy = 0 // Anchor at the top of the grid so titles and top row stay fully visible
    }

    ctx.drawImage(canvas, sx, sy, wSrc, hSrc, 0, 0, targetW, targetH)
  }

  const blob = await new Promise((resolve, reject) => {
    outCanvas.toBlob((b) => b ? resolve(b) : reject(new Error('Failed to encode canvas')), 'image/png')
  })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = (title || 'yt-preview') + '-preview.png'
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 30000)
        } catch (e) {
          throw e // The export modal shows the error inline.
        } finally {
          holder.remove()
        }
  }, [title, thumbnail])

  // Keyboard shortcut: R = shuffle the seeded fallback grid.
  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return
        if (e.key === 'r' || e.key === 'R') handleShuffleAll()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [handleShuffleAll])

  // Global paste handler
  useEffect(() => {
    const onPaste = (e) => {
      const items = e.clipboardData?.items
      if (!items) return
        for (const item of items) {
          if (item.type.startsWith('image/')) {
            e.preventDefault()
            handleImage(item.getAsFile())
            return
          }
        }
    }
    window.addEventListener('paste', onPaste)
    return () => window.removeEventListener('paste', onPaste)
  }, [handleImage])

  // Global drag & drop
  useEffect(() => {
    let dragCounter = 0
    const onDragEnter = (e) => {
      e.preventDefault()
      dragCounter++
      if (e.dataTransfer.types.includes('Files')) setDragging(true)
    }
    const onDragLeave = (e) => {
      e.preventDefault()
      dragCounter--
      if (dragCounter <= 0) { dragCounter = 0; setDragging(false) }
    }
    const onDragOver = (e) => e.preventDefault()
    const onDrop = (e) => {
      e.preventDefault()
      dragCounter = 0
      setDragging(false)
      const file = e.dataTransfer.files?.[0]
      if (file) handleImage(file)
    }
    window.addEventListener('dragenter', onDragEnter)
    window.addEventListener('dragleave', onDragLeave)
    window.addEventListener('dragover', onDragOver)
    window.addEventListener('drop', onDrop)
    return () => {
      window.removeEventListener('dragenter', onDragEnter)
      window.removeEventListener('dragleave', onDragLeave)
      window.removeEventListener('dragover', onDragOver)
      window.removeEventListener('drop', onDrop)
    }
  }, [handleImage])

  return (
    <>
    <Header
    theme={theme}
    onToggleTheme={toggleTheme}
    onOpenSettings={() => setSettingsOpen(true)}
    onExport={() => setExportOpen(true)}
    onOpenLibrary={handleOpenLibrary}
    />
    <DropOverlay active={dragging} />

    <EditorPanel
    title={title}
    duration={duration}
    channel={channel}
    onTitleChange={setTitle}
    onDurationChange={setDuration}
    onChannelChange={setChannel}
    onFileSelect={handleImage}
    onClear={handleClear}
    onRandomize={handleRandomize}
    onRandomizePosition={handleRandomizePosition}
    onShuffleAll={handleShuffleAll}
    />

    <nav className="yt-tabs" aria-label="View mode">
    <button className={'tab' + (view === 'home' ? ' active' : '')} onClick={() => setView('home')}>Home Grid</button>
    <button className={'tab' + (view === 'sidebar' ? ' active' : '')} onClick={() => setView('sidebar')}>Sidebar / Up Next</button>
    <button className={'tab' + (view === 'search' ? ' active' : '')} onClick={() => setView('search')}>Search Results</button>
    <button className={'tab' + (view === 'compare' ? ' active' : '')} onClick={() => setView('compare')}>Compare</button>
    </nav>

    {/* Combined search bar — available on every page. */}
    <div className="yt-search-bar-wrap">
    <YTPullBar
    query={query}
    onQueryChange={setQuery}
    niche={niche}
    onNicheChange={setNiche}
    types={types}
    onToggleType={handleToggleType}
    limit={limit}
    onLimitChange={setLimit}
    onPull={pull}
    loading={pulled.loading}
    error={pulled.error}
    count={visibleItems.length}
    />
    </div>

    {view === 'home' && (
      <HomeMerged
      thumbnail={thumbnail}
      title={displayTitle}
      duration={displayDuration}
      channel={displayChannel}
      onFileSelect={handleImage}
      videos={homeVideos}
      pulledItems={visibleItems}
      loading={pulled.loading}
      error={pulled.error}
      userPosition={userPosition}
      scrollKey={scrollKey}
      onPlaceAt={handlePlaceAtVisual}
      onPick={handlePullPick}
      />
    )}

    {view === 'sidebar' && (
      <SidebarView
      thumbnail={thumbnail}
      title={displayTitle}
      duration={displayDuration}
      channel={displayChannel}
      onFileSelect={handleImage}
      videos={visibleItems.length ? visibleItems : homeVideos}
      userPosition={userPosition}
      scrollKey={scrollKey}
      onPlaceAt={handlePlaceAtVisual}
      />
    )}

    {view === 'search' && (
      <SearchView
      thumbnail={thumbnail}
      title={displayTitle}
      duration={displayDuration}
      channel={displayChannel}
      onFileSelect={handleImage}
      videos={visibleItems.length ? visibleItems : homeVideos}
      userPosition={userPosition}
      scrollKey={scrollKey}
      onPlaceAt={handlePlaceAtVisual}
      />
    )}

    {view === 'compare' && (
      <CompareView
      items={compareItems}
      onRemove={handleCompareRemove}
      onClearAll={handleCompareClear}
      onAdd={() => setLibOpen(true)}
      title={displayTitle}
      duration={displayDuration}
      channel={displayChannel}
      />
    )}

    <MultiPreview
    items={library.map((it) => ({ id: it.id, url: it.dataUrl, title: it.name }))}
    onRemove={handleLibraryDelete}
    onOpenLibrary={() => setLibOpen(true)}
    />

    <SettingsModal
    open={settingsOpen}
    onClose={() => setSettingsOpen(false)}
    videoCount={videoCount}
    onVideoCountChange={setVideoCount}
    initialPosition={initialPosition}
    onChange={setInitialPosition}
    viewCounts={{ home: HOME_COUNT, sidebar: HOME_COUNT, search: HOME_COUNT }}
    onOpenLibrary={handleOpenLibrary}
    />

    <ExportModal
    open={exportOpen}
    onClose={() => setExportOpen(false)}
    view={view}
    title={title}
    onExport={handleExport}
    />

    <ThumbnailLibrary
    open={libOpen}
    onClose={handleCloseLibrary}
    library={library}
    onAdd={handleLibraryAdd}
    onPick={handleLibraryPick}
    onDelete={handleLibraryDelete}
    onAddToCompare={handleCompareAdd}
    />
    </>
  )
}

export default App
