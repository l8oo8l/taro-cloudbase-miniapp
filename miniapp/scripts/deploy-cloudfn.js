const fs = require('fs')
const path = require('path')
const os = require('os')
const { spawnSync } = require('child_process')

const MINIAPP_DIR = path.resolve(__dirname, '..')
const REPO_ROOT = path.resolve(MINIAPP_DIR, '..')
const SYNCED_FN_DIR = path.resolve(MINIAPP_DIR, 'cloudfunctions/api')
const SOURCE_FN_DIR = path.resolve(REPO_ROOT, 'cloudbase/functions/api')
const FN_NAME = 'api'
const FUNCTION_ENV_KEYS = ['TOKEN_SECRET', 'PROMOTE_SECRET', 'NODE_ENV']

main().catch((e) => {
  console.error('[deploy-cloudfn]', e)
  process.exit(1)
})

async function main() {
  const args = parseArgs(process.argv.slice(2))
  const mode = resolveMode(args.mode)
  const envMap = loadEnvMap(mode)
  const envId = args.env || pickEnv(envMap, 'TARO_APP_CLOUDBASE_ENV')
  if (!envId) throw new Error('missing TARO_APP_CLOUDBASE_ENV')

  runSync()

  const backend = args.backend === 'auto' ? pickBackend(envMap) : args.backend
  if (backend === 'sdk') return deployWithSdk({ envId, envMap, mode })
  if (backend === 'tcb') return deployWithTcb({ envId })
  if (backend === 'wxcli') return deployWithWxCli({ envId })
  throw new Error(`no deploy backend available`)
}

async function deployWithSdk({ envId, envMap, mode }) {
  const secretId = pickEnv(envMap, 'TENCENT_SECRET_ID')
  const secretKey = pickEnv(envMap, 'TENCENT_SECRET_KEY')
  if (!secretId || !secretKey) throw new Error('sdk backend requires TENCENT_SECRET_ID and TENCENT_SECRET_KEY')

  const CloudBase = require('@cloudbase/manager-node')
  const app = new CloudBase({ secretId, secretKey, envId })
  const fnEnv = pickFunctionEnv(envMap, mode)

  console.log('[deploy-cloudfn] deploying with sdk:', envId)
  const manager = app.functions || app.function
  if (!manager) throw new Error('@cloudbase/manager-node functions API not found')

  const func = {
    name: FN_NAME,
    runtime: 'Nodejs16.13',
    handler: 'index.main',
    timeout: 20,
    memorySize: 256,
    installDependency: true
  }

  if (typeof manager.updateFunctionCode === 'function') {
    await manager.updateFunctionCode({ func, functionRootPath: SOURCE_FN_DIR })
  } else if (typeof manager.createFunction === 'function') {
    await manager.createFunction({ func: { ...func, path: SOURCE_FN_DIR }, functionRootPath: SOURCE_FN_DIR, force: true })
  } else {
    throw new Error('@cloudbase/manager-node deploy method not found')
  }

  if (Object.keys(fnEnv).length && typeof manager.updateFunctionConfig === 'function') {
    await manager.updateFunctionConfig({
      ...func,
      envVariables: fnEnv
    }).catch((e) => {
      console.warn('[deploy-cloudfn] env sync skipped:', e && e.message || e)
    })
  }
  console.log('[deploy-cloudfn] done')
}

function deployWithTcb({ envId }) {
  const tcb = findCommand('tcb')
  if (!tcb) throw new Error('tcb command not found')
  run(tcb, ['fn', 'deploy', FN_NAME, '--dir', SYNCED_FN_DIR, '-e', envId])
}

function deployWithWxCli({ envId }) {
  const cli = findWxCli()
  if (!cli) throw new Error('wechat devtools cli not found')
  run(cli, ['cloud', 'functions', 'deploy', '--env', envId, '--names', FN_NAME, '--project', MINIAPP_DIR])
}

function runSync() {
  const r = spawnSync(process.execPath, [path.resolve(__dirname, 'sync-cloudfn.js')], { stdio: 'inherit' })
  if (r.status !== 0) process.exit(r.status || 1)
}

function pickBackend(envMap) {
  if (pickEnv(envMap, 'TENCENT_SECRET_ID') && pickEnv(envMap, 'TENCENT_SECRET_KEY') && canRequire('@cloudbase/manager-node')) {
    return 'sdk'
  }
  if (findCommand('tcb')) return 'tcb'
  if (findWxCli()) return 'wxcli'
  return ''
}

function pickFunctionEnv(envMap, mode) {
  const out = { NODE_ENV: mode === 'production' ? 'production' : 'development' }
  for (const key of FUNCTION_ENV_KEYS) {
    const value = pickEnv(envMap, key)
    if (value) out[key] = value
  }
  return out
}

function parseArgs(argv) {
  const out = { env: '', backend: 'auto', mode: '' }
  for (let i = 0; i < argv.length; i += 1) {
    const a = argv[i]
    if (a === '--env') { out.env = argv[i + 1] || ''; i += 1 }
    else if (a === '--mode') { out.mode = argv[i + 1] || ''; i += 1 }
    else if (a === '--backend') { out.backend = String(argv[i + 1] || 'auto').toLowerCase(); i += 1 }
    else if (a === '--help' || a === '-h') {
      console.log('node scripts/deploy-cloudfn.js --mode development --backend sdk --env env-xxx')
      process.exit(0)
    }
  }
  if (!['auto', 'sdk', 'tcb', 'wxcli'].includes(out.backend)) {
    throw new Error('backend must be auto|sdk|tcb|wxcli')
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
    ...parseDotEnv(path.resolve(MINIAPP_DIR, '.env')),
    ...parseDotEnv(path.resolve(MINIAPP_DIR, `.env.${mode}`))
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

function canRequire(pkg) {
  try {
    require.resolve(pkg)
    return true
  } catch (_e) {
    return false
  }
}

function findCommand(name) {
  const cmd = process.platform === 'win32' ? 'where' : 'which'
  const r = spawnSync(cmd, [name], { encoding: 'utf8' })
  if (r.status !== 0) return ''
  return String(r.stdout || '').split(/\r?\n/).find(Boolean) || name
}

function findWxCli() {
  const candidates = []
  if (process.platform === 'darwin') {
    candidates.push('/Applications/wechatwebdevtools.app/Contents/MacOS/cli')
  } else if (process.platform === 'win32') {
    candidates.push(
      'C:/Program Files (x86)/Tencent/微信web开发者工具/cli.bat',
      'C:/Program Files/Tencent/微信web开发者工具/cli.bat'
    )
  }
  candidates.push(path.join(os.homedir(), '.wechat-devtools/cli'))
  return candidates.find((p) => fs.existsSync(p)) || ''
}

function run(cmd, args) {
  console.log('[deploy-cloudfn]', cmd, args.join(' '))
  const r = spawnSync(cmd, args, { stdio: 'inherit' })
  if (r.status !== 0) process.exit(r.status || 1)
}
