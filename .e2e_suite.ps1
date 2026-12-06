$env:E2E_ENV = "DEV"
$env:E2E_CREDS = "cred1"

$specs = @(
  "tests/e2e/organization.spec.ts",
  "tests/e2e/user.spec.ts",
  "tests/e2e/role.spec.ts",
  "tests/e2e/permission.spec.ts"
)

npx playwright test @specs --headed --workers=2