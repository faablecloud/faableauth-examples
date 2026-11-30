require "net/http"

# Validates Faable Auth access tokens: RS256 signature against the tenant's JWKS, then iss, aud
# and exp. Configured from FAABLE_AUTH_DOMAIN and FAABLE_AUTH_AUDIENCE (see
# config/initializers/faable_auth.rb). Controllers use it through the Authenticatable concern.
module FaableAuth
  # Raised for any token that must be refused with 401 invalid_token.
  class InvalidToken < StandardError; end

  # A JWKS fetch is allowed at most this often when a token shows an unknown `kid`, so a stream
  # of forged tokens cannot turn into a stream of requests to the tenant.
  REFRESH_COOLDOWN = 5.minutes

  class << self
    attr_reader :issuer, :audience

    def configure(domain:, audience:)
      @issuer = normalize_issuer(domain)
      @audience = audience
      @jwks = nil
      @jwks_fetched_at = nil
      @mutex = Mutex.new
    end

    # `acme.auth.faable.link` -> `https://acme.auth.faable.link`; a URL with a protocol is kept.
    # No trailing slash: the issuer must equal the token's `iss` claim exactly.
    def normalize_issuer(domain)
      domain = domain.to_s.strip.delete_suffix("/")
      domain.match?(%r{\Ahttps?://}) ? domain : "https://#{domain}"
    end

    # Returns the verified claims (a Hash with string keys) or raises InvalidToken.
    def verify!(token)
      claims, _header = JWT.decode(
        token, nil, true,
        algorithms: [ "RS256" ],          # fixed here: the token's header is chosen by its sender
        jwks: method(:jwks),              # resolves the key by the token's `kid`
        iss: issuer, verify_iss: true,
        aud: audience, verify_aud: true,  # a token for `<issuer>/userinfo` fails here
        required_claims: %w[exp iss aud sub]
      )
      claims
    rescue JWT::DecodeError => e
      raise InvalidToken, e.message
    end

    # `scope` and `permissions` are space-separated strings: split them, never substring-match.
    def granted(claims)
      "#{claims["scope"]} #{claims["permissions"]}".split
    end

    private

    # The `jwks:` loader ruby-jwt calls while decoding. It serves the cached key set, and fetches
    # it again when the token's `kid` is not in it (`kid_not_found`, after a key rotation),
    # no more than once per REFRESH_COOLDOWN.
    def jwks(options = {})
      @mutex.synchronize do
        stale = options[:kid_not_found] && (@jwks_fetched_at.nil? || @jwks_fetched_at < REFRESH_COOLDOWN.ago)
        if @jwks.nil? || stale
          @jwks = JWT::JWK::Set.new(fetch_jwks)
          @jwks.select! { |key| key[:use].nil? || key[:use] == "sig" }
          @jwks_fetched_at = Time.current
        end
        @jwks
      end
    end

    def fetch_jwks
      uri = URI("#{issuer}/.well-known/jwks.json")
      response = Net::HTTP.start(uri.host, uri.port, use_ssl: uri.scheme == "https",
                                 open_timeout: 5, read_timeout: 5) { |http| http.get(uri.request_uri) }
      raise JWT::DecodeError, "JWKS request to #{uri} answered #{response.code}" unless response.is_a?(Net::HTTPSuccess)

      JSON.parse(response.body)
    rescue SystemCallError, Timeout::Error, SocketError, OpenSSL::SSL::SSLError, JSON::ParserError => e
      Rails.logger.error("Could not fetch #{uri}: #{e.class}: #{e.message}")
      raise JWT::DecodeError, "JWKS unavailable"
    end
  end
end
