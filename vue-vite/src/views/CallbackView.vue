<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { auth } from '../auth-client'

const router = useRouter()
const message = ref('Signing you in…')

onMounted(async () => {
  // Finishes the code exchange (idempotent: the client already started it on creation).
  const { error, returnTo } = await auth.handleRedirectCallback()
  if (error) message.value = error.message
  else router.replace(returnTo ?? '/')
})
</script>

<template>
  <p>{{ message }}</p>
</template>
