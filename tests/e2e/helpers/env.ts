/**
 * E2E environment + credential resolution.
 *
 * Hosts live in code (they are not secrets): `E2E_ENV=DEV|TEST` picks a row of
 * ENVIRONMENTS. Credentials live in the gitignored `.env.test` as `<SET>_<FIELD>`
 * groups (CRED1_EMAIL, CRED2_EMAIL2, ...); `E2E_CREDS` picks a set. process.env
 * always wins over the file.
 *
 * Values are trimmed: cmd.exe's `set X=Y && next` stores `"Y "`.
 */
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

export const ENVIRONMENTS = {
  DEV: { app: 'http://localhost:3003', api: 'http://192.168.1.20:8001/api' },
  TEST: { app: 'https://admin.avivamientomonterrey.com', api: 'https://admin.avivamientomonterrey.com/api' },
} as const

const envName = (process.env.E2E_ENV || 'DEV').trim().toUpperCase()
if (!(envName in ENVIRONMENTS)) throw new Error(`E2E_ENV="${envName}" not in ${Object.keys(ENVIRONMENTS).join(', ')}`)
export const e2eEnv = ENVIRONMENTS[envName as keyof typeof ENVIRONMENTS]

/** Parse a key=value file; {} when absent. */
function readFile(name: string): Record<string, string> {
  const parsed: Record<string, string> = {}
  try {
    const raw = readFileSync(fileURLToPath(new URL(`../../../${name}`, import.meta.url)), 'utf8')
    for (const line of raw.split(/\r?\n/)) {
      const match = line.match(/^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*?)\s*$/)
      if (match) parsed[match[1]] = match[2].replace(/^(["'])(.*)\1$/, '$2')
    }
  } catch {
    // no file — fall back to process.env
  }
  return parsed
}

/**
 * Credentials for the set named by E2E_CREDS (CLI) or E2E_CREDS in .env.test,
 * with the set prefix stripped: CRED1_EMAIL2 → E2E_EMAIL2, so specs keep using
 * the E2E_* names. process.env wins. Throws when the set is missing or unsafe.
 */
export function creds(): Record<string, string> {
  const set = (process.env.E2E_CREDS || readFile('.env.test').E2E_CREDS || '').trim()
  if (!set) throw new Error('Set E2E_CREDS to a credential set, e.g. cred1')
  // `set` is a key prefix — reject anything path-like or whitespace-bearing.
  if (!/^[A-Za-z0-9._-]+$/.test(set)) throw new Error(`E2E_CREDS="${set}" has invalid characters`)

  const prefix = `${set.toUpperCase()}_`
  const out: Record<string, string> = {}
  for (const [key, value] of Object.entries(readFile('.env.test'))) {
    if (key.startsWith(prefix)) out[`E2E_${key.slice(prefix.length)}`] = value
  }
  for (const [key, value] of Object.entries(process.env)) {
    if (value !== undefined && key.startsWith('E2E_') && key !== 'E2E_CREDS' && key !== 'E2E_ENV') out[key] = value
  }
  return out
}
