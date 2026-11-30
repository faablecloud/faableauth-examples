<script setup lang="ts">
const { session, ready, user, signIn, signOut } = useAuth()
const { apiUrl, apiFetch } = useApi()

const result = ref('')
const failed = ref(false)

async function callApi() {
  result.value = 'Calling…'
  failed.value = false
  try {
    result.value = JSON.stringify(await apiFetch('/api/private'), null, 2)
  } catch (err) {
    failed.value = true
    result.value = err instanceof Error ? err.message : String(err)
  }
}
</script>

<template>
  <!-- The session only exists in the browser: render the auth UI after hydration. -->
  <ClientOnly>
    <p v-if="!ready">Loading…</p>

    <section v-else-if="!session">
      <p>You are signed out.</p>
      <button @click="signIn">Sign in</button>
    </section>

    <section v-else>
      <p>
        Signed in as <strong>{{ user?.name || user?.email }}</strong>&nbsp;<span v-if="user?.name && user?.email" class="muted">({{ user.email }})</span>
      </p>
      <div class="actions">
        <button @click="callApi">Call API</button>
        <button class="secondary" @click="signOut">Sign out</button>
      </div>
      <p class="muted">GET {{ apiUrl }}/api/private</p>
      <pre v-if="result" :class="{ error: failed }">{{ result }}</pre>
    </section>

    <template #fallback>
      <p>Loading…</p>
    </template>
  </ClientOnly>
</template>
