/**
 * Workout (training session) E2E.
 *
 * Signs in with E2E_EMAIL5 / E2E_PASSWORD5 (.env.test) — the account that holds
 * `workout-index` / `workout-manage` (or `workout-my-*`) — verifies the
 * "Mis Entrenamientos" menu entry, then logs one session through the UI.
 *
 * The catalog exercise is seeded through the API so the dialog's exercise
 * dropdown has a valid option; the session and the exercise are removed via the
 * API afterwards.
 */
import { test, expect, type Page } from '@playwright/test'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { apiBase, authHeaders, login } from './helpers/auth'

function fileEnv(): Record<string, string> {
  const parsed: Record<string, string> = {}
  try {
    const raw = readFileSync(fileURLToPath(new URL('../../.env.test', import.meta.url)), 'utf8')
    for (const line of raw.split(/\r?\n/)) {
      const match = line.match(/^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*?)\s*$/)
      if (match) parsed[match[1]] = match[2].replace(/^(["'])(.*)\1$/, '$2')
    }
  } catch {
    // no .env.test — fall back to process.env
  }
  return parsed
}

const file = fileEnv()
const EMAIL5 = process.env.E2E_EMAIL5 || file.E2E_EMAIL5 || ''
const PASS5 = process.env.E2E_PASSWORD5 || file.E2E_PASSWORD5 || ''

async function waitForApp(page: Page) {
  await page.waitForFunction(() => Boolean((document.getElementById('__nuxt') as { __vue_app__?: unknown } | null)?.__vue_app__))
}

let exerciseId = 0
let exerciseName = ''
let workoutId = 0
let note = ''

test.describe.serial('Workout training session', () => {
  test.skip(!EMAIL5 || !PASS5, 'Set E2E_EMAIL5 / E2E_PASSWORD5 in .env.test to run this suite')

  test.beforeEach(async ({ page }) => {
    await login(page, { email: EMAIL5, password: PASS5 })
  })

  test('shows the workouts menu entries', async ({ page }) => {
    await waitForApp(page)
    await page.locator('#lay-nav-icon').click()
    const drawer = page.locator('#lay-nav-drawer')
    await expect(drawer).toBeVisible()
    await expect(drawer.getByText('Mis Entrenamientos', { exact: true })).toBeVisible()
    await expect(drawer.getByText('Ejercicios', { exact: true })).toBeVisible()
  })

  test('opens the workouts page', async ({ page }) => {
    await page.goto('/workout-my')
    await page.waitForLoadState('networkidle')
    await expect(page.locator('#wmy-new-btn')).toBeVisible()
  })

  test('logs a workout with an exercise, weight and reps', async ({ page }) => {
    const headers = await authHeaders(page)
    const stamp = Date.now()
    exerciseName = `E2E Wx ${stamp}`
    note = `E2E Wx note ${stamp}`

    // Seed a catalog exercise so the dialog dropdown has a valid option.
    const exerciseRes = await page.request.post(`${apiBase()}/workout-exercise`, {
      headers,
      data: { name: exerciseName, muscles: ['Bíceps'] },
    })
    expect(exerciseRes.ok(), await exerciseRes.text()).toBeTruthy()
    exerciseId = (await exerciseRes.json()).data.id
    expect(exerciseId).toBeGreaterThan(0)

    await page.goto('/workout-my')
    await page.waitForLoadState('networkidle')
    await page.locator('#wmy-new-btn').click()
    await expect(page.locator('#wmy-dialog-dlg-1')).toBeVisible()

    await page.locator('#wmy-dialog-date').fill(new Date().toISOString().slice(0, 10))
    await page.getByRole('textbox', { name: 'Notas (opcional)' }).fill(note)

    // Vuetify's hidden input is covered by .v-field__input; click the field.
    await page.locator('#wmy-dialog-exercise-0').locator('xpath=ancestor::div[contains(@class,"v-field")][1]').click()
    await page.getByRole('option', { name: exerciseName }).click()

    await page.locator('#wmy-dialog-weight-0').fill('10')
    await page.locator('#wmy-dialog-reps-0').fill('12')

    await page.locator('#wmy-dialog-save-btn').click()
    await expect(page.getByRole('row').filter({ hasText: exerciseName })).toHaveCount(1, { timeout: 15_000 })
  })

  test('persists the logged workout on reload', async ({ page }) => {
    test.skip(!exerciseName, 'Create test did not run')
    await page.goto('/workout-my')
    await page.waitForLoadState('networkidle')
    await expect(page.getByRole('row').filter({ hasText: exerciseName })).toHaveCount(1, { timeout: 15_000 })
  })

  test('cleans up the workout and exercise', async ({ page }) => {
    test.skip(!exerciseId, 'Create test did not run')
    const headers = await authHeaders(page)

    // Session id: the list filter matches notes.
    const listRes = await page.request.get(`${apiBase()}/workout-my?filter=${encodeURIComponent(note)}&itemsPerPage=10`, { headers })
    expect(listRes.ok(), await listRes.text()).toBeTruthy()
    const listBody = await listRes.json()
    workoutId = listBody.data?.[0]?.id ?? 0

    if (workoutId) {
      const delRes = await page.request.delete(`${apiBase()}/workout-my/${workoutId}`, { headers })
      expect(delRes.ok(), await delRes.text()).toBeTruthy()
    }

    const delExercise = await page.request.delete(`${apiBase()}/workout-exercise/${exerciseId}`, { headers })
    expect(delExercise.ok(), await delExercise.text()).toBeTruthy()
  })
})
