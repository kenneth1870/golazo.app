module Api
  module V1
    class ClubTeamsController < BaseController
      include ApiMatchNormalizer

      # Free tier: only a few leagues, prefer cache, fetch at most 2 cold leagues.
      ONBOARDING_CODES = %w[CRC LMX PL LAL].freeze

      # Offline-friendly picker seed so onboarding never hangs on empty API cache.
      SEED_TEAMS = [
        { id: "Deportivo Saprissa", name: "Deportivo Saprissa", league_code: "CRC", flag_url: nil, code: "SAP", group: nil },
        { id: "LD Alajuelense", name: "LD Alajuelense", league_code: "CRC", flag_url: nil, code: "ALA", group: nil },
        { id: "Club Sport Herediano", name: "Club Sport Herediano", league_code: "CRC", flag_url: nil, code: "HER", group: nil },
        { id: "Club America", name: "Club America", league_code: "LMX", flag_url: nil, code: "AME", group: nil },
        { id: "CF Monterrey", name: "CF Monterrey", league_code: "LMX", flag_url: nil, code: "MON", group: nil },
        { id: "Tigres UANL", name: "Tigres UANL", league_code: "LMX", flag_url: nil, code: "TIG", group: nil },
        { id: "Chivas Guadalajara", name: "Chivas Guadalajara", league_code: "LMX", flag_url: nil, code: "CHI", group: nil },
        { id: "Manchester City", name: "Manchester City", league_code: "PL", flag_url: nil, code: "MCI", group: nil },
        { id: "Arsenal", name: "Arsenal", league_code: "PL", flag_url: nil, code: "ARS", group: nil },
        { id: "Liverpool", name: "Liverpool", league_code: "PL", flag_url: nil, code: "LIV", group: nil },
        { id: "Real Madrid", name: "Real Madrid", league_code: "LAL", flag_url: nil, code: "RMA", group: nil },
        { id: "FC Barcelona", name: "FC Barcelona", league_code: "LAL", flag_url: nil, code: "BAR", group: nil },
        { id: "Atletico Madrid", name: "Atletico Madrid", league_code: "LAL", flag_url: nil, code: "ATM", group: nil },
        { id: "Inter Miami", name: "Inter Miami", league_code: "MLS", flag_url: nil, code: "MIA", group: nil },
        { id: "LAFC", name: "LAFC", league_code: "MLS", flag_url: nil, code: "LAF", group: nil }
      ].freeze

      def index
        teams = []
        seen  = Set.new
        fetched = 0
        max_fetch = FootballApiConfig.free_quota? ? 2 : AppFocus::FEATURED_CLUB_CODES.size

        index_codes.each do |code|
          data = Rails.cache.read("standings_#{code}")
          if data.blank? && fetched < max_fetch
            data = cached_standings(code)
            fetched += 1
          end
          next if data.blank?

          flatten_standings(data).each do |row|
            name = row.dig(:team, :name)
            next if name.blank? || seen.include?(name)

            seen.add(name)
            teams << {
              id:          name,
              name:        name,
              flag_url:    row.dig(:team, :flag_url),
              code:        row.dig(:team, :code),
              league_code: code,
              group:       nil
            }
          end
        end

        # Prefer API/cache teams; fall back to seed so onboarding always works.
        if teams.empty?
          maybe_warm_onboarding_standings!
          teams = SEED_TEAMS.map(&:dup)
        end

        render json: teams.sort_by { |t| t[:name].to_s.downcase }
      rescue StandardError => e
        Rails.logger.error("[ClubTeamsController#index] #{e.message}")
        render json: SEED_TEAMS.map(&:dup)
      end

      def show
        code = params[:code].to_s.upcase
        slug = params[:slug].to_s
        league_id = AppFocus.league_id_for(code)
        return render(json: { error: "not_found" }, status: :not_found) unless league_id && slug.present?

        standing = find_standing(code, slug)
        return render(json: { error: "not_found" }, status: :not_found) unless standing

        team_name = standing.dig(:team, :name)
        tz = sanitize_tz(params[:tz])
        today = TZInfo::Timezone.get(tz).now.to_date

        upcoming = []
        recent = []
        if FootballApiConfig.configured?
          client = LiveScoresClient.new
          raw = client.matches_for_league(league_id, from: today - 30, to: today + 30, code: code, timezone: tz)
                    .reject { |m| AppFocus.excluded_match?(m) }

          seen = {}
          team_matches = raw.filter_map do |m|
            next unless team_in_match?(m, team_name)
            key = m[:external_id].to_s
            next if key.blank? || seen[key]

            seen[key] = true
            normalize_api_match(m)
          end

          team_matches = refresh_club_fixtures(team_matches)
          upcoming = team_matches.select { |m| m[:status] == "scheduled" }.sort_by { |m| m[:kickoff_at].to_s }
          recent   = team_matches.select { |m| m[:status] == "finished" }.sort_by { |m| m[:kickoff_at].to_s }.reverse
        end

        render json: {
          team: standing[:team].merge(slug: slug, league_code: code),
          standing: standing.except(:team),
          competition: competition_json(code),
          upcoming: upcoming.first(8),
          recent: recent.first(8)
        }
      rescue => e
        Rails.logger.error("[ClubTeamsController] #{e.message}")
        render json: { error: "error" }, status: :service_unavailable
      end

      private

      def index_codes
        FootballApiConfig.free_quota? ? ONBOARDING_CODES : AppFocus::FEATURED_CLUB_CODES
      end

      # One warm pass per hour so seed is temporary, not permanent.
      def maybe_warm_onboarding_standings!
        return unless FootballApiConfig.configured?
        return unless Rails.cache.write("club_teams_warm_once", true, expires_in: 1.hour, unless_exist: true)

        ClubStandingsCache.warm_batch!(size: 2)
      rescue => e
        Rails.logger.warn("[ClubTeamsController] warm skipped: #{e.message}")
      end

      def find_standing(code, slug)
        flat = flatten_standings(cached_standings(code))
        flat.find { |s| TeamDisplayNames.matches_slug?(s.dig(:team, :name), slug) }
      end

      def cached_standings(code)
        Rails.cache.fetch("standings_#{code}", expires_in: 30.minutes, race_condition_ttl: 10.seconds) do
          fetch_standings_from_api(code)
        end
      end

      def fetch_standings_from_api(code)
        league_id = AppFocus.league_id_for(code)
        return {} unless league_id

        client = LiveScoresClient.new
        rows   = client.league_standings_for_code(code)
        return {} if rows.blank?

        flat = rows.map do |r|
          team = r["team"] || {}
          display_name = TeamDisplayNames.display_name(team["name"])
          {
            rank:          r["rank"],
            group_name:    (r["group"] || "Overall").to_s.sub(/\AGroup\s+/i, ""),
            team:          {
              name:     display_name,
              code:     display_name&.slice(0, 3)&.upcase,
              flag_url: TeamDisplayNames.flag_url(team["name"], team["logo"])
            },
            played:        r["all"]["played"],
            won:           r["all"]["win"],
            drawn:         r["all"]["draw"],
            lost:          r["all"]["lose"],
            goals_for:     r["all"]["goals"]["for"],
            goals_against: r["all"]["goals"]["against"],
            goal_diff:     r["goalsDiff"],
            points:        r["points"]
          }
        end
        flat.group_by { |s| s[:group_name] }
      end

      def flatten_standings(data)
        return data if data.is_a?(Array)
        return data.values.flatten if data.is_a?(Hash)

        []
      end

      def team_in_match?(match, display_name)
        home = TeamDisplayNames.display_name(match.dig(:home, :name))
        away = TeamDisplayNames.display_name(match.dig(:away, :name))
        home == display_name || away == display_name
      end

      def competition_json(code)
        comp = Competition.find_by(code: code)
        if comp
          return comp.as_json(only: %i[id name code logo country competition_type])
        end

        league_id = AppFocus.league_id_for(code)
        {
          id:   code,
          name: LEAGUE_CANONICAL_NAMES[league_id] || code,
          code: code,
          logo: nil,
          country: nil,
          competition_type: "league"
        }
      end
    end
  end
end
