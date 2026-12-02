require "test_helper"

class FootballApiConfigTest < ActiveSupport::TestCase
  setup do
    @prev = {
      "APISPORTS_KEY" => ENV["APISPORTS_KEY"],
      "FOOTBALL_API_KEY" => ENV["FOOTBALL_API_KEY"],
      "RAPIDAPI_KEY" => ENV["RAPIDAPI_KEY"],
      "API_QUOTA_MODE" => ENV["API_QUOTA_MODE"],
      "APP_HOST" => ENV["APP_HOST"],
      "RENDER_EXTERNAL_HOSTNAME" => ENV["RENDER_EXTERNAL_HOSTNAME"],
      "ALLOWED_HOSTS" => ENV["ALLOWED_HOSTS"]
    }
  end

  teardown do
    @prev.each { |k, v| v.nil? ? ENV.delete(k) : ENV[k] = v }
  end

  test "prefers APISPORTS_KEY then legacy aliases" do
    ENV.delete("APISPORTS_KEY")
    ENV.delete("FOOTBALL_API_KEY")
    ENV["RAPIDAPI_KEY"] = "rapid"
    assert_equal "rapid", FootballApiConfig.api_key

    ENV["FOOTBALL_API_KEY"] = "football"
    assert_equal "football", FootballApiConfig.api_key

    ENV["APISPORTS_KEY"] = "direct"
    assert_equal "direct", FootballApiConfig.api_key
  end

  test "free_quota defaults to true" do
    ENV.delete("API_QUOTA_MODE")
    assert FootballApiConfig.free_quota?

    ENV["API_QUOTA_MODE"] = "paid"
    assert_not FootballApiConfig.free_quota?
  end

  test "app_hosts includes render and app host" do
    ENV["APP_HOST"] = "https://golazo-app.onrender.com/"
    ENV["RENDER_EXTERNAL_HOSTNAME"] = "golazo-app.onrender.com"
    ENV["ALLOWED_HOSTS"] = "custom.example"

    hosts = FootballApiConfig.app_hosts
    assert_includes hosts, "golazoapp.live"
    assert_includes hosts, "golazo-app.fly.dev"
    assert_includes hosts, "golazo-app.onrender.com"
    assert_includes hosts, "custom.example"
    assert_equal "golazo-app.onrender.com", FootballApiConfig.primary_host
    assert_equal "https://golazo-app.onrender.com", FootballApiConfig.primary_origin
  end
end
