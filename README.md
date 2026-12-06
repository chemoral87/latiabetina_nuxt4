# Nuxt Minimal Starter

Look at the [Nuxt documentation](https://nuxt.com/docs/getting-started/introduction) to learn more.

## Setup

Make sure to install dependencies:

```bash
# npm
npm install

# pnpm
pnpm install

# yarn
yarn install

# bun
bun install
```

## Development Server

Start the development server on `http://localhost:3000`:

```bash
# npm
npm run dev

# pnpm
pnpm dev

# yarn
yarn dev

# bun
bun run dev
```

## Production

Build the application for production:

```bash
# npm
npm run build

# pnpm
pnpm build

# yarn
yarn build

# bun
bun run build
```

Locally preview production build:

```bash
# npm
npm run preview

# pnpm
pnpm preview

# yarn
yarn preview

# bun
bun run preview
```

Check out the [deployment documentation](https://nuxt.com/docs/getting-started/deployment) for more information.

#E2E Tests

## Login

```bash
npx playwright test tests/e2e/login.spec.ts
```

## Role

```bash
export E2E_EMAIL=""
export E2E_PASSWORD=""
npm run test:e2e -- --headed # visible Chrome window
npx playwright test tests/e2e --workers=3
npx playwright test tests/e2e/assistance.spec.ts
npx playwright test tests/e2e/consolidator-group.spec.ts


set E2E_ENV=DEV && set E2E_CREDS=cred1 && npm run test:e2e -- tests/e2e/organization.spec.ts --headed
set E2E_ENV=DEV && set E2E_CREDS=cred1 && npm run test:e2e -- tests/e2e/user.spec.ts --headed
set E2E_ENV=DEV && set E2E_CREDS=cred1 && npm run test:e2e -- tests/e2e/role.spec.ts --headed
set E2E_ENV=DEV && set E2E_CREDS=cred1 && npm run test:e2e -- tests/e2e/permission.spec.ts --headed
set E2E_ENV=DEV && set E2E_CREDS=cred1 && npm run test:e2e -- tests/e2e/profile-enable.spec.ts --headed

```
