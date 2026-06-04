import { createRouter, createWebHistory } from 'vue-router'
import Cliente from '../pages/Cliente.vue'
import Admin from '../pages/Admin.vue'

const routes = [
  {
    path: '/',
    name: 'cliente',
    component: Cliente
  },
  {
    path: '/admin',
    name: 'admin',
    component: Admin
  }
]

const router = createRouter({
  history: createWebHistory(),
  routes
})

export default router