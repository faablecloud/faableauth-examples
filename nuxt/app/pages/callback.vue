<script setup lang="ts">
const { $auth } = useNuxtApp()
const message = ref('Signing you in…')

// onMounted never runs during SSR, so the SDK stays client-only.
onMounted(async () => {
  // Finishes the code exchange (idempotent: the client already started it on creation).
  const { error, returnTo } = await $auth.handleRedirectCallback()
  if (error) message.value = error.message
  else await navigateTo(returnTo ?? '/', { replace: true })
})
</script>

<template>
  <p>{{ message }}</p>
</template>
