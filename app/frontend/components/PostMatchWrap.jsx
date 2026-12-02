import { Link } from "react-router-dom"
import { useTranslation } from "react-i18next"
import { buildMatchShareText, shareMatchText } from "../utils/matchShare"

/** Compact FT wrap: result, share, next actions. */
export default function PostMatchWrap({
  homeName,
  awayName,
  homeScore,
  awayScore,
  statusShort,
  events,
  homeTeamRaw,
  round,
  predictionPoints = null,
}) {
  const { t } = useTranslation()
  const hs = homeScore ?? 0
  const as = awayScore ?? 0
  const winner = hs > as ? homeName : as > hs ? awayName : null

  async function onShare() {
    const text = buildMatchShareText({
      homeName,
      awayName,
      homeScore: hs,
      awayScore: as,
      statusShort,
      isLive: false,
      events,
      homeTeamRaw,
      round,
      t,
    })
    await shareMatchText({ title: `${homeName} ${hs}–${as} ${awayName}`, text })
  }

  return (
    <section className="post-match-wrap" aria-label={t("engage.postMatchTitle")}>
      <div className="post-match-wrap__result">
        <div className="post-match-wrap__eyebrow">{t("engage.fullTime")}</div>
        <div className="post-match-wrap__score">
          {homeName} {hs}–{as} {awayName}
        </div>
        <div className="post-match-wrap__line">
          {winner
            ? t("engage.winnerLine", { team: winner })
            : t("match.draw")}
          {predictionPoints != null && (
            <span className="post-match-wrap__pts">
              {" · "}{t("engage.predictionPts", { pts: predictionPoints })}
            </span>
          )}
        </div>
      </div>
      <div className="post-match-wrap__actions">
        <button type="button" className="btn btn-primary btn-sm" onClick={onShare}>
          {t("match.share")}
        </button>
        <Link to="/scores/today" className="btn btn-outline-light btn-sm">
          {t("time.today")}
        </Link>
        <Link to="/leaderboard" className="btn btn-outline-light btn-sm">
          {t("nav.leaderboard")}
        </Link>
      </div>
    </section>
  )
}
