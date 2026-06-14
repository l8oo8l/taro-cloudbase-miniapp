const fs = require('fs')
const path = require('path')

const miniappRoot = path.resolve(__dirname, '..')
const repoRoot = path.resolve(miniappRoot, '..')
const src = path.resolve(repoRoot, 'cloudbase/functions/api')
const dest = path.resolve(miniappRoot, 'cloudfunctions/api')

if (!fs.existsSync(path.join(src, 'index.js'))) {
  console.error('[sync-cloudfn] missing source:', src)
  process.exit(1)
}

const keepNodeModules = process.env.KEEP_CLOUDFN_NODE_MODULES === '1'
const preserve = new Set(['.git'])
if (keepNodeModules) preserve.add('node_modules')

if (fs.existsSync(dest)) {
  for (const entry of fs.readdirSync(dest)) {
    if (!preserve.has(entry)) fs.rmSync(path.join(dest, entry), { recursive: true, force: true })
  }
} else {
  fs.mkdirSync(dest, { recursive: true })
}

for (const entry of fs.readdirSync(src)) {
  if (entry === 'node_modules' && !keepNodeModules) continue
  if (entry === '.git') continue
  fs.cpSync(path.join(src, entry), path.join(dest, entry), { recursive: true })
}

console.log('[sync-cloudfn] ok ->', dest)
