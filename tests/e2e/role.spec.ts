/**
 * Role CRUD: one test, one task per `test.step()`.
 *
 * A single test means one context and one page, so a `--headed` run shows one
 * window and the tasks can never run in parallel. Routes are reached with the
 * app's own drawer links (SPA navigation), so nothing is reloaded between
 * steps. A failing step aborts the test, so the later tasks do not run.
 *
 * `reporters/steps.ts` prints one numbered line per step.
 */
import { test, expect } from '@playwright/test'
import { loginOrSkip } from './helpers/auth'
import { openDrawerLink } from './helpers/ui'

test.describe('Role CRUD', () => {
  test('walks the role CRUD flow', async ({ page }) => {
    test.setTimeout(120_000)

    let name = ''
    let edited = ''
    let permName = ''
    let canDelete = false

    await loginOrSkip(page)

    await test.step('logs in as admin', async () => {
      await expect(page).toHaveURL(/\/dashboard/)
    })

    await test.step('verifies permissions', async () => {
      await openDrawerLink(page, 'Mi Perfil')
      await expect(page).toHaveURL(/\/account/)
      const account = page.locator('#acc-permissions-card')
      await expect(account).toBeVisible()
      await expect(account.getByText('role-index', { exact: true })).toBeVisible()
      canDelete = await account.getByText('role-delete', { exact: true }).isVisible()
    })

    await test.step('creates a role', async () => {
      name = `E2E Rol ${Date.now()}`
      await openDrawerLink(page, 'Roles')
      await expect(page).toHaveURL(/\/role$/)
      await page.locator('#rol-new-btn').click()
      await expect(page.locator('#rol-dialo-dlg-1')).toBeVisible()
      await page.getByRole('textbox', { name: 'Nombre' }).fill(name)
      await page.locator('#rol-dialog-save-btn').click()
      // The list paginates; filter before looking for the row.
      await page.getByPlaceholder('Buscar rol...').fill(name)
      await expect(page.getByRole('row').filter({ hasText: name })).toHaveCount(1)
    })

    await test.step('filters the created role', async () => {
      await page.getByPlaceholder('Buscar rol...').fill(name)
      await expect(page.getByRole('row').filter({ hasText: name })).toHaveCount(1)
      await expect(page.locator('tbody tr')).toHaveCount(1, { timeout: 15_000 })
    })

    await test.step('edits the role', async () => {
      edited = `${name}x`
      await page.getByRole('row').filter({ hasText: name }).getByTitle('Editar').click()
      await expect(page.locator('#rol-dialo-dlg-1')).toBeVisible()
      await page.getByRole('textbox', { name: 'Nombre' }).fill(edited)
      await page.locator('#rol-dialog-save-btn').click()
      await expect(page.getByRole('row').filter({ hasText: edited })).toHaveCount(1)
    })

    await test.step('adds a permission to the role', async () => {
      permName = `e2e-perm-${Date.now()}`
      await page.getByPlaceholder('Buscar rol...').fill(edited)
      await expect(page.getByRole('row').filter({ hasText: edited })).toHaveCount(1)
      await page.getByRole('row').filter({ hasText: edited }).getByTitle('Permisos').click()
      await expect(page).toHaveURL(/\/role\/\d+\/children/)
      await page.locator('#rol-index-newpermissionname-tf-1').fill(permName)
      await page.locator('#roldtl-create-perm-btn').click()
      await expect(page.getByText(permName).first()).toBeVisible()
      await page.locator('#roldtl-save-btn').click()
      await expect(page).toHaveURL(/\/role$/)
    })

    await test.step('removes a permission from the role and saves', async () => {
      await page.getByPlaceholder('Buscar rol...').fill(edited)
      await expect(page.getByRole('row').filter({ hasText: edited })).toHaveCount(1)
      await page.getByRole('row').filter({ hasText: edited }).getByTitle('Permisos').click()
      await expect(page).toHaveURL(/\/role\/\d+\/children/)
      // The created permission is selected as a chip; close it to deselect.
      await page.getByRole('button', { name: 'Cerrar' }).click()
      await page.locator('#roldtl-save-btn').click()
      await expect(page).toHaveURL(/\/role$/)
    })

    await test.step('validates the permission was removed', async () => {
      await page.getByPlaceholder('Buscar rol...').fill(edited)
      await expect(page.getByRole('row').filter({ hasText: edited })).toHaveCount(1)
      await page.getByRole('row').filter({ hasText: edited }).getByTitle('Permisos').click()
      await expect(page).toHaveURL(/\/role\/\d+\/children/)
      await expect(page.locator('#cmp-role-combobox').getByText(permName)).toHaveCount(0)
      await page.locator('#roldtl-cancel-btn').click()
      await expect(page).toHaveURL(/\/role$/)
    })

    await test.step('deletes the role', async () => {
      if (!canDelete) {
        // test.skip() would drop the steps already reported, so annotate instead.
        test.info().annotations.push({ type: 'skip', description: 'Account lacks role-delete permission' })
        return
      }
      await page.getByPlaceholder('Buscar rol...').fill(edited)
      await page.getByRole('row').filter({ hasText: edited }).getByTitle('Eliminar').click()
      await expect(page.locator('#dialo-delet-dlg-1')).toBeVisible()
      await expect(page.locator('#dialo-delet-dlg-1')).toContainText(edited)
      await page.locator('#dialog-delete-yes-btn').click()
      await expect(page.getByRole('row').filter({ hasText: edited })).toHaveCount(0, { timeout: 15_000 })
    })

    await test.step('validates the role was deleted', async () => {
      if (!canDelete) return
      await page.getByPlaceholder('Buscar rol...').fill(edited)
      await expect(page.getByRole('row').filter({ hasText: edited })).toHaveCount(0, { timeout: 15_000 })
    })
  })
})
