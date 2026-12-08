import {
  createRouter,
  createWebHistory,
  type RouteLocationGeneric,
} from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import Dashboard from '@/views/DashboardView.vue'
import Users from '@/views/UsersView.vue'
import LoginView from '@/views/LoginView.vue'
import NotFoundView from '@/views/NotFoundView.vue'
import AddUserView from '@/views/AddUserView.vue'
import AddManagerUserView from '@/views/AddManagerUserView.vue'
import AddDhis2UserView from '@/views/AddDhis2UserView.vue'
import SettingsView from '@/views/SettingsView.vue'
import AnalyticsView from '@/views/AnalyticsView.vue'
import AuditView from '@/views/AuditView.vue'
import { ANALYTICS_ROLES, type RoleName } from '@/constants/roles'
import { canAccessUserTab, type UserSystem } from '@/utils/userTabPermissions'

const routes = [
  {
    path: '/',
    name: 'Home',
    redirect: () => {
      const auth = useAuthStore()
      if (!auth.isAuthenticated) return '/login'
      return auth.homePath
    },
  },
  {
    path: '/login',
    name: 'Login',
    component: LoginView,
  },
  {
    path: '/dashboard',
    name: 'Dashboard',
    component: Dashboard,
    meta: { requiresAuth: true },
  },
  {
    path: '/users',
    name: 'Users',
    component: Users,
    meta: { requiresAuth: true },
  },
  {
    path: '/adduser/openmrs',
    name: 'AddOpenMrsUser',
    component: AddUserView,
    meta: { requiresAuth: true },
  },
  {
    path: '/adduser/manager',
    name: 'AddManagerUser',
    component: AddManagerUserView,
    meta: { requiresAuth: true },
  },
  {
    path: '/adduser/dhis2',
    name: 'AddDhis2User',
    component: AddDhis2UserView,
    meta: { requiresAuth: true },
  },
  {
    path: '/adduser/:system(openmrs|manager|dhis2)',
    redirect: (to: RouteLocationGeneric) =>
      `/adduser/${String(to.params.system || 'openmrs').toLowerCase()}`,
  },
  {
    path: '/settings',
    name: 'Settings',
    component: SettingsView,
    meta: { requiresAuth: true, requiresSettingsAccess: true },
  },
  {
    path: '/analytics',
    name: 'Analytics',
    component: AnalyticsView,
    meta: { requiresAuth: true, roles: ANALYTICS_ROLES as RoleName[] },
  },
  {
    path: '/audit',
    name: 'Audit',
    component: AuditView,
    meta: { requiresAuth: true, requiresAuditAccess: true },
  },
  { path: '/:pathMatch(.*)*', name: 'NotFound', component: NotFoundView }, // Catch-all 404 route
]

const router = createRouter({
  history: createWebHistory('/manager/'),
  routes,
})

// Navigation Guard for Authentication & role-based routes
router.beforeEach(async (to, from, next) => {
  const auth = useAuthStore()

  if (to.meta.requiresAuth && !auth.isAuthenticated) {
    next('/login')
    return
  }

  if (to.meta.requiresAuth && auth.isAuthenticated && !auth.user) {
    await auth.fetchProfile()
  }

  if (to.meta.requiresSettingsAccess) {
    if (!auth.permissions.length) await auth.fetchProfile()
    if (!auth.hasAnySettingsAccess) {
      next(auth.homePath)
      return
    }
  }

  if (to.path === '/dashboard' || to.path === '/analytics') {
    if (!auth.permissions.length) await auth.fetchProfile()
  }
  if (to.path === '/dashboard' && auth.permissions.length && !auth.canAccessNav('/dashboard')) {
    next(auth.homePath)
    return
  }
  if (to.path === '/analytics' && auth.permissions.length && !auth.canAccessAnalytics) {
    next(auth.homePath)
    return
  }

  if (to.path === '/audit') {
    if (!auth.permissions.length) await auth.fetchProfile()
    if (!auth.canAccessNav('/audit')) {
      next(auth.homePath)
      return
    }
  }

  if (to.path === '/users' || to.path.startsWith('/adduser')) {
    if (!auth.permissions.length) await auth.fetchProfile()
    if (!auth.canAccessNav('/users')) {
      next(auth.homePath)
      return
    }
    if (to.path.startsWith('/adduser')) {
      const system = to.path.split('/')[2] as UserSystem
      if (system && !canAccessUserTab(auth.permissions, system, 'create')) {
        next('/users')
        return
      }
    }
  }

  const allowedRoles = to.meta.roles as RoleName[] | undefined
  if (allowedRoles?.length) {
    if (to.name === 'Analytics' && auth.canAccessAnalytics) {
      next()
      return
    }
    const role = auth.userRole
    if (!role || !allowedRoles.includes(role as RoleName)) {
      next(auth.homePath)
      return
    }
  }

  next()
})

export default router
