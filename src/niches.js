// ─── Search bar niches (data-driven) ──────────────────────
// Every entry here becomes a chip in the search bar. To add a niche,
// append an object with:
//   - label: what shows on the chip
//   - query: the YouTube search term used when that chip is picked
// Example: { label: 'Minecraft Redstone Clocks', query: 'minecraft redstone clock' }
//
// The "All" niche must stay first: it pulls trending videos when no custom
// query is typed.

export const NICHES = [
  { label: 'All', query: '' },
  { label: 'Minecraft Redstone', query: 'minecraft redstone' },
  { label: 'Redstone Tutorials', query: 'minecraft redstone tutorial' },
  { label: 'Redstone Machines', query: 'minecraft redstone machine' },
  { label: 'Redstone Tricks', query: 'minecraft redstone trick' },
  { label: 'Redstone Ideas', query: 'minecraft redstone idea' },
]
