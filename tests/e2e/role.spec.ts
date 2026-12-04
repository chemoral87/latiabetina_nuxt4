/**
 * Role CRUD, one shared page.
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

test.describe.serial('Role CRUD', () => {
  let name = ''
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
    await expect(account.getByText('role-index', { exact: true })).toBeVisible()
    canDelete = await account.getByText('role-delete', { exact: true }).isVisible()
  })

  test('creates a role', async () => {
    name = `E2E Rol ${Date.now()}`
    await openDrawerLink(suite.page, 'Roles')
    await expect(suite.page).toHaveURL(/\/role$/)
    await suite.page.locator('#rol-new-btn').click()
    await expect(suite.page.locator('#rol-dialo-dlg-1')).toBeVisible()
    await suite.page.getByRole('textbox', { name: 'Nombre' }).fill(name)
    await suite.page.locator('#rol-dialog-save-btn').click()
    // The list paginates; filter before looking for the row.
    await suite.page.getByPlaceholder('Buscar rol...').fill(name)
    await expect(suite.page.getByRole('row').filter({ hasText: name })).toHaveCount(1)
  })

  test('filters the created role', async () => {
    await suite.page.getByPlaceholder('Buscar rol...').fill(name)
    await expect(suite.page.getByRole('row').filter({ hasText: name })).toHaveCount(1)
    await expect(suite.page.locator('tbody tr')).toHaveCount(1, { timeout: 15_000 })
  })

  test('edits the role', async () => {
    edited = `${name}x`
    await suite.page.getByRole('row').filter({ hasText: name }).getByTitle('Editar').click()
    await expect(suite.page.locator('#rol-dialo-dlg-1')).toBeVisible()
    await suite.page.getByRole('textbox', { name: 'Nombre' }).fill(edited)
    await suite.page.locator('#rol-dialog-save-btn').click()
    await expect(suite.page.getByRole('row').filter({ hasText: edited })).toHaveCount(1)
  })

  test('deletes the role', async () => {
    test.skip(!canDelete, 'Account lacks role-delete permission')
    await suite.page.getByPlaceholder('Buscar rol...').fill(edited)
    await suite.page.getByRole('row').filter({ hasText: edited }).getByTitle('Eliminar').click()
    await expect(suite.page.locator('#dialo-delet-dlg-1')).toBeVisible()
    await expect(suite.page.locator('#dialo-delet-dlg-1')).toContainText(edited)
    await suite.page.locator('#dialog-delete-yes-btn').click()
    await expect(suite.page.getByRole('row').filter({ hasText: edited })).toHaveCount(0, { timeout: 15_000 })
  })
})
