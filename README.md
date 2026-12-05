# YouTube Thumbnail Previewer

Preview how your YouTube thumbnail looks in context — alongside real YouTube
video thumbnails in YouTube's actual UI layouts. You can also pull **real YouTube
search results** (thumbnails, titles, durations, view counts) directly from
inside the app.

## Features

- **Three preview modes**: Home Grid, Sidebar (Up Next), and Search Results
- **Upload your thumbnail**: click, drag & drop, or paste (Ctrl+V) anywhere on the page
- **Edit video details**: title, duration (auto-formatted), and channel name
- **Real YouTube search**: pick a topic or type a query, and the app pulls real
  YouTube results (thumbnails + metadata) via `/yt` — so search behaves like
  YouTube search and reliably returns **many results** (fan-out of multiple
  queries merged, not a single thin query)
- **Combined search bar on every page**: one working bar (query input + niche
  chips + video-type filters + result limit) above the view tabs; it auto-pulls
  when you type or pick a niche, and the results show in all three views
- **Minecraft Redstone niches** (data-driven): All, broad Redstone, Tutorials,
  Machines, Tricks, Ideas — so you can pull exactly the Redstone content you want
- **Compare view**: show several of your own thumbnails side by side as YouTube
  video cards (add them from the library via “Add to compare”) to pick the best one
- **Randomize**: shuffle surrounding thumbnails and your video's position in the layout
- **Persistent**: your thumbnail and settings are saved in localStorage across sessions
- **One-command start**: `./start.sh` installs, builds, and runs everything

## Quick start

```bash
./start.sh                 # installs deps, builds, runs on http://127.0.0.1:8733
```

Then open [http://127.0.0.1:8733/thumbnail/](http://127.0.0.1:8733/thumbnail/).

### Custom options

```bash
./start.sh --port 9000      # run on a custom port
./start.sh --skip-build     # skip the build step (reuse existing dist/)
PORT=8733 npm start         # equivalent to running start.sh
```

## Development

```bash
npm install
npm run dev          # Vite dev server on http://localhost:5173 (no /yt backend)
```

## Build (without the server)

```bash
npm run build
npm run preview
```

## The /yt backend

The local server (`server.js`) serves the built React app **and** a small `/yt`
endpoint that returns real YouTube search results:

```
GET /yt?q=<query>&limit=<1..100>
```

It uses **yt-dlp** (no YouTube API key needed). To return a lot of results even
for narrow topics, each request fans out a set of related queries (the base
query plus variations) and merges/dedupes them — which is why you get many videos
instead of a handful.

| Flag/env            | Default | Meaning                              |
|---------------------|---------|--------------------------------------|
| `YT_DLP`            | `yt-dlp`| path/name of the yt-dlp executable   |
| `YT_FANOUT`         | `5`     | how many related queries to fan out  |
| `YT_PER_QUERY`      | `12`   | max results fetched per query        |
| `PORT`              | `8733`  | server port                           |

## Niches (data-driven)

The niche chips in the search bar come from a single source of truth:
`src/niches.js`. To add, remove, or rename a niche, edit only that file — no
other code changes needed.

```js
export const NICHES = [
  { label: 'All', query: '' },
  { label: 'Minecraft Redstone', query: 'minecraft redstone' },
  ...
]
```

Each entry has two fields:

- `label` — the text shown on the chip (must be unique)
- `query` — the YouTube search term used when that chip is selected. Leave it
  empty (`''`) for "All", which pulls trending videos when no custom query is
  typed.

Rules:

1. **Keep `"All"` first** — it is the default niche and falls back to a
   trending pull when the user hasn't typed anything.
2. Only Minecraft-related niches are kept in this project; non-Minecraft
   topics were removed.
3. The app validates saved state against this list, so stale/unknown niche
   names from old localStorage entries automatically reset to "All".

## Dependencies

- **Node.js 18+**
- **yt-dlp** — install once, either via `pip install yt-dlp` or `pipx install yt-dlp`

## Tech Stack

- React 19
- Vite
- No external UI libraries
- yt-dlp for real YouTube search (server-side)

## License

MIT
