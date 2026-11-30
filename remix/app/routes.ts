import { get, post, route } from 'remix/routes'

export const routes = route({
  home: get('/'),
  // "Call API" posts back to the home page.
  callApi: post('/'),
  // Protected: signed-out visitors are sent to sign in.
  dashboard: get('/dashboard'),
  // The login round-trip. Register <FAABLE_AUTH_BASE_URL>/callback as an
  // Allowed Callback URL of the client.
  login: get('/login'),
  callback: get('/callback'),
  logout: post('/logout'),
})
