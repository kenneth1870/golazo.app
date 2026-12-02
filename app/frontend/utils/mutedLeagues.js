import { storageGet, storageSet } from "./safeStorage"

const KEY = "golazo_muted_leagues"

export function loadMutedLeagues() {
  try {
    const raw = storageGet(KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? parsed.map(c => String(c).toUpperCase()) : []
  } catch {
    return []
  }
}

export function saveMutedLeagues(codes) {
  const next = [...new Set((codes || []).map(c => String(c).toUpperCase()).filter(Boolean))]
  storageSet(KEY, JSON.stringify(next))
  return next
}

export function muteLeague(code) {
  const upper = String(code || "").toUpperCase()
  if (!upper) return loadMutedLeagues()
  return saveMutedLeagues([...loadMutedLeagues(), upper])
}

export function unmuteLeague(code) {
  const upper = String(code || "").toUpperCase()
  return saveMutedLeagues(loadMutedLeagues().filter(c => c !== upper))
}
