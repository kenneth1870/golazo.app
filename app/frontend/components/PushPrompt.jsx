import { useState, useEffect } from "react"
import { useTranslation } from "react-i18next"
import { usePushNotifications } from "../hooks/usePushNotifications"
import { useFavorites } from "../hooks/useFavorites"
import { scopeFromFavorites } from "../utils/pushScope"
import { claimPrompt, releasePrompt } from "../utils/promptCoordinator"
import { storageGet } from "../utils/safeStorage"
import { useAppFocus } from "../hooks/useAppFocus"

const DISMISSED_KEY = "golazo_push_dismissed_at"
const DISMISS_TTL_MS = 24 * 60 * 60 * 1000 // re-prompt after 1 day
const ONBOARDING_GRACE_MS = 60 * 60 * 1000

// Shown after a user views the page for a few seconds.
// Asks to enable goal alerts, optionally scoped to a favorite team.
export default function PushPrompt({ favoriteTeamName = null, paused = false }) {
  const { t } = useTranslation()
  const { push_enabled: pushEnabled = false } = useAppFocus()
  const { favorites } = useFavorites()
  const { supported, permission, subscribed, loading, subscribe, needsIosInstall } = usePushNotifications()
  const [visible, setVisible] = useState(false)
  const [done,    setDone]    = useState(false)
  const [errMsg,  setErrMsg]  = useState(null)

  useEffect(() => {
    if (!pushEnabled || paused) return
    if (!supported && !needsIosInstall) return
    if (permission === "denied") return
    if (subscribed) return
    // Value-first: only ask after the user follows something
    if (!favorites.length) return
    const onboardedAt = parseInt(storageGet("golazo_onboarded_at") || "0", 10)
    if (onboardedAt && Date.now() - onboardedAt < ONBOARDING_GRACE_MS) return
    // Migrate old permanent flag (value "1") to a timestamped key
    const oldKey = "golazo_push_dismissed"
    if (localStorage.getItem(oldKey)) {
      localStorage.setItem(DISMISSED_KEY, Date.now().toString())
      localStorage.removeItem(oldKey)
    }
    const dismissedAt = parseInt(localStorage.getItem(DISMISSED_KEY) || "0", 10)
    if (dismissedAt && Date.now() - dismissedAt < DISMISS_TTL_MS) return
    const timer = setTimeout(() => {
      if (claimPrompt("push")) setVisible(true)
    }, 8000)
    return () => clearTimeout(timer)
  }, [pushEnabled, supported, needsIosInstall, permission, subscribed, paused, favorites.length])

  useEffect(() => {
    if ((!pushEnabled || paused) && visible) {
      releasePrompt("push")
      setVisible(false)
    }
  }, [pushEnabled, paused, visible])

  if (!pushEnabled) return null
  if (paused || !visible || subscribed || done) return null
  if (permission === "denied") return null

  const dismiss = () => {
    releasePrompt("push")
    localStorage.setItem(DISMISSED_KEY, Date.now().toString())
    setVisible(false)
  }

  const enable = async () => {
    if (needsIosInstall) return
    setErrMsg(null)
    const scope = scopeFromFavorites(favorites)
    if (favoriteTeamName && !scope.teamNames.includes(favoriteTeamName)) {
      scope.teamNames = [...scope.teamNames, favoriteTeamName]
    }
    const result = await subscribe(scope.teamNames, scope.competitionCodes)
    if (result.ok) {
      setDone(true)
      setVisible(false)
      releasePrompt("push")
    } else if (result.error === "Permission denied") {
      dismiss()
    } else {
      setErrMsg(result.error || t("push.error"))
    }
  }

  return (
    <div className="push-prompt">
      <span className="push-prompt__emoji" aria-hidden="true">
        {needsIosInstall ? "📲" : "⚽"}
      </span>
      <div className="push-prompt__body">
        <div className="push-prompt__title">{t("push.getAlerts")}</div>
        <div className="push-prompt__text">
          {needsIosInstall
            ? t("push.iosHint")
            : favoriteTeamName
            ? t("push.teamAlerts", { team: favoriteTeamName })
            : t("push.generalAlerts")}
        </div>

        {errMsg && (
          <div className="push-prompt__error">⚠ {errMsg}</div>
        )}

        <div className="push-prompt__actions">
          {!needsIosInstall && (
            <button
              type="button"
              className="push-prompt__enable"
              onClick={enable}
              disabled={loading}
              style={{ opacity: loading ? .6 : 1, cursor: loading ? "default" : "pointer" }}
            >
              {loading ? t("push.enabling") : errMsg ? t("push.retry") : t("push.enable")}
            </button>
          )}
          <button type="button" className="push-prompt__later" onClick={dismiss}>
            {t("push.notNow")}
          </button>
        </div>
      </div>
      <button
        onClick={dismiss}
        type="button"
        className="push-prompt__dismiss focus-brand"
        aria-label={t("a11y.dismiss")}
      >✕</button>
    </div>
  )
}
