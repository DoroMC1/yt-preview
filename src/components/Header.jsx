import { useMemo } from 'react'
import './Header.css'

function Header({ theme, onToggleTheme, onOpenSettings, onExport, onOpenLibrary }) {
  const initial = useMemo(() => 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'[Math.floor(Math.random() * 26)], [])
  const logoTextFill = theme === 'light' ? '#0f0f0f' : 'white'

  return (
    <header className="yt-header">
      <div className="header-left">
        <button className="menu-btn" aria-label="Menu">
          <svg viewBox="0 0 24 24" width="24" height="24">
            <path fill="currentColor" d="M3 18h18v-2H3v2zm0-5h18v-2H3v2zm0-7v2h18V6H3z" />
          </svg>
        </button>
        <div className="yt-logo">
          <svg viewBox="0 0 90 20" width="90" height="20">
            <path fill="#ff0000" d="M27.97 3.12a3.02 3.02 0 0 0-2.12-2.13C23.73.5 14.6.5 14.6.5S5.47.5 3.35.99A3.02 3.02 0 0 0 1.23 3.12C.74 5.24.74 10 .74 10s0 4.76.49 6.88a3.02 3.02 0 0 0 2.12 2.13c2.12.49 11.25.49 11.25.49s9.13 0 11.25-.49a3.02 3.02 0 0 0 2.12-2.13c.49-2.12.49-6.88.49-6.88s0-4.76-.49-6.88z" />
            <path fill="#fff" d="M11.74 14.26L19.2 10l-7.46-4.26z" />
            <text x="32" y="15" fill={logoTextFill} fontFamily="Roboto, Arial, sans-serif" fontSize="14" fontWeight="bold">YouTube</text>
          </svg>
        </div>
      </div>
      <div className="header-center">
        <div className="search-bar">
          <input type="text" placeholder="Search" disabled />
          <button className="search-btn" aria-label="Search">
            <svg viewBox="0 0 24 24" width="20" height="20">
              <path fill="currentColor" d="M15.5 14h-.79l-.28-.27A6.47 6.47 0 0 0 16 9.5 6.5 6.5 0 1 0 9.5 16c1.61 0 3.09-.59 4.23-1.57l.27.28v.79l5 4.99L20.49 19l-4.99-5zm-6 0C7.01 14 5 11.99 5 9.5S7.01 5 9.5 5 14 7.01 14 9.5 11.99 14 9.5 14z" />
            </svg>
          </button>
        </div>
      </div>
      <div className="header-right">
        <button className="library-btn" aria-label="Thumbnail library" title="Thumbnail library" onClick={onOpenLibrary}>
          <svg viewBox="0 0 24 24" width="20" height="20">
            <path fill="currentColor" d="M20 6h-4V4H4v2h16zM4 10h16v10H4V10z" />
          </svg>
        </button>
        <button className="export-btn" aria-label="Export preview photo" title="Export a photo of the preview" onClick={onExport}>
          <svg viewBox="0 0 24 24" width="20" height="20">
            <path fill="currentColor" d="M12 16v2m0-2h8v6H4v-6zm-4-6l8-6 8 6-8-5.33L8 10z" />
          </svg>
        </button>
        <button className="settings-btn" aria-label="Settings" title="Settings" onClick={onOpenSettings}>
          <svg viewBox="0 0 24 24" width="20" height="20">
            <path fill="currentColor" d="M19.14 12.94a7.79 7.79 0 0 0 .05-.94 7.79 7.79 0 0 0-.05-.94l2.03-1.58a.5.5 0 0 0 .12-.64l-1.92-3.32a.5.5 0 0 0-.61-.22l-2.39.96a7.03 7.03 0 0 0-1.62-.94l-.36-2.54a.5.5 0 0 0-.5-.42h-3.84a.5.5 0 0 0-.5.42l-.36 2.54c-.59.24-1.13.55-1.62.94l-2.39-.96a.5.5 0 0 0-.61.22L2.66 8.84a.5.5 0 0 0 .12.64l2.03 1.58c-.04.31-.05.62-.05.94s.01.63.05.94l-2.03 1.58a.5.5 0 0 0-.12.64l1.92 3.32c.14.24.43.34.69.22l2.39-.96c.49.39 1.03.7 1.62.94l.36 2.54c.05.24.26.42.5.42h3.84c.24 0 .45-.18.5-.42l.36-2.54c.59-.24 1.13-.55 1.62-.94l2.39.96c.26.12.55.02.69-.22l1.92-3.32a.5.5 0 0 0-.12-.64l-2.03-1.58zM12 15.5a3.5 3.5 0 1 1 0-7 3.5 3.5 0 0 1 0 7z" />
          </svg>
        </button>
        <button className="theme-toggle" onClick={onToggleTheme}>
          {theme === 'dark' ? 'Enter Light Mode' : 'Enter Dark Mode'}
        </button>
        <div className="avatar">{initial}</div>
      </div>
    </header>
  )
}

export default Header
