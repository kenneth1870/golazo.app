# Finalize production hosts after boot. Supports legacy golazoapp.live plus
# free Fly (FLY_APP_NAME / APP_HOST) and Render (RENDER_EXTERNAL_HOSTNAME).
return unless Rails.env.production?

require Rails.root.join("lib/football_api_config")

Rails.application.config.hosts = FootballApiConfig.app_hosts
Rails.application.config.action_cable.allowed_request_origins = FootballApiConfig.app_origins
Rails.application.config.action_cable.url = "wss://#{FootballApiConfig.primary_host}/cable"
Rails.application.config.action_mailer.default_url_options = {
  host: FootballApiConfig.primary_host,
  protocol: "https"
}
