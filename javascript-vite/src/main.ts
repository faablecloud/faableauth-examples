import './style.css'
import { auth } from './auth'
import { apiFetch } from './api'

const app = document.querySelector<HTMLElement>('#app')!

// Escape user-controlled values before putting them into innerHTML.
const esc = (s: unknown) =>
  String(s ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`)

async function render() {
  // On the callback route, finish the login and go home.
  if (location.pathname === '/callback') {
    const { error, returnTo } = await auth.handleRedirectCallback()
    if (error) {
      app.innerHTML = `<p class="error">Sign-in failed: ${esc(error.message)}</p>
        <p><a href="/">Back</a></p>`
      return
    }
    location.replace(returnTo ?? '/')
    return
  }

  const { data } = await auth.getSession()

  if (!data.session) {
    app.innerHTML = `
      <h1>Faable Auth + JavaScript</h1>
      <p>You are signed out.</p>
      <button id="login">Sign in</button>`
    app.querySelector('#login')!.addEventListener('click', () => auth.signIn())
    return
  }

  const user = data.session.user
  app.innerHTML = `
    <h1>Faable Auth + JavaScript</h1>
    <p>Signed in as <strong>${esc(user.name || user.email)}</strong></p>
    <p class="muted">${esc(user.email)}</p>
    <div class="actions">
      <button id="call-api">Call API</button>
      <button id="logout" class="secondary">Sign out</button>
    </div>
    <pre id="result" hidden></pre>`

  const result = app.querySelector<HTMLPreElement>('#result')!
  app.querySelector('#call-api')!.addEventListener('click', async () => {
    result.hidden = false
    result.textContent = 'Calling /api/private…'
    try {
      result.textContent = JSON.stringify(await apiFetch('/api/private'), null, 2)
    } catch (err) {
      result.textContent = String(err)
    }
  })
  app.querySelector('#logout')!.addEventListener('click', () =>
    auth.signOut({ scope: 'global', returnTo: location.origin })
  )
}

// Re-render on every auth change (login, refresh, logout, other tabs), then do the first render.
// Don't return render()'s promise from the listener: the SDK awaits listeners while it
// initializes, and render() awaits handleRedirectCallback() on /callback, which waits for
// that same initialization.
auth.onAuthStateChange(() => {
  void render()
})
void render()
