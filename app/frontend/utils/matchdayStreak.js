import { storageGet, storageSet } from "./safeStorage"

const KEY = "golazo_matchday_streak"

function todayKey(tz = Intl.DateTimeFormat().resolvedOptions().timeZone) {
  return new Date().toLocaleDateString("en-CA", { timeZone: tz })
}

function yesterdayKey(tz = Intl.DateTimeFormat().resolvedOptions().timeZone) {
  const d = new Date()
  d.setDate(d.getDate() - 1)
  return d.toLocaleDateString("en-CA", { timeZone: tz })
}

/** Record a matchday open; returns { count, justIncremented }. */
export function touchMatchdayStreak() {
  const today = todayKey()
  let data = { last: null, count: 0 }
  try {
    data = JSON.parse(storageGet(KEY) || "{}") || data
  } catch {
    data = { last: null, count: 0 }
  }

  if (data.last === today) {
    return { count: data.count || 0, justIncremented: false }
  }

  const yday = yesterdayKey()
  const nextCount = data.last === yday ? (data.count || 0) + 1 : 1
  const next = { last: today, count: nextCount }
  storageSet(KEY, JSON.stringify(next))
  return { count: nextCount, justIncremented: true }
}

export function getMatchdayStreak() {
  try {
    const data = JSON.parse(storageGet(KEY) || "{}")
    return data?.count || 0
  } catch {
    return 0
  }
}
