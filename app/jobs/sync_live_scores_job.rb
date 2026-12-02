class SyncLiveScoresJob < ApplicationJob
  queue_as :default

  def perform
    unless FootballApiConfig.configured?
      Rails.logger.warn("[SyncLiveScoresJob] Skipping — APISPORTS_KEY not configured")
      return
    end

    WorldCupSync.new.sync_live unless AppFocus.wc_paused?
    ClubLiveSync.new.sync_live if AppFocus.clubs_primary?
  rescue => e
    Rails.logger.error("[SyncLiveScoresJob] #{e.class}: #{e.message}")
  end
end
