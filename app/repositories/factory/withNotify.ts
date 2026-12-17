import { useNotifyStore } from '~/stores/useNotify'
import { useValidationErrors } from '~/composables/useValidationErrors'

const NETWORK_ERROR_MESSAGE = 'Error de conexión, verifique su conexión a Internet.'
const UNKNOWN_ERROR_MESSAGE = 'Ha ocurrido un error inesperado'

// Status codes that carry a user-facing message worth notifying (matches
// the old axios.js MESSAGE_ERROR_CODES: 401, 404, 405). 422 is intentionally
// excluded — validation errors are field-level, not a toast, same as before.
// 403 is included so backend permission denials surface as a danger snackbar.
// 409 is included so business-rule conflicts (e.g. one listing per user)
// surface their `message` as a danger snackbar.
// 400 is included so business-rule rejections (e.g. an ineligible
// consolidator) surface their `error` instead of failing silently.
const MESSAGE_ERROR_STATUSES = [400, 401, 403, 404, 405, 409, 500]
let lastErrorKey = ''
let lastErrorAt = 0

function notifySuccess(res: unknown) {
  if (!import.meta.client || !res || typeof res !== 'object') return
  const data = res as Record<string, unknown>
  if (data.success || data.warning || data.error) {
    useNotifyStore().notify(data as { success?: string; warning?: string; error?: string })
  }
}

function errorKey(err: unknown): string {
  if (err && typeof err === 'object') {
    const e = err as { status?: number; data?: { message?: string; error?: string } }
    return `${e.status ?? 'no-status'}|${e.data?.message ?? e.data?.error ?? ''}`
  }
  return String(err ?? '')
}

function notifyError(err: unknown) {
  if (!import.meta.client) return

  const now = Date.now()
  const key = errorKey(err)
  if (key === lastErrorKey && now - lastErrorAt < 1000) return
  lastErrorKey = key
  lastErrorAt = now

  if (err && typeof err === 'object' && 'code' in err) {
    const codeErr = err as { code?: string }
    if (codeErr.code === 'UNAUTHENTICATED') {
      // Session expired / token unavailable: useApi already cleared the
      // session and is redirecting to /login. Don't stack a toast on top.
      return
    }
  }

  if (err && typeof err === 'object' && 'status' in err) {
    const fetchErr = err as { status?: number; data?: { message?: string; error?: string } }
    const status = fetchErr.status

    if (status === undefined) {
      useNotifyStore().notify({ error: NETWORK_ERROR_MESSAGE })
      return
    }

    if (MESSAGE_ERROR_STATUSES.includes(status)) {
      const message = status === 500 ? 'No se pudieron cargar los datos.' : (fetchErr.data?.message ?? fetchErr.data?.error)
      if (message) {
        useNotifyStore().notify({ error: message })
      }
    }
    return
  }

  useNotifyStore().notify({ error: UNKNOWN_ERROR_MESSAGE })
}

export async function withNotify<T>(promise: Promise<T>): Promise<T> {
  try {
    const res = await promise
    notifySuccess(res)
    return res
  } catch (err) {
    notifyError(err)
    useValidationErrors().extractFromError(err)
    throw err
  }
}
