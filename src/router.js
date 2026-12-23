import { createRouter, createWebHistory } from 'vue-router'
import { supabase } from './lib/supabase'
import Login from './views/Login.vue'
import Home from './views/Home.vue'

const router = createRouter({
  history: createWebHistory(),
  routes: [
    { path: '/login', component: Login, meta: { public: true } },
    { path: '/', component: Home },
    { path: '/:pathMatch(.*)*', redirect: '/' },
  ],
})

// Bawal pumasok kapag walang session
router.beforeEach(async (to) => {
  const { data } = await supabase.auth.getSession()
  if (!data.session && !to.meta.public) return '/login'
  if (data.session && to.path === '/login') return '/'
})

// Balik sa login kapag na-sign out o nag-expire ang session
supabase.auth.onAuthStateChange((event) => {
  if (event === 'SIGNED_OUT') router.replace('/login')
})

export default router
