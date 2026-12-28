// The prologue's two automatic entries predate the player's first memory.
const introEntries = new Set([
  '带上旧杯、多肉和耳机离开了写字楼',
  '开出隧道，第一次看见雪线上的蓝天',
])

// Presentation only. The physical objects and keyboard shortcuts stay usable.
export function hudAccess(d) {
  const legacy = d?.hudVersion !== 1 || d.run > 1 || d.chapter > 0
  const station = legacy || d.station > 0 || d.visit > 0 || d.leg > 1
  // A quiet trip can produce a chapter page without a photo or a discovery.
  const journal = legacy || d.pages?.length > 0 || d.photos?.length > 0 || Object.keys(d.found ?? {}).length > 0 ||
    !!d.events?.some(entry => entry && !introEntries.has(entry))
  const decor = legacy || !!d.decorOpen || d.coins >= 40 || d.stars?.[0] > 0
  return {legacy, station, journal, decor}
}
