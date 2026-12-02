import { Link } from "react-router-dom"
import { useTranslation } from "react-i18next"
import { useFavorites, competitionFavId } from "../hooks/useFavorites"
import { usePageMeta } from "../hooks/usePageMeta"
import { useAppFocus } from "../hooks/useAppFocus"
import FavoriteTeamPicker from "../components/FavoriteTeamPicker"
import ClubCompetitionChips from "../components/ClubCompetitionChips"
import { clubTeamPath } from "../utils/clubTeamPath"
import FlagImg from "../components/FlagImg"
import { translateTeam } from "../i18n/teamNames"
import { translateLeague } from "../i18n/leagueNames"

export default function FavoritesPage() {
  const { t, i18n } = useTranslation()
  const { favorites, removeFavorite } = useFavorites()
  const { clubs_primary: clubsPrimary, wc_paused: wcPaused = true } = useAppFocus()
  usePageMeta(t("favorites.metaTitle", "Your favorites"), t("favorites.metaDesc", "Teams and leagues you follow on Golazo."))

  const teams = favorites.filter(f => f.type === "team")
  const leagues = favorites.filter(f => f.type === "competition")

  return (
    <div className="site-section favorites-page">
      <div className="container">
        <div className="title-section mb-4">
          <h1 className="heading" style={{ fontSize: "1.45rem", marginBottom: 6 }}>
            {t("nav.favorites", "Favorites")}
          </h1>
          <p style={{ color: "var(--muted)", fontSize: ".9rem", margin: 0 }}>
            {t("favorites.subtitle", "Follow clubs and leagues for a cleaner For you feed and faster alerts.")}
          </p>
        </div>

        <div className="favorites-page__actions mb-4" style={{ display: "flex", flexWrap: "wrap", gap: 10 }}>
          <Link to="/scores/today?myteams=1" className="btn btn-primary btn-sm">
            {t("scores.myTeams", "My Teams")} →
          </Link>
          <Link to="/scores/live?mine=1" className="btn btn-outline-light btn-sm">
            {t("nav.liveShort", "Live")}
          </Link>
          <Link to="/news?tab=foryou" className="btn btn-outline-light btn-sm">
            {t("news.forYou", "For You")}
          </Link>
          {!clubsPrimary && !wcPaused && (
            <>
              <Link to="/compare" className="btn btn-outline-light btn-sm">
                {t("engage.challengeFriend")}
              </Link>
              <Link to="/leaderboard" className="btn btn-outline-light btn-sm">
                {t("nav.leaderboard")}
              </Link>
            </>
          )}
        </div>

        {(teams.length > 0 || leagues.length > 0) && (
          <div className="favorites-page__alerts mb-4">
            <p style={{ color: "var(--muted)", fontSize: ".82rem", margin: "0 0 8px" }}>
              {t("engage.alertsHint")}
            </p>
          </div>
        )}

        {teams.length === 0 && leagues.length === 0 && (
          <div className="home-follow-cta mb-4">
            <p>{t("favorites.emptyHint", "Add clubs below to personalize For you, alerts, and My Teams.")}</p>
          </div>
        )}

        {teams.length > 0 && (
          <section className="mb-4">
            <h2 style={{ fontSize: ".72rem", letterSpacing: ".12em", textTransform: "uppercase", color: "var(--muted)", fontWeight: 800, marginBottom: 12 }}>
              {t("favorites.teams", "Teams")}
            </h2>
            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              {teams.map(team => {
                const path = team.league_code
                  ? clubTeamPath(team.league_code, team.slug || team.name)
                  : team.id ? `/teams/${team.id}` : "/favorites"
                return (
                  <div key={`${team.type}-${team.id ?? team.name}`} className="favorites-page__row">
                    <Link to={path} className="favorites-page__link">
                      <FlagImg src={team.flag_url} name={team.name} size={28} />
                      <span>{translateTeam(team.name, i18n.language) || team.name}</span>
                    </Link>
                    <button
                      type="button"
                      className="favorites-page__remove"
                      onClick={() => removeFavorite("team", team.id)}
                      aria-label={t("favorites.remove", "Remove")}
                    >
                      ✕
                    </button>
                  </div>
                )
              })}
            </div>
          </section>
        )}

        {leagues.length > 0 && (
          <section className="mb-4">
            <h2 style={{ fontSize: ".72rem", letterSpacing: ".12em", textTransform: "uppercase", color: "var(--muted)", fontWeight: 800, marginBottom: 12 }}>
              {t("favorites.leagues", "Leagues")}
            </h2>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
              {leagues.map(league => {
                const code = competitionFavId(league) || league.code || league.id
                return (
                  <div key={`comp-${code}`} className="favorites-page__chip">
                    <Link to={`/scores/today?league=${encodeURIComponent(code)}`}>
                      {translateLeague(code, i18n.language) || league.name || code}
                    </Link>
                    <button
                      type="button"
                      onClick={() => removeFavorite("competition", code)}
                      aria-label={t("favorites.remove", "Remove")}
                    >
                      ✕
                    </button>
                  </div>
                )
              })}
            </div>
          </section>
        )}

        <section className="mb-4">
          <h2 style={{ fontSize: ".72rem", letterSpacing: ".12em", textTransform: "uppercase", color: "var(--muted)", fontWeight: 800, marginBottom: 12 }}>
            {t("favorites.addTeams", "Add clubs")}
          </h2>
          <FavoriteTeamPicker />
        </section>

        <section>
          <h2 style={{ fontSize: ".72rem", letterSpacing: ".12em", textTransform: "uppercase", color: "var(--muted)", fontWeight: 800, marginBottom: 12 }}>
            {t("home.clubCompetitions", "Competitions")}
          </h2>
          <ClubCompetitionChips compact />
        </section>
      </div>
    </div>
  )
}
