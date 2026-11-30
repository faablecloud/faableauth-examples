module Api
  class MessagesController < ApplicationController
    before_action :authenticate!, only: :private_message

    # GET /api/public
    def public_message
      render json: { message: "Public endpoint: no token needed." }
    end

    # GET /api/private
    def private_message
      render json: {
        message: "You sent a valid access token.",
        sub: current_claims["sub"],
        scope: current_claims["scope"].to_s,
        permissions: current_claims["permissions"].to_s
      }
    end
  end
end
