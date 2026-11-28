import { useAuthStore } from '~/composables/useAuth'

export default defineNuxtRouteMiddleware(to => {
  const meta = to.meta as { permission?: string | string[] }
  const required = meta?.permission
  if (!required) return

  const requiredList = Array.isArray(required) ? required : [required]
  const auth = useAuthStore()
  if (!auth.hasPermission(...requiredList)) {
    // Redirect to a dedicated in-app 403 page instead of throwing createError.
    // A thrown middleware error triggers `app:error` → the NUXT_E1005 dev
    // diagnostic on initial loads and renders the generic error layout; a
    // normal redirect keeps the app chrome, a clean console, and the same
    // "no access" UX for every permission-protected page (see /forbidden).
    const title = (to.meta as { title?: string }).title
    const page = title ? `${title} (${to.fullPath})` : to.fullPath
    return navigateTo(`/forbidden?permission=${encodeURIComponent(requiredList.join(','))}&page=${encodeURIComponent(page)}`)
  }
})
