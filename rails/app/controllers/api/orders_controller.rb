module Api
  class OrdersController < ApplicationController
    before_action :authenticate!
    before_action -> { require_scope!("read:orders") }

    # GET /api/orders
    def index
      render json: {
        orders: [
          { id: "ord_1001", item: "Coffee beans", total: 18.5 },
          { id: "ord_1002", item: "Grinder", total: 89.0 }
        ],
        sub: current_claims["sub"]
      }
    end
  end
end
