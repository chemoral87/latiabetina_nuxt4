/**
 * User CRUD, one shared page.
 *
 * `test.beforeAll(suite.open)` logs in once and keeps one context for the whole
 * suite, so the run lists one result per task and a `--headed` run shows a
 * single window. Routes are reached with the app's own drawer links (SPA
 * navigation), so nothing is reloaded between tasks.
 */
import { test, expect } from '@playwright/test'
import { sharedPage } from './helpers/auth'
import { openDrawerLink } from './helpers/ui'

const suite = sharedPage()

test.describe.serial('User CRUD', () => {
  let name = ''
  let email = ''
  let edited = ''
  let canDelete = false

  test.beforeAll(suite.open)
  test.afterAll(suite.close)

  test('logs in as admin', async () => {
    await expect(suite.page).toHaveURL(/\/dashboard/)
  })

  test('verifies permissions', async () => {
    await openDrawerLink(suite.page, 'Mi Perfil')
    await expect(suite.page).toHaveURL(/\/account/)
    const account = suite.page.locator('#acc-permissions-card')
    await expect(account).toBeVisible()
    await expect(account.getByText('user-index', { exact: true })).toBeVisible()
    canDelete = await account.getByText('user-delete', { exact: true }).isVisible()
  })

  test('creates a user', async () => {
    const timestamp = Date.now()
    name = `E2EUser${timestamp}`
    email = `e2e_${timestamp}@test.com`
    await openDrawerLink(suite.page, 'Usuarios')
    await expect(suite.page).toHaveURL(/\/user$/)
    await suite.page.locator('#usr-new-btn').click()
    await suite.page.getByRole('textbox', { name: 'Nombre' }).fill(name)
    await suite.page.getByRole('textbox', { name: 'Ap. Paterno' }).fill('TestPaterno')
    await suite.page.getByRole('textbox', { name: 'E-mail' }).fill(email)
    await suite.page.locator('#usr-dialog-save-btn').click()
    // Saving lands on the new user's detail page; go back to the list.
    await openDrawerLink(suite.page, 'Usuarios')
    await expect(suite.page).toHaveURL(/\/user$/)
    await suite.page.getByPlaceholder('Filtro').fill(name)
    await expect(suite.page.getByRole('row').filter({ hasText: name })).toHaveCount(1)
  })

  test('filters the created user', async () => {
    await suite.page.getByPlaceholder('Filtro').fill(name)
    await expect(suite.page.getByRole('row').filter({ hasText: name })).toHaveCount(1)
    await expect(suite.page.locator('tbody tr')).toHaveCount(1, { timeout: 15_000 })
  })

  test('edits the user', async () => {
    edited = `${name}x`
    await suite.page.getByRole('row').filter({ hasText: name }).getByTitle('Editar').click()
    await suite.page.getByRole('textbox', { name: 'Nombre' }).fill(edited)
    await suite.page.locator('#usr-dialog-save-btn').click()
    await expect(suite.page.getByRole('row').filter({ hasText: edited })).toHaveCount(1)
  })

  test('deletes the user', async () => {
    test.skip(!canDelete, 'Account lacks user-delete permission')
    await suite.page.getByPlaceholder('Filtro').fill(edited)
    await suite.page.getByRole('row').filter({ hasText: edited }).getByTitle('Eliminar').click()
    await suite.page.locator('#dialog-delete-yes-btn').click()
    await expect(suite.page.getByRole('row').filter({ hasText: edited })).toHaveCount(0, { timeout: 15_000 })
  })
})
