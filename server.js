// server.js — serves the built React app (under /thumbnail/) AND the /yt backend.
// /yt pulls real YouTube search results (via yt-dlp, no API key) into the shape
// the app expects. yt-dlp handles YouTube's anti-bot; the /yt handler fans out
// multiple queries and merges/dedupes so the search always returns many results.
// Runs on port 8733 so the same-origin fetch('/yt') works.

import http from 'node:http'
import fs from 'node:fs'
import path from 'node:path'
import { createRequire } from 'node:module'
import { spawn } from 'node:child_process'
import zlib from 'node:zlib'

const require = createRequire(import.meta.url)
const root = path.resolve(process.cwd())
const distDir = path.join(root, 'dist')
const PORT = process.env.PORT || 8733
const APP_PREFIX = '/thumbnail'

const YT_DLP = process.env.YT_DLP || 'yt-dlp'

// How many "niche" queries to fan out per request and how many results each.
// More queries x more results = a big pool we can pull from, which is what
// fixes the "only 2 videos" symptom (single thin queries return little).
const FANOUT = Number(process.env.YT_FANOUT || 5)
const PER_QUERY = Number(process.env.YT_PER_QUERY || 12)

// ── yt-dlp search helper ────────────────────────────────────
// Returns an array of {id,title,channel,thumb,duration,views,published,description,url}.
function ytSearchOnce(query, perQuery) {
  return new Promise((resolve, reject) => {
    // -J = dump JSON, --flat-playlist = search list, --no-playlist
    const args = [
      '-J', '--no-playlist', '--flat-playlist',
      '--max-downloads=' + perQuery,
      'ytsearch' + perQuery + ':' + query,
    ]
    const child = spawn(YT_DLP, args, { stdio: ['ignore', 'pipe', 'ignore'] })
    let out = ''
    const timer = setTimeout(() => { child.kill(); reject(new Error('yt-dlp timed out')) }, 30000)
    child.stdout.on('data', (d) => { out += d })
    child.on('error', (e) => { clearTimeout(timer); reject(e) })
    child.on('exit', (code) => {
      clearTimeout(timer)
      if (code !== 0) return reject(new Error('yt-dlp exited ' + code))
      try {
        const j = JSON.parse(out)
        const entries = j.entries || []
        resolve(entries.map((e) => ({
          id: e.id,
          title: e.title || '',
          channel: e.channel || e.uploader || '',
          url: e.url || ('https://www.youtube.com/watch?v=' + e.id),
          thumb: 'https://i.ytimg.com/vi/' + e.id + '/hqdefault.jpg',
          duration: formatDuration(e.duration),
          views: formatViews(e.view_count),
          published: '',
          description: e.description || '',
        })))
      } catch (err) { reject(err) }
    })
  })
}

// Build a pool of queries: the base query plus a few related variations.
// For a niche like "minecraft redstone" we also try "minecraft redstone tutorial",
// "minecraft redstone build", etc. so the pool is wide even when the exact
// phrase has few results.
function buildQueries(query) {
  const base = query.trim()
  const words = base.toLowerCase().split(/\s+/).filter(Boolean)
  const queries = [base]

  // Keep a few short variants so narrow phrases get more results.
  const variants = []
  for (const w of words.slice(0, 2)) variants.push(w)
  // Common topic modifiers — cheap, broadens the pool without changing intent.
  const modifiers = ['tutorial', 'build', 'top', 'best', 'epic', 'minecraft']
  for (const w of words.slice(0, 1)) {
    for (const mod of modifiers) {
      const q = (w === 'minecraft' && mod === 'minecraft') ? 'minecraft' : w + ' ' + mod
      if (q.length > 2 && q !== base) variants.push(q)
    }
  }
  for (const v of variants) {
    if (queries.length < FANOUT && !queries.includes(v)) queries.push(v)
  }
  return queries.slice(0, FANOUT)
}

async function ytSearch(query, limit) {
  const queries = buildQueries(query)
  const seen = new Set()
  const items = []
  // Pull each query in parallel (capped) — yt-dlp handles concurrency well.
  const results = await Promise.allSettled(
    queries.map((q) => ytSearchOnce(q, PER_QUERY))
  )
  let firstError = null
  for (const r of results) {
    if (r.status !== 'fulfilled') {
      if (!firstError) firstError = r.reason
      continue
    }
    for (const it of r.value) {
      if (it.id && !seen.has(it.id)) {
        seen.add(it.id)
        items.push(it)
        if (items.length >= limit) break
      }
    }
    if (items.length >= limit) break
  }
  // If every query failed, surface the error instead of a silent empty list.
  if (items.length === 0 && firstError) throw firstError
  return items.slice(0, limit)
}

function formatDuration(seconds) {
  if (seconds == null) return ''
  let total = Math.floor(seconds)
  if (Number.isNaN(total)) return ''
  const h = Math.floor(total / 3600)
  const m = Math.floor((total % 3600) / 60)
  const s = total % 60
  if (h > 0) return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
  return `${m}:${String(s).padStart(2, '0')}`
}

function formatViews(count) {
  const n = Number(count) || 0
  if (n >= 1000000) return (n / 1000000).toFixed(1) + 'M views'
  if (n >= 1000) return (n / 1000).toFixed(1) + 'K views'
  return n + ' views'
}

// ── static file resolution ──────────────────────────────────
function resolveFile(requestPath) {
  try {
    const p = decodeURIComponent(requestPath)
    const stripped = p.slice(APP_PREFIX.length)
    const clean = stripped.replace(/^[\/]+/, '').replace(/\/+/g, '/')
    const full = path.join(distDir, clean)
    if (!full.startsWith(distDir)) return null
    if (!fs.existsSync(full)) return null
    if (!fs.statSync(full).isFile()) return null
    return full
  } catch {
    return null
  }
}

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.json': 'application/json',
  '.woff2': 'font/woff2',
}

const server = http.createServer((req, res) => {
  let url
  try {
    url = new URL(req.url, `http://localhost:${PORT}`)
  } catch {
    res.writeHead(400); res.end('Bad request'); return
  }
  handle(req, res, url)
})

async function handle(req, res, url) {
  try {
    if (url.pathname === '/yt') {
      const q = url.searchParams.get('q') || ''
      const limit = Math.min(Number(url.searchParams.get('limit')) || 40, 100)
      if (!q) {
        res.writeHead(200, { 'Content-Type': 'application/json' })
        res.end(JSON.stringify({ ok: true, items: [] }))
        return
      }
      let items
      try {
        items = await ytSearch(q, limit)
      } catch (e) {
        const msg = e.message || 'YouTube search failed'
        res.writeHead(500, { 'Content-Type': 'application/json' })
        res.end(JSON.stringify({ ok: false, error: /ENOENT/.test(msg) ? 'yt-dlp not found — install it with `pip install yt-dlp`' : msg }))
        return
      }
      res.writeHead(200, { 'Content-Type': 'application/json' })
      res.end(JSON.stringify({ ok: true, items }))
      return
    }

    if (url.pathname === '/health') {
      res.writeHead(200, { 'Content-Type': 'application/json' })
      res.end(JSON.stringify({ ok: true, port: PORT, time: new Date().toISOString() }))
      return
    }

    const file = resolveFile(req.url)
    if (file) {
      const buf = fs.readFileSync(file)
      const ext = path.extname(file).toLowerCase()
      res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream' })
      res.end(buf)
      return
    }

    const indexFile = path.join(distDir, 'index.html')
    const buf = fs.readFileSync(indexFile)
    res.writeHead(200, { 'Content-Type': MIME['.html'] })
    res.end(buf)
  } catch (e) {
    res.writeHead(500, { 'Content-Type': 'application/json' })
    res.end(JSON.stringify({ ok: false, error: e.message || 'Server error' }))
  }
}

process.on('uncaughtException', (e) => console.error('uncaughtException:', e.message))
process.on('unhandledRejection', (e) => console.error('unhandledRejection:', e.message))

server.listen(PORT, () => {
  console.log(`yt-preview server running at http://127.0.0.1:${PORT}`)
  console.log(`  app  -> http://127.0.0.1:${PORT}/thumbnail/`)
  console.log(`  yt   -> http://127.0.0.1:${PORT}/yt?q=music&limit=20`)
  console.log(`  uses yt-dlp (fan-out ${FANOUT} x ${PER_QUERY})`)
})
