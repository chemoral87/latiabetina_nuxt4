// https://nuxt.com/docs/api/configuration/nuxt-config
import { execSync } from 'node:child_process'
import { es } from 'vuetify/locale'

// Short git commit hash (last 7 chars) for the build version. Falls back to
// "nogit" when the build runs outside a git checkout.
function gitShortHash(): string {
  try {
    return execSync('git rev-parse --short HEAD', { encoding: 'utf8' }).trim()
  } catch {
    return 'nogit'
  }
}

export default defineNuxtConfig({
  compatibilityDate: '2025-07-15',
  // ponytail: disabled — devtools' fs scan is slow on this SMB-mounted drive
  // (same root cause as vite usePolling below); flip to true when you need
  // the devtools panel for a debugging session
  devtools: { enabled: false },
  devServer: { host: '0.0.0.0', port: 3003 },
  // Project lives on a mapped network drive (Z:\). Chokidar's native OS
  // file-system events are unreliable over SMB/network shares, which can
  // leave Vite's dev-server module cache out of sync with the file on disk
  // (surfaces as bogus SFC parse errors on a cold module request, e.g. from
  // a second browser). Polling forces Vite to actually stat files instead
  // of waiting for a change event that may never arrive.
  vite: {
    server: {
      hmr: {
        overlay: false,
      },
      watch: {
        usePolling: true,
        interval: 300,
      },
    },
    // Mirrored from avivamiento_webpage/nuxt.config.ts: stamp every emitted
    // chunk/asset filename with the build time so a deploy can never be served
    // a stale file. Trade-off: identical commits produce different filenames,
    // so each deploy invalidates the whole client cache (the content [hash]
    // alone already busts on change). Verified: CSS goes through
    // assetFileNames with its real name + extension, so .css files are named
    // `entry-<ts>-<hash>.css` and still served as text/css.
    build: {
      rollupOptions: {
        output: {
          chunkFileNames: chunkInfo => {
            const timestamp = Date.now()
            return `_nuxt/${chunkInfo.name}-${timestamp}-[hash].js`
          },
          entryFileNames: chunkInfo => {
            const timestamp = Date.now()
            return `_nuxt/${chunkInfo.name}-${timestamp}-[hash].js`
          },
          assetFileNames: assetInfo => {
            const timestamp = Date.now()
            const ext = assetInfo.name?.split('.').pop() || 'asset'
            const name = assetInfo.name?.replace(/\.[^.]+$/, '') || 'asset'
            return `_nuxt/${name}-${timestamp}-[hash].${ext}`
          },
        },
      },
      // Remaining CSS-related build options mirrored from
      // avivamiento_webpage/nuxt.config.ts. All three are already Vite's
      // defaults, kept explicit only to mirror the source config; the source's
      // `cssTarget: 'chrome61'` was deliberately left out (see below).
      assetsInlineLimit: 4096,
      cssCodeSplit: true,
      chunkSizeWarningLimit: 1000,
      // esbuild downlevels CSS to chrome61. Vuetify 4 + global.css only target
      // modern engines, so this buys nothing on iPhone 15 / current browsers
      // and adds legacy fallback declarations (measured: +173% total CSS).
      // cssTarget: 'chrome61',
    },
    css: {
      devSourcemap: false,
    },
    // Production-only cssnano pass over the emitted .css bundles, mirrored from
    // avivamiento_webpage/nuxt.config.ts. Measured on this app: 461,843 B total
    // CSS with it vs 462,525 B without (-682 B, -0.15%) because Vite already
    // runs esbuild's CSS minifier. Kept for parity with the source config; it
    // is 25 lines and some build time for no real gain if you'd rather drop it.
    // NOTE: cssnano/postcss are not declared in package.json — they currently
    // resolve as transitive deps. Add both to devDependencies if you keep this.
    // Gated on `!== 'development'` because `nuxt build` does not export
    // NODE_ENV=production by itself (the source config's `=== 'production'`
    // gate silently skips this plugin under a plain `nuxt build`).
    plugins:
      process.env.NODE_ENV === 'development'
        ? []
        : [
            {
              name: 'css-minifier',
              async generateBundle(_options, bundle) {
                const cssnano = (await import('cssnano')).default
                const postcss = (await import('postcss')).default

                for (const [fileName, chunk] of Object.entries(bundle)) {
                  if (fileName.endsWith('.css') && 'source' in chunk) {
                    const result = await postcss([
                      cssnano({
                        preset: [
                          'default',
                          {
                            discardComments: { removeAll: true },
                            normalizeWhitespace: true,
                          },
                        ],
                      }),
                    ]).process(chunk.source, { from: undefined })

                    chunk.source = result.css
                  }
                }
              },
            },
          ],
  },
  modules: ['vuetify-nuxt-module', '@pinia/nuxt'],
  app: {
    head: {
      htmlAttrs: { lang: 'es' },
      meta: [
        // viewport-fit=cover lets the page paint under the iOS notch/Dynamic
        // Island instead of leaving it to the browser's default background;
        // theme-color (Safari-only — Chrome for iOS ignores it) colors that
        // area. The default here matches the default app-bar color
        // ("blue-lighten-5" -> #E8EAF6, see layouts/default.vue pageBg);
        // pages with a different route.meta.color override this in the
        // layout so the status bar tint always matches the app bar.
        { name: 'viewport', content: 'width=device-width, initial-scale=1, user-scalable=no, viewport-fit=cover' },
        { name: 'theme-color', content: '#E8EAF6' },
      ],
    },
  },
  routeRules: {
    // The Google OAuth callback carries a JWT in the query string; never let
    // that URL leak through the Referer header to any external resource.
    '/auth/google/**': { headers: { 'Referrer-Policy': 'no-referrer' } },
  },
  css: ['@/assets/css/global.css'],
  vuetify: {
    moduleOptions: {
      importComposables: ['useDate', 'useLocale', 'useDefaults', 'useDisplay', 'useRtl', 'useTheme'],
    },
    vuetifyOptions: {
      theme: {
        defaultTheme: 'light',
      },
      locale: {
        locale: 'es',
        fallback: 'en',
        messages: {
          // Vuetify only loads the built-in "en" locale by default; any other
          // locale must be supplied entirely by the app. Spread the full
          // built-in Spanish messages so all `$vuetify.*` keys resolve.
          // Date labels (weekdays/months) are patched on the date adapter in
          // app/plugins/vuetify-weekdays.ts — `locale.messages` only accepts
          // strings/nested messages, not label arrays.
          es: {
            ...es,
          },
        },
      },
    },
  },
  runtimeConfig: {
    public: {
      baseUrl: process.env.BASE_URL || '',
      suffixUrl: process.env.SUFFIX_URL || ':8001/api',
      version: `${process.env.npm_package_version || '1.0.0'}-${gitShortHash()}`,
      reverbAppKey: process.env.REVERB_APP_KEY || '',
      reverbHost: process.env.REVERB_HOST || '',
      reverbPort: process.env.REVERB_PORT || '6001',
      reverbScheme: process.env.REVERB_SCHEME || 'http',
    },
  },
})
