class ResolveKnockoutSlotsJob < ApplicationJob
  queue_as :default

  def perform
    return if AppFocus.wc_paused?
    unless FootballApiConfig.configured?
      Rails.logger.warn("[ResolveKnockoutSlotsJob] Skipping — APISPORTS_KEY not configured")
      return
    end

    resolved = WorldCupSync.new.resolve_knockout_from_api
    Rails.logger.info("[ResolveKnockoutSlotsJob] #{resolved} slot(s) resolved")
  end
end
