# Bearer tokens, no cookies: any origin may call /api/*, sending the Authorization header.
Rails.application.config.middleware.insert_before 0, Rack::Cors do
  allow do
    origins "*"
    resource "/api/*", headers: %w[Authorization Content-Type], methods: %i[get options head],
             expose: %w[WWW-Authenticate]
  end
end
