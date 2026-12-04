/**
 * UI helpers shared by the E2E specs.
 */
import type { Page } from '@playwright/test'

/**
 * Follow a sidebar entry by its visible label. SPA navigation, so the page is
 * not reloaded. The drawer is temporary: it must be opened first.
 */
export async function openDrawerLink(page: Page, label: string) {
  await page.locator('#lay-nav-icon').click()
  await page.getByRole('link', { name: label, exact: true }).click()
}
