# Resolves football API credentials and free-tier quota behaviour.
# Lives under lib/ so initializers can load it before Zeitwerk autoloads app/.
#
# Preferred env: APISPORTS_KEY (direct api-sports.io).
# Fallbacks kept for older Render/.env setups: FOOTBALL_API_KEY, RAPIDAPI_KEY.
module FootballApiConfig
  module_function

  def api_key
    ENV["APISPORTS_KEY"].presence ||
      ENV["FOOTBALL_API_KEY"].presence ||
      ENV["RAPIDAPI_KEY"].presence
  end

  def configured?
    api_key.present?
  end

  # Default true — keep background jobs under ~100 req/day free plans.
  # Set API_QUOTA_MODE=paid to restore aggressive polling.
  def free_quota?
    ENV.fetch("API_QUOTA_MODE", "free") != "paid"
  end

  # Hostnames the app may serve (no scheme). Used for Host authorization,
  # Action Cable origins, and mailer URLs on free Fly / Render hosts.
  def app_hosts
    defaults = %w[
      golazo-app.fly.dev
      golazoapp.live
      www.golazoapp.live
      golazo.app
      www.golazo.app
    ]
    from_env = ENV.fetch("ALLOWED_HOSTS", "").split(",").map { |h| normalize_host(h) }.reject(&:blank?)
    extras = [
      normalize_host(ENV["APP_HOST"]),
      normalize_host(ENV["RENDER_EXTERNAL_HOSTNAME"]),
      normalize_host(ENV["FLY_APP_NAME"] && "#{ENV['FLY_APP_NAME']}.fly.dev")
    ].compact
    (defaults + from_env + extras).uniq
  end

  def app_origins
    app_hosts.map { |h| "https://#{h}" }
  end

  def primary_host
    normalize_host(ENV["APP_HOST"]) ||
      normalize_host(ENV["RENDER_EXTERNAL_HOSTNAME"]) ||
      normalize_host(ENV["FLY_APP_NAME"] && "#{ENV['FLY_APP_NAME']}.fly.dev") ||
      "golazo-app.fly.dev"
  end

  def primary_origin
    "https://#{primary_host}"
  end

  def normalize_host(value)
    return nil if value.blank?

    value.to_s.strip
         .sub(/\Ahttps?:\/\//i, "")
         .sub(%r{/\z}, "")
         .presence
  end
end
