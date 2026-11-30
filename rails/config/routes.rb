Rails.application.routes.draw do
  namespace :api do
    get "public", to: "messages#public_message"
    get "private", to: "messages#private_message"
    get "orders", to: "orders#index"
  end

  # Liveness probe for load balancers and uptime monitors.
  get "up" => "rails/health#show", as: :rails_health_check
end
