import { Link } from "react-router-dom"
import { useTranslation } from "react-i18next"
import MatchRow from "./MatchRow"
import { matchTeamName } from "../utils/matchTeamName"
import { navigateToMatch } from "../utils/matchDetailCache"

/** Tonight/today strip for followed clubs — Home For you. */
export default function MatchdayDigest({
  todayMatches = [],
  favoriteTeamNames = [],
  navigate,
  streak = 0,
}) {
  const { t, i18n } = useTranslation()

  if (!favoriteTeamNames.length) return null

  const yours = todayMatches.filter(m =>
    favoriteTeamNames.some(name =>
      matchTeamName(m.home_team?.name, name, i18n.language) ||
      matchTeamName(m.away_team?.name, name, i18n.language)
    )
  )

  const live = yours.filter(m => m.status === "live")
  const upcoming = yours
    .filter(m => m.status === "scheduled")
    .sort((a, b) => new Date(a.kickoff_at || 0) - new Date(b.kickoff_at || 0))
  const finished = yours.filter(m => ["finished", "FT", "AET", "PEN"].includes(m.status) || m.status === "finished")

  const spotlight = live.length ? live : upcoming.slice(0, 3)
  if (!spotlight.length && !finished.length) return null

  return (
    <section className="matchday-digest" aria-label={t("engage.matchdayDigest")}>
      <div className="matchday-digest__head">
        <div>
          <div className="matchday-digest__eyebrow">
            {live.length > 0
              ? t("engage.yourClubsLive", { count: live.length })
              : t("engage.matchdayTonight")}
          </div>
          {streak >= 2 && (
            <div className="matchday-digest__streak">
              {t("engage.streak", { count: streak })}
            </div>
          )}
        </div>
        <Link to="/scores/today?myteams=1" className="matchday-digest__all">
          {t("scores.myTeams")} →
        </Link>
      </div>

      {spotlight.length > 0 ? (
        <div className="matchday-digest__list">
          {spotlight.map((m, i) => (
            <div
              key={m.id ?? m.external_id ?? i}
              className="matchday-digest__row"
              style={{ borderBottom: i < spotlight.length - 1 ? "1px solid var(--border)" : "none" }}
            >
              <MatchRow
                match={m}
                showDate={false}
                showChevron
                onClick={() => navigateToMatch(navigate, m)}
              />
            </div>
          ))}
        </div>
      ) : (
        <div className="matchday-digest__done">
          <span>{t("engage.matchdayDone", { count: finished.length })}</span>
          <Link to="/scores/live" className="btn btn-outline-light btn-sm">{t("nav.liveShort")}</Link>
        </div>
      )}
    </section>
  )
}
