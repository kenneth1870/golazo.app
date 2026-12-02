import { useEffect } from "react"
import { Link, useLocation } from "react-router-dom"
import { useTranslation } from "react-i18next"
import { useFavorites } from "../hooks/useFavorites"
import { useLiveCount } from "../contexts/LiveContext"

/** Compact bar above bottom nav when favorites exist and something is live. */
export default function LiveWatchlistBar() {
  const { t } = useTranslation()
  const { favoriteTeamNames } = useFavorites()
  const liveCount = useLiveCount()
  const { pathname } = useLocation()

  const visible = favoriteTeamNames.length > 0 && liveCount > 0 && !pathname.startsWith("/scores/live")

  useEffect(() => {
    document.body.classList.toggle("has-live-watchlist", visible)
    return () => document.body.classList.remove("has-live-watchlist")
  }, [visible])

  if (!visible) return null

  return (
    <div className="live-watchlist-bar" role="status">
      <Link to="/scores/live?mine=1" className="live-watchlist-bar__link">
        <span className="live-dot" aria-hidden="true" />
        <span className="live-watchlist-bar__text">
          {t("engage.watchlistCta", { count: liveCount })}
        </span>
        <span className="live-watchlist-bar__go" aria-hidden="true">→</span>
      </Link>
    </div>
  )
}
