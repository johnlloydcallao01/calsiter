import { spawnSync } from 'node:child_process'
import { createRequire } from 'node:module'
import path from 'node:path'

const require = createRequire(import.meta.url)
const payloadEntry = require.resolve('payload')
const payloadBin = path.resolve(path.dirname(payloadEntry), '..', 'bin.js')
const args = process.argv.slice(2)
const env = {
  ...process.env,
  NODE_OPTIONS: [process.env.NODE_OPTIONS, '--no-deprecation'].filter(Boolean).join(' '),
}

function runPayload(extraEnv = {}) {
  const result = spawnSync(process.execPath, [payloadBin, ...args], {
    cwd: process.cwd(),
    env: { ...env, ...extraEnv },
    stdio: 'inherit',
  })

  if (result.error) {
    throw result.error
  }

  return result.status ?? 1
}

if (args[0] !== 'migrate' || args.includes('--help') || args.includes('-h')) {
  process.exitCode = runPayload()
} else {
  const bootstrapStatus = runPayload({ CALSITER_SCHEMA_BOOTSTRAP: 'true' })
  if (bootstrapStatus !== 0) {
    process.exitCode = bootstrapStatus
  } else {
    process.exitCode = runPayload({ CALSITER_SCHEMA_BOOTSTRAP: 'false' })
  }
}
