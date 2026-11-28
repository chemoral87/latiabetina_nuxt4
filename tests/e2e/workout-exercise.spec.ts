/**
 * Workout exercise catalog E2E.
 *
 * Signs in with E2E_EMAIL5 / E2E_PASSWORD5 (.env.test) — the account that holds
 * `workout-exercise-index` / `workout-exercise-manage` — then verifies the
 * "Ejercicios" menu entry and runs the catalog CRUD through the UI.
 */
import { test, expect, type Page } from '@playwright/test'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { login } from './helpers/auth'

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

let name = ''
let edited = ''

test.describe.serial('Workout exercise catalog', () => {
  test.skip(!EMAIL5 || !PASS5, 'Set E2E_EMAIL5 / E2E_PASSWORD5 in .env.test to run this suite')

  test.beforeEach(async ({ page }) => {
    await login(page, { email: EMAIL5, password: PASS5 })
  })

  test('shows the workouts menu entries', async ({ page }) => {
    await waitForApp(page)
    await page.locator('#lay-nav-icon').click()
    const drawer = page.locator('#lay-nav-drawer')
    await expect(drawer).toBeVisible()
    await expect(drawer.getByText('Ejercicios', { exact: true })).toBeVisible()
    await expect(drawer.getByText('Mis Entrenamientos', { exact: true })).toBeVisible()
  })

  test('opens the catalog page', async ({ page }) => {
    await page.goto('/workout-exercise')
    await page.waitForLoadState('networkidle')
    await expect(page.locator('#wex-new-btn')).toBeVisible()
  })

  test('creates an exercise', async ({ page }) => {
    name = `E2E Ejercicio ${Date.now()}`
    await page.goto('/workout-exercise')
    await page.waitForLoadState('networkidle')
    await page.locator('#wex-new-btn').click()
    await expect(page.locator('#wex-dialog-dlg-1')).toBeVisible()
    await page.getByRole('textbox', { name: 'Nombre del ejercicio' }).fill(name)
    await page.locator('#wex-dialog-save-btn').click()
    await expect(page.getByRole('row').filter({ hasText: name })).toHaveCount(1)
  })

  test('edits the exercise', async ({ page }) => {
    test.skip(!name, 'Create test did not run')
    edited = `${name} x`
    await page.goto('/workout-exercise')
    await page.waitForLoadState('networkidle')
    await page.getByRole('row').filter({ hasText: name }).getByTitle('Editar').click()
    await expect(page.locator('#wex-dialog-dlg-1')).toBeVisible()
    await page.getByRole('textbox', { name: 'Nombre del ejercicio' }).fill(edited)
    await page.locator('#wex-dialog-save-btn').click()
    await expect(page.getByRole('row').filter({ hasText: edited })).toHaveCount(1)
  })

  test('deletes the exercise', async ({ page }) => {
    test.skip(!edited, 'Edit test did not run')
    await page.goto('/workout-exercise')
    await page.waitForLoadState('networkidle')
    await page.getByRole('row').filter({ hasText: edited }).getByTitle('Eliminar').click()
    await expect(page.locator('#dialog-delete-yes-btn')).toBeVisible()
    await page.locator('#dialog-delete-yes-btn').click()
    await expect(page.getByRole('row').filter({ hasText: edited })).toHaveCount(0, { timeout: 15_000 })
  })
})
