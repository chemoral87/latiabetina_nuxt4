# Playwright E2E Test Rule

## Required structure

Every multi-action E2E workflow must use `test.describe.serial()` with one `test()` block per user-visible task, and all tasks must share one page:

```ts
const suite = sharedPage()            // helpers/auth.ts

test.describe.serial('Role CRUD', () => {
  test.beforeAll(suite.open)          // one context, one login, one window
  test.afterAll(suite.close)

  test('creates a role', async () => { ...suite.page... })
  test('edits the role', async () => { ...suite.page... })
})
```

One `test()` per task keeps each task as its own result line; the shared page keeps the headed run to a single window and skips re-login. Move between routes with `openDrawerLink` (`helpers/ui.ts`) — SPA navigation, not `page.goto`. Do not merge tasks into one `test()` with `test.step()`, and do not give each task its own context.

Required task boundaries:

1. Login
2. Permission verification
3. Create
4. Open details or navigate to the created record
5. Edit or manage related data
6. Delete related data
7. Return to the parent list
8. Delete the parent record

Each task is its own `test()`, so the `list` reporter prints one numbered line per task with its own duration. Tasks share the page, so state carries forward: a task may rely on what an earlier one left on screen (a filter, an open list).

## State

Use serial tests when later tasks depend on records created by earlier tasks. Store only the minimum IDs and names needed by later tests in variables declared in the enclosing `describe` block.

Do not run dependent CRUD tests in parallel. Keep Playwright configured with `fullyParallel: false` and `workers: 1` for shared test accounts and databases.

## Authentication

Credentials come from the gitignored `.env.test`, grouped as `<SET>_FIELD` (e.g. `CRED1_EMAIL`). Pick the group with `E2E_CREDS`; pick the host with `E2E_ENV`. See `helpers/env.ts` and the E2E section of `README.md`. Never hard-code credentials.

Suites log in through `sharedPage()` (`helpers/auth.ts`), which runs the form login once per account per worker and asserts `/dashboard`. Do not add a per-test `beforeEach` login: tasks share one page, so the session already carries over. Go from `/dashboard` to other routes with `openDrawerLink` (`helpers/ui.ts`), not `page.goto`.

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

The default `list` reporter is what to read: one line per task. `--reporter=./reporters/steps.ts` adds a `✓` per `test.step()` and only applies to step-shaped specs; never combine it with `list`. Add `--headed` to watch a suite walk through its tasks in a single window.

Then run all E2E tests:

```bash
npx playwright test tests/e2e
```

A test is complete only when the focused test passes and no dependent test data remains.
