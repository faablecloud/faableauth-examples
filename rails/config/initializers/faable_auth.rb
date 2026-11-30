require_relative "../../lib/faable_auth"

# Reads the tenant and API settings once, at boot, and fails fast when one is missing.
FaableAuth.configure(
  domain: ENV.fetch("FAABLE_AUTH_DOMAIN") { raise "FAABLE_AUTH_DOMAIN is not set (see .env.example)" },
  audience: ENV.fetch("FAABLE_AUTH_AUDIENCE") { raise "FAABLE_AUTH_AUDIENCE is not set (see .env.example)" }
)
