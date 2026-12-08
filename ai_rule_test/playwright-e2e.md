# Playwright E2E Test Rule

## Required structure

Every multi-action E2E workflow is one `test()` with one `test.step()` per user-visible task:

```ts
test.describe('Role CRUD', () => {
  test('walks the role CRUD flow', async ({ page }) => {
    await loginOrSkip(page)                       // helpers/auth.ts — one context, one window

    await test.step('creates a role', async () => { ...page... })
    await test.step('edits the role', async () => { ...page... })
  })
})
```

A single test gets one context and one page, so the headed run is one window and the tasks can never run in parallel — do not build a per-task context, and do not add a `beforeEach` login. Move between routes with `openDrawerLink` (`helpers/ui.ts`) — SPA navigation, not `page.goto`. A failing step aborts the test, so the later tasks do not run.

Required task boundaries:

1. Login
2. Permission verification
3. Create
4. Open details or navigate to the created record
5. Edit or manage related data
6. Delete related data
7. Return to the parent list
8. Delete the parent record

Each task is its own step, so `reporters/steps.ts` prints one numbered line per task with its own duration. Steps share the page, so state carries forward: a step may rely on what an earlier one left on screen (a filter, an open list).

## State

Steps share one closure, so keep the records created earlier in `let` variables declared in the test body — never module-level state.

A single test cannot be parallelized. Keep Playwright configured with `fullyParallel: false` and `workers: 1` for shared test accounts and databases.

## Authentication

Credentials come from the gitignored `.env.test`, grouped as `<SET>_FIELD` (e.g. `CRED1_EMAIL`). Pick the group with `E2E_CREDS`; pick the host with `E2E_ENV`. See `helpers/env.ts` and the E2E section of `README.md`. Never hard-code credentials.

The test logs in with `loginOrSkip(page)` (`helpers/auth.ts`), which asserts `/dashboard` and skips the test when no credentials are set. Go from `/dashboard` to other routes with `openDrawerLink` (`helpers/ui.ts`), not `page.goto`.

Calling `test.skip()` mid-test drops the steps already reported, so a step that cannot run (a missing permission) pushes an annotation with `test.info().annotations` and returns instead.

## Permissions

After login, navigate to `/account` and assert the required permission before performing the operation. Skip only when the permission is intentionally unavailable:

```ts
const account = page.locator('#acc-permissions-card')
await expect(account).toBeVisible()
const canDelete = await account.getByText('resource-delete', { exact: true }).isVisible()
```

## Selectors

Prefer, in order:

1. Stable IDs already present in the application.
2. `getByRole()` with accessible names.
3. `getByTitle()` for icon-only action buttons.

Do not use positional selectors when a row-specific ID or title exists. Scope row actions to the row containing the unique test record name or ID.

## Test data

Use unique values based on `Date.now()`:

```ts
const name = `E2E Entity ${Date.now()}`
```

Use random or future dates when the API enforces unique dates. Clean up created records even when a permission prevents UI deletion by using an authenticated API request only when that endpoint is part of the intended test setup.

## Verification

Run the focused spec first, one file at a time (see the `e2e-steps` skill):

```powershell
$env:E2E_ENV='DEV'; $env:E2E_CREDS='cred1'; npx playwright test tests/e2e/<feature>.spec.ts
```

`reporters/steps.ts` is the configured reporter: one line per step, `[project] › file:line:col › step title (duration)`. While a step runs its line is the dim `…`; on finish the reporter repaints it with `✓` green / `✘` red / `-` blue (skipped) and the duration in yellow. Failures also print the message and source line, and the run ends with the totals. Add `--headed` to watch the flow walk the same tasks in a single window.

Then run all E2E tests:

```bash
npx playwright test tests/e2e
```

A test is complete only when the focused test passes and no dependent test data remains.
