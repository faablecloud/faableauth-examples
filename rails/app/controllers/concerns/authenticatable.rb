# Access-token checks for controllers.
#
#   before_action :authenticate!                              # 401 without a valid token
#   before_action -> { require_scope!("read:orders") }        # 403 without the scope
#
# The verified claims are available as `current_claims`.
module Authenticatable
  extend ActiveSupport::Concern

  included do
    attr_reader :current_claims
  end

  private

  def authenticate!
    token = bearer_token
    if token.nil?
      return render_auth_error(:unauthorized, "missing_token", "An access token is required", "Bearer")
    end

    @current_claims = FaableAuth.verify!(token)
  rescue FaableAuth::InvalidToken => e
    Rails.logger.info("Rejected access token: #{e.message}")
    render_auth_error(:unauthorized, "invalid_token", "The access token is invalid or expired",
                      'Bearer error="invalid_token"')
  end

  # Accepts the scope in either `scope` or `permissions`. Runs authenticate! first if needed.
  def require_scope!(scope)
    authenticate! if current_claims.nil?
    return if performed? || FaableAuth.granted(current_claims).include?(scope)

    render_auth_error(:forbidden, "insufficient_scope", "The access token does not grant #{scope}",
                      %(Bearer error="insufficient_scope", scope="#{scope}"))
  end

  def bearer_token
    scheme, token = request.authorization.to_s.split(" ", 2)
    token&.strip.presence if scheme&.casecmp?("Bearer")
  end

  def render_auth_error(status, error, description, www_authenticate)
    response.headers["WWW-Authenticate"] = www_authenticate
    render json: { error: error, error_description: description }, status: status
  end
end
