import { useState, useEffect, useCallback, useMemo } from "react"
import { useNavigate, Link, useSearchParams } from "react-router-dom"
import { useTranslation } from "react-i18next"
import { useFavorites } from "../../hooks/useFavorites"
import { matchTeamName } from "../../utils/matchTeamName"
import { translateLeague } from "../../i18n/leagueNames"
import MatchRow from "../../components/MatchRow"
import EmptyState from "../../components/EmptyState"
import { usePageMeta } from "../../hooks/usePageMeta"
import { useAppFocus } from "../../hooks/useAppFocus"
import { useVisiblePolling } from "../../hooks/useVisiblePolling"
import { usePullRefresh } from "../../hooks/usePullRefresh"
import PullIndicator from "../../components/PullIndicator"
import OfflineBanner from "../../components/OfflineBanner"
import { fetchJson } from "../../utils/fetchJson"
import { navigateToMatch } from "../../utils/matchDetailCache"

import { useLiveScoresChannel } from "../../hooks/useLiveScoresChannel"

function toMatchRowMatch(m) {
  return {
    external_id: m.external_id,
    id: m.external_id,
    status: m.status || "live",
    minute: m.minute,
    minute_extra: m.minute_extra,
    home_score: m.home?.score ?? null,
    away_score: m.away?.score ?? null,
    home_red_cards: m.home?.red_cards ?? 0,
    away_red_cards: m.away?.red_cards ?? 0,
    home_team: { name: m.home?.name, flag_url: m.home?.logo },
    away_team: { name: m.away?.name, flag_url: m.away?.logo },
  }
}

function CompetitionBlock({ leagueName, leagueLogo, leagueCountry, matches, onMatchClick }) {
  const { t, i18n } = useTranslation()
  const sorted = [...matches].sort((a, b) => (a.minute ?? 0) - (b.minute ?? 0))

  return (
    <div className="widget-next-match mb-4">
      <div className="widget-title d-flex align-items-center" style={{ gap: 10 }}>
        {leagueLogo && (
          <img src={leagueLogo} alt="" className="logo-sm" loading="eager"
            onError={e => (e.target.style.display = "none")} />
        )}
        <h3 style={{ margin: 0 }}>{translateLeague(leagueName, i18n.language) ?? "Live"}</h3>
        <span style={{ marginLeft: "auto", fontSize: "0.72rem", color: "var(--muted)" }}>{leagueCountry}</span>
        <span className="live-badge">{t("status.live")}</span>
      </div>
      <div className="widget-body p-0">
        {sorted.map((m, i) => (
          <MatchRow
            key={m.external_id ?? i}
            match={toMatchRowMatch(m)}
            metaLabel={m.venue || undefined}
            showChevron
            showMeta
            onClick={() => onMatchClick(m)}
          />
        ))}
      </div>
    </div>
  )
}

export default function LivePage() {
  const { t, i18n } = useTranslation()
  const { clubs_primary: clubsPrimary, free_quota: freeQuota = true } = useAppFocus()
  const { favoriteTeamNames } = useFavorites()
  const [searchParams, setSearchParams] = useSearchParams()
  const mineOnly = searchParams.get("mine") === "1"
  usePageMeta(t("nav.live"), t("scores.metaDesc"))
  const [matches, setMatches] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError]     = useState(false)
  const [stale, setStale]     = useState(false)
  const [lastUpdated, setLastUpdated] = useState(null)
  const navigate = useNavigate()
  const onMatchClick = (match) => navigateToMatch(navigate, match)

  const isFavMatch = useCallback((m) => (
    favoriteTeamNames.some(name =>
      matchTeamName(m.home?.name, name, i18n.language) ||
      matchTeamName(m.away?.name, name, i18n.language)
    )
  ), [favoriteTeamNames, i18n.language])

  const favLive = useMemo(
    () => (favoriteTeamNames.length ? matches.filter(isFavMatch) : []),
    [matches, favoriteTeamNames.length, isFavMatch]
  )

  const displayMatches = useMemo(
    () => (mineOnly && favoriteTeamNames.length ? favLive : matches),
    [mineOnly, favoriteTeamNames.length, favLive, matches]
  )

  const load = useCallback((isRefresh = false) => {
    if (!isRefresh) setLoading(true)
    setError(false)
    setStale(false)
    return fetchJson("/api/v1/live_scores")
      .then(({ data, ok, offline, stale: isStale }) => {
        setStale(isStale)
        if (!ok || offline || !Array.isArray(data)) {
          setError(true)
          return
        }
        setMatches(data)
        setLastUpdated(new Date())
      })
      .catch(() => setError(true))
      .finally(() => { if (!isRefresh) setLoading(false) })
  }, [])

  const ptr = usePullRefresh(() => load(true), { disabled: loading && !matches.length })

  useEffect(() => { load() }, [load])

  const applyLiveScore = useCallback((d) => {
    setMatches(prev => {
      let touched = false
      const next = prev.map(m => {
        if (m.external_id !== d.external_id) return m
        if (m.home?.score === d.home_score && m.away?.score === d.away_score &&
            m.status === d.status && m.minute === d.minute &&
            m.minute_extra === d.minute_extra) return m
        touched = true
        return {
          ...m,
          status: d.status || m.status,
          minute: d.minute,
          minute_extra: d.minute_extra,
          home: { ...m.home, score: d.home_score },
          away: { ...m.away, score: d.away_score },
        }
      })
      if (touched) setLastUpdated(new Date())
      return touched ? next : prev
    })
  }, [])
  useLiveScoresChannel(applyLiveScore)

  useVisiblePolling(() => load(true), freeQuota ? 180000 : 30000)

  const byLeague = displayMatches.reduce((acc, m) => {
    const key = m.league_id ?? m.league_name ?? "other"
    if (!acc[key]) acc[key] = { leagueName: m.league_name, leagueLogo: m.league_logo, leagueCountry: m.league_country, matches: [] }
    acc[key].matches.push(m)
    return acc
  }, {})

  const groups = Object.values(byLeague).sort((a, b) =>
    (a.leagueName ?? "").localeCompare(b.leagueName ?? "")
  )

  if (loading && matches.length === 0) {
    return (
      <div className="site-section">
        <div className="container">
          <div className="loading-shimmer" style={{ height: 400, borderRadius: 12 }} />
        </div>
      </div>
    )
  }

  if (error && matches.length === 0) {
    return (
      <div className="site-section">
        <div className="container" style={{ textAlign: "center", paddingTop: 60 }}>
          <EmptyState
            icon="⚠️"
            title={t("error.failedToLoadLive")}
            action={
              <button className="btn btn-primary btn-sm" onClick={() => load()}>
                {t("error.retry")}
              </button>
            }
          />
        </div>
      </div>
    )
  }

  return (
    <div
      className="site-section"
      onTouchStart={ptr.onTouchStart}
      onTouchMove={ptr.onTouchMove}
      onTouchEnd={ptr.onTouchEnd}
    >
      {ptr.showIndicator && <PullIndicator distance={ptr.pullDist} refreshing={ptr.refreshing} />}
      <div className="container">
        <OfflineBanner stale={stale} updatedAt={lastUpdated} onRetry={() => load(true)} />

        <div className="d-flex align-items-center justify-content-between mb-3" style={{ flexWrap: "wrap", gap: 8 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <span className="live-dot" />
            <span style={{ fontWeight: 600 }}>{t("live.matchesLive", { count: displayMatches.length })}</span>
          </div>
          {lastUpdated && (
            <span style={{ fontSize: "0.72rem", color: "var(--muted)" }}>
              {t("live.updated")} {lastUpdated.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" })}
              <span style={{ marginLeft: 6 }}>· {freeQuota ? t("engage.priorityRefresh") : t("live.refreshes")}</span>
            </span>
          )}
        </div>

        {favoriteTeamNames.length > 0 && (
          <div className="live-filter-row mb-3">
            <button
              type="button"
              className={`filter-tab focus-brand${!mineOnly ? " active" : ""}`}
              onClick={() => setSearchParams({}, { replace: true })}
            >
              {t("scores.filterAll")}
            </button>
            <button
              type="button"
              className={`filter-tab focus-brand${mineOnly ? " active" : ""}`}
              onClick={() => setSearchParams({ mine: "1" }, { replace: true })}
              style={mineOnly ? { background: "rgba(238,30,70,.15)", borderColor: "rgba(238,30,70,.5)", color: "var(--accent)" } : undefined}
            >
              ★ {t("engage.yourClubs", { count: favLive.length })}
            </button>
          </div>
        )}

        {!mineOnly && favLive.length > 0 && (
          <div className="widget-next-match mb-4 live-watchlist-section">
            <div className="widget-title d-flex align-items-center" style={{ gap: 10 }}>
              <h3 style={{ margin: 0 }}>★ {t("engage.watchlistTitle")}</h3>
              <span className="live-badge">{t("status.live")}</span>
              <Link to="/scores/live?mine=1" style={{ marginLeft: "auto", fontSize: ".72rem", fontWeight: 700, color: "var(--accent)", textDecoration: "none" }}>
                {t("home.viewAll")}
              </Link>
            </div>
            <div className="widget-body p-0">
              {favLive.slice(0, 6).map((m, i) => (
                <MatchRow
                  key={m.external_id ?? i}
                  match={toMatchRowMatch(m)}
                  metaLabel={m.venue || undefined}
                  showChevron
                  showMeta
                  onClick={() => onMatchClick(m)}
                />
              ))}
            </div>
          </div>
        )}

        {groups.length === 0 ? (
          <EmptyState
            icon="⚽"
            title={mineOnly ? t("engage.yourClubsLive", { count: 0 }) : (clubsPrimary ? t("scores.noLiveClubs") : t("scores.noLive"))}
            description={mineOnly ? t("scores.noLiveNow") : t("live.checkBack")}
            action={
              <div style={{ display: "flex", gap: 8, justifyContent: "center", flexWrap: "wrap", marginTop: 8 }}>
                {mineOnly ? (
                  <button type="button" className="btn btn-primary btn-sm" onClick={() => setSearchParams({}, { replace: true })}>
                    {t("scores.filterAll")}
                  </button>
                ) : (
                  <Link to="/scores/today" className="btn btn-primary btn-sm">{t("time.today", "Today")}</Link>
                )}
                <Link to="/favorites" className="btn btn-outline-light btn-sm">{t("nav.favorites", "Favorites")}</Link>
              </div>
            }
          />
        ) : (
          groups.map((g, i) => (
            <CompetitionBlock
              key={g.leagueName ?? i}
              leagueName={g.leagueName}
              leagueLogo={g.leagueLogo}
              leagueCountry={g.leagueCountry}
              matches={g.matches}
              onMatchClick={onMatchClick}
            />
          ))
        )}
      </div>
    </div>
  )
}
