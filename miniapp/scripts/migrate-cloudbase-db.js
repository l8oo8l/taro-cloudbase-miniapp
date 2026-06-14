const fs = require('fs')
const path = require('path')

const COLLECTIONS = ['users', 'todos', 'system_config', 'schema_migrations']

const MIGRATIONS = [
  {
    id: '20260611_001_create_base_collections',
    async up(app) {
      for (const name of COLLECTIONS) {
        await ensureCollection(app, name)
      }
    }
  }
]

main().catch((e) => {
  console.error('[migrate-cloudbase-db]', e)
  process.exit(1)
})

async function main() {
  const args = parseArgs(process.argv.slice(2))
  const mode = resolveMode(args.mode)
  const envMap = loadEnvMap(mode)
  const envId = args.env || pickEnv(envMap, 'TARO_APP_CLOUDBASE_ENV')
  if (!envId) throw new Error('missing TARO_APP_CLOUDBASE_ENV')

  const secretId = pickEnv(envMap, 'TENCENT_SECRET_ID')
  const secretKey = pickEnv(envMap, 'TENCENT_SECRET_KEY')
  if (!secretId || !secretKey) {
    throw new Error('migrate requires TENCENT_SECRET_ID and TENCENT_SECRET_KEY')
  }

  const CloudBase = require('@cloudbase/manager-node')
  const app = new CloudBase({ secretId, secretKey, envId })
  for (const migration of MIGRATIONS) {
    if (args.dryRun) {
      console.log('[migrate-cloudbase-db] dry-run', migration.id)
      continue
    }
    console.log('[migrate-cloudbase-db] apply', migration.id)
    await migration.up(app)
  }
  console.log('[migrate-cloudbase-db] done:', envId)
}

async function ensureCollection(app, name) {
  if (app.database && typeof app.database.createCollectionIfNotExists === 'function') {
    const res = await app.database.createCollectionIfNotExists(name)
    console.log(`[migrate-cloudbase-db] ${res && res.IsCreated ? 'created' : 'exists'} collection ${name}`)
  } else {
    throw new Error('@cloudbase/manager-node database API not found')
  }
}

function parseArgs(argv) {
  const out = { mode: '', env: '', dryRun: false }
  for (let i = 0; i < argv.length; i += 1) {
    const a = argv[i]
    if (a === '--mode') { out.mode = argv[i + 1] || ''; i += 1 }
    else if (a === '--env') { out.env = argv[i + 1] || ''; i += 1 }
    else if (a === '--dry-run') out.dryRun = true
  }
  return out
}

function resolveMode(input) {
  const raw = String(input || process.env.STARTER_APP_ENV || '').trim().toLowerCase()
  if (raw === 'prod') return 'production'
  if (raw === 'dev') return 'development'
  if (raw === 'production' || raw === 'development') return raw
  return 'development'
}

function loadEnvMap(mode) {
  return {
    ...parseDotEnv(path.resolve(__dirname, '..', '.env')),
    ...parseDotEnv(path.resolve(__dirname, '..', `.env.${mode}`))
  }
}

function parseDotEnv(filePath) {
  const map = {}
  if (!fs.existsSync(filePath)) return map
  for (const raw of fs.readFileSync(filePath, 'utf8').split(/\r?\n/)) {
    const line = raw.trim()
    if (!line || line.startsWith('#')) continue
    const idx = line.indexOf('=')
    if (idx <= 0) continue
    map[line.slice(0, idx).trim()] = line.slice(idx + 1).trim()
  }
  return map
}

function pickEnv(envMap, key) {
  return String(process.env[key] || envMap[key] || '').trim()
}
