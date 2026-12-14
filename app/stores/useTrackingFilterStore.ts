import { acceptHMRUpdate, defineStore } from 'pinia'

/**
 * Shared tracking-list filters, stored app-wide so the dashboard widget reuses
 * the same gender the user picked on /tracking-my (which owns the selector; the
 * widget has none). Client-only + localStorage: no SSR consumer, so no cookie
 * mirror is needed.
 */
const STORAGE_KEY = 'tracking-filter_v1'

export const useTrackingFilterStore = defineStore('trackingFilter', () => {
  const gender = ref<string | null>(null)

  function setGender(value: string | null) {
    gender.value = value
    if (import.meta.client) {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify({ gender: value }))
      } catch {
        // Private mode / quota: the value still applies for this session.
      }
    }
  }

  /** Client boot: seed from localStorage. Called from app.vue. */
  function loadFromStorage() {
    if (!import.meta.client) return
    try {
      const raw = localStorage.getItem(STORAGE_KEY)
      if (raw) gender.value = JSON.parse(raw)?.gender ?? null
    } catch {
      // Corrupt payload — keep the default.
    }
  }

  return { gender, setGender, loadFromStorage }
})

if (import.meta.hot) {
  import.meta.hot.accept(acceptHMRUpdate(useTrackingFilterStore, import.meta.hot))
}
