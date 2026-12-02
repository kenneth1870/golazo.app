import { NavLink, useLocation } from "react-router-dom"
import { useTranslation } from "react-i18next"
import { useLiveCount } from "../contexts/LiveContext"
import { useAppFocus } from "../hooks/useAppFocus"

const HomeIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>
    <polyline points="9 22 9 12 15 12 15 22"/>
  </svg>
)
const LiveIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <circle cx="12" cy="12" r="3"/>
    <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41"/>
  </svg>
)
const ScoresIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <circle cx="12" cy="12" r="10"/>
    <polyline points="12 6 12 12 16 14"/>
  </svg>
)
const FavIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"/>
  </svg>
)
const MoreIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6"/>
    <path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18"/>
    <path d="M4 22h16"/>
    <path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20 7 22"/>
    <path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20 17 22"/>
    <path d="M18 2H6v7a6 6 0 0 0 12 0V2Z"/>
  </svg>
)

export default function BottomNav() {
  const { t }     = useTranslation()
  const liveCount = useLiveCount()
  const { wc_paused: wcPaused = true } = useAppFocus()
  const { pathname } = useLocation()
  const moreActive =
    pathname.startsWith("/leagues") ||
    pathname.startsWith("/mundial") ||
    pathname.startsWith("/news") ||
    pathname.startsWith("/compare") ||
    pathname.startsWith("/scores/results") ||
    pathname.startsWith("/predictor") ||
    pathname.startsWith("/leaderboard")

  return (
    <nav className="bottom-nav" aria-label={t("a11y.mainNav")}>
      <NavLink to="/" end className={({ isActive }) => `bottom-nav__item${isActive ? " bottom-nav__item--active" : ""}`}>
        <HomeIcon />
        <span className="bottom-nav__label">{t("nav.forYou", "For you")}</span>
      </NavLink>

      <NavLink to="/scores/live" className={({ isActive }) => `bottom-nav__item${isActive ? " bottom-nav__item--active" : ""}`}>
        <span className="bottom-nav__icon-wrap">
          <LiveIcon />
          {liveCount > 0 && <span className="bottom-nav__badge" aria-label={t("a11y.liveCount", { count: liveCount })} />}
        </span>
        <span className="bottom-nav__label">{t("nav.liveShort", "Live")}</span>
      </NavLink>

      <NavLink to="/scores/today" className={({ isActive }) => `bottom-nav__item${isActive ? " bottom-nav__item--active" : ""}`}>
        <ScoresIcon />
        <span className="bottom-nav__label">{t("time.today", "Today")}</span>
      </NavLink>

      <NavLink to="/favorites" className={({ isActive }) => `bottom-nav__item${isActive ? " bottom-nav__item--active" : ""}`}>
        <FavIcon />
        <span className="bottom-nav__label">{t("nav.favorites", "Favorites")}</span>
      </NavLink>

      <NavLink
        to={wcPaused ? "/leagues" : "/mundial"}
        className={() => `bottom-nav__item${moreActive ? " bottom-nav__item--active" : ""}`}
      >
        <MoreIcon />
        <span className="bottom-nav__label">{t("nav.more", "More")}</span>
      </NavLink>
    </nav>
  )
}
