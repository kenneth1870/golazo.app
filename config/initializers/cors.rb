require Rails.root.join("lib/football_api_config")

Rails.application.config.middleware.insert_before 0, Rack::Cors do
  allow do
    from_env = ENV.fetch("ALLOWED_ORIGINS", "").split(",").map(&:strip).reject(&:blank?)
    origins_list = if from_env.any?
      from_env
    elsif Rails.env.development?
      %w[http://localhost:3000 http://127.0.0.1:3000]
    else
      FootballApiConfig.app_origins
    end

    # Always allow the active deploy host on Fly / Render.
    origins_list = (Array(origins_list) + FootballApiConfig.app_origins).uniq if Rails.env.production?

    origins(*origins_list)

    resource "/api/*",
      headers: :any,
      methods: [ :get, :post, :put, :patch, :delete, :options, :head ]

    resource "/cable",
      headers: :any,
      methods: [ :get, :post, :options ]
  end
end
