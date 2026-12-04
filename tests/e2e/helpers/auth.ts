/**
 * Shared auth helpers for e2e specs.
 *
 * Not collected as a test: Playwright's default testMatch only picks `**\/*.spec.ts`.
 */
import { devices, expect, test, type Browser, type BrowserContext, type Cookie, type Page } from '@playwright/test'
import { creds, e2eEnv } from './env'

// Resolved from .env.test by E2E_CREDS (see helpers/env.ts).
const c = creds()

export const E2E_EMAIL = c.E2E_EMAIL ?? ''
export const E2E_PASSWORD = c.E2E_PASSWORD ?? ''

export const apiBase = () => process.env.E2E_API_URL || process.env.BASE_URL || c.BASE_URL || e2eEnv.api

export function hasCredentials(): boolean {
  return Boolean(E2E_EMAIL && E2E_PASSWORD)
}

export async function authHeaders(page: Page) {
  const token = (await page.context().cookies()).find(cookie => cookie.name === 'auth.token')?.value
  return { Accept: 'application/json', Authorization: `Bearer ${decodeURIComponent(token ?? '')}` }
}

export async function login(page: Page, credentials?: { email: string; password: string }): Promise<void> {
  const email = credentials?.email ?? E2E_EMAIL
  const password = credentials?.password ?? E2E_PASSWORD
  await page.goto('/login')
  // Wait for Vue hydration so the submit handler is attached (otherwise the
  // click triggers a native form GET and login never fires).
  await page.waitForLoadState('networkidle')
  await page.getByRole('textbox', { name: /correo/i }).fill(email)
  await page.getByRole('textbox', { name: /contraseña/i }).fill(password)
  await page.locator('#login-submit').click()
  await expect(page).toHaveURL(/\/dashboard/, { timeout: 15_000 })
}

/**
 * One form login per account per worker. Playwright gives every test its own
 * context, so the cheap path re-adds the captured cookies instead of retyping
 * the login form.
 */
const sessions = new Map<string, Cookie[]>()

/** Login, or restore the cached session for that account. Lands on /dashboard. */
export async function loginCached(page: Page, credentials?: { email: string; password: string }): Promise<void> {
  const email = credentials?.email ?? E2E_EMAIL
  const cached = sessions.get(email)
  if (cached) {
    await page.context().addCookies(cached)
    // Only the document is needed here; waiting for `load` hangs on the Vite
    // dev server's asset re-requests over the mapped drive.
    await page.goto('/dashboard', { waitUntil: 'domcontentloaded' })
    // Clicking before hydration does nothing (no Vue handlers yet).
    await page.waitForFunction(() => Boolean((document.getElementById('__nuxt') as { __vue_app__?: unknown } | null)?.__vue_app__))
    return
  }
  await login(page, credentials)
  sessions.set(email, await page.context().cookies())
}

/** beforeEach entry point: skip when credentials are absent, otherwise log in. */
export async function loginOrSkip(page: Page): Promise<void> {
  test.skip(!hasCredentials(), 'Set E2E_CREDS to a .env.test set holding EMAIL and PASSWORD to run this test')
  await loginCached(page)
}

/**
 * One context and page for a whole serial suite instead of one per test, so a
 * `--headed` run shows a single window and the login happens once:
 *
 *   const suite = sharedPage()
 *   test.beforeAll(suite.open)
 *   test.afterAll(suite.close)
 *   test('task', async () => { await suite.page.locator('#x').click() })
 *
 * Tests then run in order in that one page — reach routes with `openDrawerLink`
 * (SPA navigation), not `page.goto`, to avoid reloading.
 */
export function sharedPage(credentials?: { email: string; password: string }) {
  let context: BrowserContext | undefined
  let page: Page | undefined
  return {
    open: async ({ browser }: { browser: Browser }) => {
      context = await browser.newContext({
        ...devices['Desktop Chrome'],
        baseURL: process.env.E2E_BASE_URL || e2eEnv.app,
      })
      page = await context.newPage()
      await loginCached(page, credentials)
    },
    close: async () => {
      await context?.close()
    },
    get page(): Page {
      if (!page) throw new Error('sharedPage: run `test.beforeAll(suite.open)` first')
      return page
    },
  }
}

/**
 * First org id the signed-in account holds every given permission for
 * (POST /auth/user → user.permissions_org). Undefined when none qualifies.
 *
 * Org-scoped list endpoints filter by the account's permitted orgs, so data
 * written to any other org is invisible — seed into a permitted org.
 */
export async function permittedOrgFor(page: Page, ...permissions: string[]): Promise<number | undefined> {
  const response = await page.request.post(`${apiBase()}/auth/user`, { headers: await authHeaders(page) })
  if (!response.ok()) return undefined
  const body = await response.json()
  const user = body.user ?? body.data ?? body
  const byPermission = (user?.permissions_org ?? {}) as Record<string, number[]>
  return permissions.map(permission => byPermission[permission] ?? []).reduce((shared, ids) => shared.filter(id => ids.includes(id)))[0]
}

export async function logoutLogin(page: Page): Promise<void> {
  sessions.delete(E2E_EMAIL)
  await page.goto('/logout')
  await expect(page).toHaveURL(/\/login/, { timeout: 15_000 })
  await login(page)
  // The logout invalidated the old cookies; cache the fresh session.
  sessions.set(E2E_EMAIL, await page.context().cookies())
}
