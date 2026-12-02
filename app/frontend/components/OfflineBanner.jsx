import { useMemo } from "react"
import { useTranslation } from "react-i18next"

function formatAge(updatedAt, t) {
  if (!updatedAt) return null
  const ms = Date.now() - new Date(updatedAt).getTime()
  if (Number.isNaN(ms) || ms < 0) return null
  const mins = Math.floor(ms / 60_000)
  if (mins < 1) return t("engage.updatedJustNow")
  if (mins < 60) return t("engage.updatedMins", { count: mins })
  const hours = Math.floor(mins / 60)
  return t("engage.updatedHours", { count: hours })
}

export default function OfflineBanner({ stale = false, updatedAt = null, onRetry }) {
  const { t } = useTranslation()
  const age = useMemo(() => formatAge(updatedAt, t), [updatedAt, t])
  if (!stale) return null

  return (
    <div className="offline-banner" role="status">
      <span>
        {t("error.offlineStale")}
        {age ? ` · ${age}` : ""}
      </span>
      {onRetry && (
        <button type="button" className="offline-banner__retry" onClick={onRetry}>
          {t("error.retry")}
        </button>
      )}
    </div>
  )
}
