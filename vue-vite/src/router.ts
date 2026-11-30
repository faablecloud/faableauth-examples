import { createRouter, createWebHistory } from 'vue-router'
import HomeView from './views/HomeView.vue'
import CallbackView from './views/CallbackView.vue'

export const router = createRouter({
  history: createWebHistory(),
  routes: [
    { path: '/', component: HomeView },
    // Must match the Allowed Callback URL registered for the client.
    { path: '/callback', component: CallbackView }
  ]
})
